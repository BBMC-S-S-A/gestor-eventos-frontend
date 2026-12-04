import { useRef, useState } from 'react';
import { eventosApi } from '../../../api/eventos.js';
import { uploadEventImage } from '../../../components/ui/CoverUploader.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import { confirmDialog } from '../../../components/ui/Confirm.jsx';
import { nombreDeImagen, TIPOS_IMAGEN, MAX_IMAGENES, MAX_BYTES_IMAGEN, conImagen, sinImagen } from '../../../lib/imagenesPagina.js';

/* «Imágenes de la página»: la carpeta de imágenes de la landing en HTML.
 *
 * Cada imagen lleva un NOMBRE (fondo, juice, mano-izq…) y la página la pide
 * por él: `GESTEK.evento.imagenes.fondo`. Así la IA escribe la landing sin
 * conocer las URLs y el organizador puede cambiar una foto sin tocar el HTML.
 * Se guardan en `page_json.imagenes_pagina` ([{nombre, url}]) y los archivos
 * van al almacén del evento (`event-media`), como la portada. */
export default function ImagenesPagina({ evento, onCambio }) {
  const toast = useToast();
  const [lista, setLista] = useState(() => (Array.isArray(evento?.page_json?.imagenes_pagina) ? evento.page_json.imagenes_pagina : []));
  const [nombre, setNombre] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const entrada = useRef(null);

  const guardar = async (nueva) => {
    await eventosApi.update(evento.id, { page_json: { imagenes_pagina: nueva } });
    setLista(nueva);
    onCambio?.(nueva);
  };

  const alElegir = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!TIPOS_IMAGEN.includes(file.type)) { toast.error('Sólo PNG, JPG o WEBP.'); return; }
    if (file.size > MAX_BYTES_IMAGEN) { toast.error('La imagen pesa más de 8 MB.'); return; }
    const n = nombreDeImagen(nombre || file.name);
    if (!n) { toast.error('Ponle un nombre: letras, números y guiones (por ejemplo «fondo»).'); return; }
    if (lista.length >= MAX_IMAGENES && !lista.some(x => x.nombre === n)) { toast.error(`Máximo ${MAX_IMAGENES} imágenes.`); return; }
    if (lista.some(x => x.nombre === n) && !(await confirmDialog({ title: `Ya hay una imagen «${n}»`, message: 'Se reemplaza por la nueva. La página la verá al recargar.', confirmLabel: 'Reemplazar' }))) return;
    setSubiendo(true);
    try {
      /* La misma ruta que la portada: el almacén sólo deja subir dentro de la
         carpeta del usuario con sesión (`<uid>/…`, ver CoverUploader). */
      const url = await uploadEventImage(file, evento.owner_id, `pagina-${n}`);
      if (!url) throw new Error('El almacén no devolvió la dirección de la imagen.');
      await guardar(conImagen(lista, n, url));
      setNombre('');
      toast.success(`Imagen «${n}» lista para la página.`);
    } catch (err) {
      toast.error(err?.response?.data?.error || err?.message || 'No se pudo subir la imagen.');
    } finally { setSubiendo(false); }
  };

  const quitar = async (n) => {
    if (!(await confirmDialog({ title: `Quitar «${n}»`, message: 'La página dejará de verla.', confirmLabel: 'Quitar', danger: true }))) return;
    try { await guardar(sinImagen(lista, n)); } catch (err) { toast.error(err?.message || 'No se pudo quitar.'); }
  };

  const copiar = (n) => {
    const ref = /^[a-z_][a-z0-9_]*$/.test(n) ? `GESTEK.evento.imagenes.${n}` : `GESTEK.evento.imagenes['${n}']`;
    navigator.clipboard?.writeText(ref).then(() => toast.success('Copiado.'), () => {});
  };

  return (
    <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-3" data-imagenes-pagina>
      <div>
        <p className="text-sm font-semibold text-text-1">Imágenes de la página</p>
        <p className="text-xs text-text-3 mt-0.5">
          Sube aquí las imágenes de tu landing con un nombre. La página las usa por ese nombre
          (<code>GESTEK.evento.imagenes.fondo</code>), así puedes cambiar una foto sin tocar el HTML. PNG, JPG o WEBP.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-text-2">
          Nombre
          <input className="input mt-1 w-48" value={nombre} placeholder="fondo, juice, mano-izq…" maxLength={40}
            onChange={e => setNombre(e.target.value)} />
        </label>
        <input ref={entrada} type="file" accept={TIPOS_IMAGEN.join(',')} className="hidden" onChange={alElegir} />
        <button type="button" className="btn-primary btn-sm" disabled={subiendo} onClick={() => entrada.current?.click()}>
          {subiendo ? 'Subiendo…' : 'Subir imagen'}
        </button>
        <span className="text-[11px] text-text-3">Sin nombre, se usa el del archivo.</span>
      </div>
      {lista.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map(x => (
            <li key={x.nombre} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/40 p-2">
              <img src={x.url} alt="" className="w-14 h-14 rounded-lg object-cover bg-black/40 shrink-0" loading="lazy" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text-1 truncate">{x.nombre}</p>
                <button type="button" className="text-[11px] text-text-3 hover:text-text-1 underline" onClick={() => copiar(x.nombre)}>Copiar referencia</button>
              </div>
              <button type="button" className="text-xs text-danger hover:underline" onClick={() => quitar(x.nombre)}>Quitar</button>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-text-3">Todavía no hay imágenes.</p>}
    </section>
  );
}
