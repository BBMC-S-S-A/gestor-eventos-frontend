/* Tab Ranking en vivo — 3 vistas: Equipo y Staff, Torneos y Stands más visitados. */

import { useEffect, useState, useCallback } from 'react';
import { Medalla } from '../../../components/ui/Iconos.jsx';
import { loyaltyApi } from '../../../api/loyalty.js';
import { interaccionesApi } from '../../../api/interacciones.js';
import { torneosApi } from '../../../api/torneos.js';
import { trazabilidadApi } from '../../../api/trazabilidad.js';
import { useToast } from '../../../context/ToastContext.jsx';
import GLoader from '../../../components/ui/GLoader.jsx';

const medalla = (i) => (i < 3 ? <Medalla puesto={i + 1} className="w-5 h-5 mx-auto text-accent" /> : `#${i + 1}`);

export default function RankingTab({ evento }) {
  const { error: toastErr } = useToast();
  const [modo, setModo] = useState('equipo'); // equipo | torneos | stands
  const [equipo, setEquipo] = useState(null);
  const [staffTraz, setStaffTraz] = useState([]);
  const [torneos, setTorneos] = useState(null);
  const [stands, setStands] = useState(null);

  useEffect(() => {
    let vivo = true;
    Promise.all([
      loyaltyApi.rankingEvento(evento.id).catch(() => ({ ranking: [] })),
      trazabilidadApi.rankingsEnVivo(evento.id).catch(() => null),
    ]).then(([loy, traz]) => {
      if (!vivo) return;
      setEquipo(loy.ranking || []);
      if (Array.isArray(traz?.ranking_staff)) setStaffTraz(traz.ranking_staff);
      if (Array.isArray(traz?.ranking_stands) && traz.ranking_stands.length > 0) {
        setStands(traz.ranking_stands);
      }
    }).catch((e) => {
      if (!vivo) return;
      setEquipo([]);
      toastErr(e.message);
    });
    return () => { vivo = false; };
  }, [evento.id, toastErr]);

  const cargarStands = useCallback(() => {
    if (stands !== null) return;
    interaccionesApi.rankingExpositores(evento.id)
      .then((d) => setStands(d.ranking || []))
      .catch(() => setStands([]));
  }, [evento.id, stands]);

  const cargarTorneos = useCallback(() => {
    if (torneos !== null) return;
    torneosApi.list(evento.id)
      .then((d) => setTorneos((d.torneos || []).filter(Boolean)))
      .catch(() => setTorneos([]));
  }, [evento.id, torneos]);

  useEffect(() => {
    if (modo === 'stands') cargarStands();
    if (modo === 'torneos') cargarTorneos();
  }, [modo, cargarStands, cargarTorneos]);

  const descModo = {
    equipo: 'Puntos y actividad en puerta acumulados por el equipo y el staff del evento.',
    torneos: 'Clasificación y estado en vivo de los torneos activos del evento.',
    stands: 'Stands más visitados por escaneo QR y puntos otorgados a asistentes.',
  }[modo];

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight">Ranking en vivo</h2>
          <p className="text-sm text-text-2 mt-1">{descModo}</p>
        </div>
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-full p-1 flex-wrap">
          {[
            ['equipo', 'Equipo y Staff'],
            ['torneos', 'Torneos'],
            ['stands', 'Stands más visitados'],
          ].map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setModo(k)}
              className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-semibold transition-all ${
                modo === k
                  ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] shadow-sm'
                  : 'text-text-2 hover:text-text-1'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {modo === 'equipo' && <ListaEquipo ranking={equipo} staffTraz={staffTraz} />}
      {modo === 'torneos' && <ListaTorneos torneos={torneos} />}
      {modo === 'stands' && <ListaStands ranking={stands} />}
    </div>
  );
}

function ListaEquipo({ ranking, staffTraz }) {
  if (ranking === null) return <GLoader message="Cargando ranking..." />;
  const hayTraz = Array.isArray(staffTraz) && staffTraz.length > 0;
  if (ranking.length === 0 && !hayTraz) {
    return (
      <div className="rounded-3xl border border-border bg-surface/40 px-6 py-14 text-center">
        <p className="text-text-2">Todavía no hay puntos ni actividad registrada. Aparecerán a medida que el equipo complete tareas y escanee accesos.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {hayTraz && (
        <div className="rounded-2xl border border-border bg-surface/40 divide-y divide-border">
          <div className="px-4 py-2.5 text-[11.5px] font-bold uppercase tracking-wider text-text-3">
            Actividad en vivo del staff (ingresos, reingresos y entregas)
          </div>
          {staffTraz.map((s, i) => (
            <div key={s.operador_id || i} className="flex items-center gap-3 px-4 py-3">
              <span className="w-9 text-center text-sm font-bold text-text-2">{medalla(i)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-1 truncate">{s.nombre || 'Operador de staff'}</p>
                <p className="text-xs text-text-3">
                  {Number(s.entradas || 0)} ingresos · {Number(s.reingresos || 0)} reingresos · {Number(s.entregas || 0)} entregas
                </p>
              </div>
              <span className="text-lg font-bold font-display text-accent tabular-nums">
                {Number(s.total_acciones || s.entradas || 0).toLocaleString('es-CO')}
              </span>
            </div>
          ))}
        </div>
      )}

      {ranking.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface/40 divide-y divide-border">
          {ranking.map((r, i) => (
            <div key={r.user_id || i} className={`flex items-center gap-3 px-4 py-3 ${r.es_yo ? 'bg-primary/10' : ''}`}>
              <span className="w-9 text-center text-sm font-bold text-text-2">{medalla(i)}</span>
              <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-primary flex items-center justify-center flex-shrink-0">
                {r.avatar_url ? <img src={r.avatar_url} alt="" className="w-full h-full object-cover" /> : <span className="text-white text-sm font-semibold">{(r.nombre || 'U').charAt(0).toUpperCase()}</span>}
              </div>
              <span className="flex-1 min-w-0 truncate text-sm text-text-1">
                {r.nombre}{r.es_yo && <span className="text-xs text-primary-light ml-1.5">(tú)</span>}
              </span>
              <span className="text-lg font-bold font-display text-primary-light tabular-nums">
                {Number(r.puntos || 0).toLocaleString('es-CO')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ListaTorneos({ torneos }) {
  if (torneos === null) return <GLoader message="Cargando torneos..." />;
  if (torneos.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-surface/40 px-6 py-14 text-center">
        <p className="text-text-2">Aún no hay torneos creados en este evento. Crea uno desde la pestaña Torneos.</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-border bg-surface/40 divide-y divide-border">
      {torneos.map((tr, i) => (
        <div key={tr.id || i} className="flex items-center gap-3 px-4 py-3.5">
          <span className="w-9 text-center text-sm font-bold text-text-2">{medalla(i)}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-1 truncate">{tr.nombre || tr.titulo || 'Torneo'}</p>
            <p className="text-xs text-text-3">
              {tr.juego || tr.disciplina || 'Competencia oficial'} · Estado: {tr.estado || 'activo'}
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface-2 border border-border text-text-1 tabular-nums">
            {Number(tr.equipos_count || 0)} inscritos
          </span>
        </div>
      ))}
    </div>
  );
}

function ListaStands({ ranking }) {
  if (ranking === null) return <GLoader message="Cargando stands..." />;
  if (ranking.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-surface/40 px-6 py-14 text-center">
        <p className="text-text-2">Aún no hay visitas QR ni puntos otorgados por stands. Aparecerán a medida que los asistentes escaneen los QR de cada stand.</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-border bg-surface/40 divide-y divide-border">
      {ranking.map((r, i) => (
        <div key={r.stand_id || r.expositor_id || i} className="flex items-center gap-3 px-4 py-3">
          <span className="w-9 text-center text-sm font-bold text-text-2">{medalla(i)}</span>
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-surface-2 flex items-center justify-center flex-shrink-0">
            {r.logo_url ? <img src={r.logo_url} alt="" className="w-full h-full object-cover" /> : <span className="text-text-3 text-sm font-semibold">{(r.nombre || 'S').charAt(0).toUpperCase()}</span>}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-1 truncate">
              {r.nombre}
              {(r.stand_numero || r.stand) && <span className="text-xs text-text-3 ml-1.5">{r.stand_numero || r.stand}</span>}
            </p>
            <p className="text-xs text-text-3">
              {r.visitas_total !== undefined
                ? `${Number(r.visitas_total || 0)} visitas QR · ${Number(r.personas_en_vivo || 0)} en vivo`
                : `${Number(r.interacciones || 0)} interacciones`}
            </p>
          </div>
          <span className="text-lg font-bold font-display text-accent-light tabular-nums">
            {Number(r.visitas_total ?? r.puntos ?? 0).toLocaleString('es-CO')}
          </span>
        </div>
      ))}
    </div>
  );
}
