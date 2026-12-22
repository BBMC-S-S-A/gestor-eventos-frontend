import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { eventosApi } from '../../api/eventos.js';
import { DESTINOS_ACCESO, SECCIONES_EVENTO } from '../../hooks/useAccesosDirectos.js';
import { GLOBAL_NAV_ITEMS, LISTA_PERSPECTIVAS } from '../../app/navigation.config.js';

/* ──────────────────────────────────────────────────────────────────
   Paleta de comandos ⌘K — saltar a cualquier parte de GESTEK con el
   teclado. Se abre con ⌘K / Ctrl+K en cualquier pantalla autenticada.
   Reutiliza el catálogo de accesos directos (destinos + secciones de
   evento) y añade "ir a un evento".
   ────────────────────────────────────────────────────────────────── */

function normaliza(s) { return (s || '').toString().toLowerCase(); }

export default function CommandPalette() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const [eventos, setEventos] = useState(null);   // lazy
  const inputRef = useRef(null);
  const listRef = useRef(null);

  /* evento activo si estamos dentro de /eventos/:id */
  const eventoId = useMemo(() => {
    const m = location.pathname.match(/^\/eventos\/([^/]+)/);
    const id = m?.[1];
    return id && !['nuevo'].includes(id) ? id : null;
  }, [location.pathname]);

  /* Atajo global ⌘K / Ctrl+K */
  useEffect(() => {
    if (!token) return;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setOpen(o => !o);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [token]);

  /* Al abrir: reset + foco + carga perezosa de eventos */
  useEffect(() => {
    if (!open) return;
    setQ(''); setIdx(0);
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    if (eventos === null) {
      eventosApi.list({ limit: 50 }).then(d => setEventos(d.eventos || [])).catch(() => setEventos([]));
    }
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line

  /* Construye la lista de comandos desde el manifiesto único navigation.config.js */
  const comandos = useMemo(() => {
    const cmds = [];
    const vistos = new Set();
    const agregar = (cmd) => {
      const k = `${cmd.tipo}:${cmd.label}`;
      if (vistos.has(k)) return;
      vistos.add(k);
      cmds.push(cmd);
    };

    for (const g of GLOBAL_NAV_ITEMS) {
      agregar({ tipo: 'Ir a', label: g.label, kw: `${g.id} ${g.to}`, run: () => navigate(g.to) });
    }
    for (const d of DESTINOS_ACCESO) {
      agregar({ tipo: 'Ir a', label: d.label, kw: d.kw, run: () => navigate(d.to) });
    }
    agregar({ tipo: 'Acción', label: 'Crear evento', kw: 'nuevo evento crear', run: () => navigate('/eventos/nuevo') });
    agregar({ tipo: 'Acción', label: 'Explorar vacantes', kw: 'empleo trabajo talento', run: () => navigate('/app/explorar?ver=vacantes') });
    agregar({ tipo: 'Acción', label: 'Recuperar compra (CU10)', kw: 'boletas perdidas recuperar correo', run: () => navigate('/recuperar-compra') });
    agregar({ tipo: 'Ir a', label: 'Notificaciones', kw: 'avisos alertas campana', run: () => navigate('/notificaciones') });
    agregar({ tipo: 'Ir a', label: 'Recompensas', kw: 'puntos sellos premios', run: () => navigate('/recompensas') });

    // Secciones y 6 perspectivas del evento activo
    const evActivo = (eventos || []).find((e) => String(e.id) === String(eventoId)) || null;
    if (eventoId) {
      if (evActivo?.slug) {
        for (const p of LISTA_PERSPECTIVAS) {
          agregar({
            tipo: 'Perspectiva',
            label: `${p.label} · ${evActivo.titulo}`,
            kw: `${p.id} ${p.descripcion} puerta cocina jurado stand visitante`,
            run: () => navigate(p.id === 'admin' ? `/eventos/${eventoId}` : p.rutaDirecta(evActivo.slug)),
          });
        }
      }
      for (const s of SECCIONES_EVENTO) {
        agregar({ tipo: 'Sección', label: s.label, kw: s.kw, run: () => navigate(`/eventos/${eventoId}${s.q}`) });
      }
    }

    // Ir a un evento concreto (y sus accesos rápidos)
    for (const ev of eventos || []) {
      agregar({ tipo: 'Evento', label: ev.titulo, kw: 'abrir evento workspace', run: () => navigate(`/eventos/${ev.id}`) });
      if (ev.slug) {
        agregar({ tipo: 'App', label: `Experiencia visitante · ${ev.titulo}`, kw: 'visitante mapa 3d pase qr', run: () => navigate(`/e/${ev.slug}`) });
      }
    }
    return cmds;
  }, [eventoId, eventos, navigate]);

  const filtrados = useMemo(() => {
    const t = normaliza(q).trim();
    if (!t) return comandos.slice(0, 40);
    return comandos.filter(c => `${c.label} ${c.kw || ''} ${c.tipo}`.toLowerCase().includes(t)).slice(0, 40);
  }, [q, comandos]);

  useEffect(() => { setIdx(0); }, [q]);

  const ejecutar = useCallback((c) => { if (!c) return; setOpen(false); c.run(); }, []);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(i + 1, filtrados.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); ejecutar(filtrados[idx]); }
  };

  /* Mantén el ítem activo a la vista */
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${idx}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!token || !open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-start justify-center pt-[10vh] px-4">
      <div className="absolute inset-0 bg-[#111218]/45 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-2xl rounded-[26px] bg-surface/95 dark:bg-[#1B1C22]/95 backdrop-blur-2xl border border-border-2 shadow-2xl overflow-hidden gk-drop-panel">
        <div className="flex items-center gap-3 px-5 border-b border-border">
          <svg className="w-5 h-5 text-text-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" /></svg>
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Buscar secciones, eventos, perspectivas o acciones…"
            className="flex-1 bg-transparent py-4 text-[16px] text-text-1 placeholder:text-text-3 focus:outline-none"
          />
          <kbd className="text-[12px] font-mono text-text-2 bg-surface-2 border border-border rounded-lg px-2 py-1 flex-shrink-0">ESC</kbd>
        </div>

        <div ref={listRef} className="max-h-[56vh] overflow-y-auto py-2 px-2 space-y-0.5">
          {filtrados.length === 0 ? (
            <p className="px-4 py-10 text-center text-[15px] text-text-2">Sin resultados para “{q}”.</p>
          ) : filtrados.map((c, i) => (
            <button
              key={`${c.tipo}-${c.label}-${i}`}
              data-idx={i}
              onMouseEnter={() => setIdx(i)}
              onClick={() => ejecutar(c)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-[15px] text-left transition-all ${
                i === idx
                  ? 'bg-[#FFF3CC] dark:bg-[#FFDB65]/15 text-text-1 shadow-sm'
                  : 'hover:bg-surface-2/80 text-text-2'
              }`}
            >
              <span className={`text-[12px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                i === idx
                  ? 'bg-[#141417] text-[#FFDB65] dark:bg-[#FFDB65] dark:text-[#141417]'
                  : 'bg-surface-2 text-text-2'
              }`}>
                {c.tipo}
              </span>
              <span className={`text-[15px] truncate ${i === idx ? 'text-text-1 font-semibold' : 'text-text-1/90 font-medium'}`}>
                {c.label}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-surface-2/50 text-[13px] text-text-2">
          <span className="flex items-center gap-2">
            <kbd className="font-mono bg-surface border border-border rounded px-2 py-0.5 text-[12px]">Teclas</kbd> navegar
            <kbd className="font-mono bg-surface border border-border rounded px-2 py-0.5 text-[12px] ml-2">Enter</kbd> abrir
          </span>
          <span className="flex items-center gap-1">
            <kbd className="font-mono bg-surface border border-border rounded px-1.5 py-0.5 text-[12px]">Ctrl</kbd>
            <kbd className="font-mono bg-surface border border-border rounded px-1.5 py-0.5 text-[12px]">K</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
