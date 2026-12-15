/* src/features/mapa/VisorRecinto3D.jsx — Visor interactivo de recintos 3D (.glb / .gltf).
 *
 * Se carga bajo demanda (`React.lazy`) para no añadir peso al bundle inicial.
 * Características:
 *   - Carga cualquier modelo `.glb` subido o enlazado por el organizador (GLTFLoader)
 *   - Controles orbitales táctiles y con ratón (OrbitControls) + encuadre automático
 *   - Selector de "Vista estimada desde la silla" (cámaras preconfiguradas) con
 *     aviso de estimación según el manual (pág. 98)
 *   - Liberación limpia de recursos WebGL al desmontar */

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function VisorRecinto3D({
  modeloUrl,
  camaras = [],
  onFallback2D = null,
}) {
  const hostRef = useRef(null);
  const camApiRef = useRef(null);
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error
  const [progreso, setProgreso] = useState(0);
  const [camaraActiva, setCamaraActiva] = useState('general');
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    const contenedor = hostRef.current;
    if (!contenedor || !modeloUrl) return undefined;

    let cancelado = false;
    let rafId = 0;
    let renderer = null;
    let controls = null;
    let scene = null;
    let camera = null;
    let vistaInicial = null;

    setEstado('cargando');
    setProgreso(0);
    setMensajeError('');

    try {
      const ancho = contenedor.clientWidth || 640;
      const alto = contenedor.clientHeight || 420;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#141417');

      camera = new THREE.PerspectiveCamera(48, ancho / alto, 0.1, 2000);
      camera.position.set(12, 10, 14);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(ancho, alto);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      contenedor.innerHTML = '';
      contenedor.appendChild(renderer.domElement);

      /* Iluminación equilibrada para interiores y exteriores de recinto */
      scene.add(new THREE.AmbientLight(0xffffff, 0.9));
      const hemi = new THREE.HemisphereLight(0xfff7e0, 0x26262c, 0.8);
      scene.add(hemi);
      const dir = new THREE.DirectionalLight(0xffffff, 1.15);
      dir.position.set(18, 28, 16);
      scene.add(dir);

      /* Piso de referencia sutil */
      const grid = new THREE.GridHelper(40, 40, 0x44444d, 0x26262d);
      scene.add(grid);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.49;

      /* Animación suave (lerp) al cambiar entre vistas de cámara / silla */
      let animDestino = null;
      const moverCamara = (pos, target, inmediato = false) => {
        if (!camera || !controls) return;
        if (inmediato) {
          animDestino = null;
          camera.position.set(pos[0], pos[1], pos[2]);
          controls.target.set(target[0], target[1], target[2]);
          controls.update();
          return;
        }
        animDestino = {
          pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
          target: new THREE.Vector3(target[0], target[1], target[2]),
        };
      };

      camApiRef.current = {
        irA(preset) {
          if (!preset) {
            if (vistaInicial) moverCamara(vistaInicial.pos, vistaInicial.target, false);
            return;
          }
          moverCamara(preset.pos || [0, 5, 10], preset.target || [0, 1, 0], false);
        },
      };

      const loader = new GLTFLoader();
      loader.load(
        modeloUrl,
        (gltf) => {
          if (cancelado) return;
          const raiz = gltf.scene;
          scene.add(raiz);

          /* Centrar y encuadrar automáticamente el modelo */
          const box = new THREE.Box3().setFromObject(raiz);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 1);
          raiz.position.sub(center);
          raiz.position.y += size.y / 2;

          const dist = maxDim * 1.15;
          vistaInicial = {
            pos: [dist * 0.58, maxDim * 0.56, dist * 0.72],
            target: [0, size.y * 0.25, 0],
          };
          moverCamara(vistaInicial.pos, vistaInicial.target, true);
          setEstado('listo');
        },
        (evt) => {
          if (cancelado) return;
          if (evt.total > 0) setProgreso(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        },
        () => {
          if (cancelado) return;
          setEstado('error');
          setMensajeError('No se pudo cargar el modelo 3D (.glb). Revisa que la URL sea accesible o vuelve al plano 2D.');
        },
      );

      const onResize = () => {
        if (!contenedor || !renderer || !camera) return;
        const w = contenedor.clientWidth || 640;
        const h = contenedor.clientHeight || 420;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const loop = () => {
        if (cancelado) return;
        rafId = window.requestAnimationFrame(loop);
        if (animDestino && camera && controls) {
          camera.position.lerp(animDestino.pos, 0.08);
          controls.target.lerp(animDestino.target, 0.08);
          if (camera.position.distanceTo(animDestino.pos) < 0.08) animDestino = null;
        }
        controls.update();
        renderer.render(scene, camera);
      };
      loop();

      return () => {
        cancelado = true;
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        controls?.dispose();
        renderer?.dispose();
      };
    } catch {
      setEstado('error');
      setMensajeError('Tu navegador no tiene WebGL disponible para el recinto 3D.');
      return undefined;
    }
  }, [modeloUrl]);

  const seleccionarCamara = (id, preset) => {
    setCamaraActiva(id);
    camApiRef.current?.irA(preset || null);
  };

  return (
    <div className="space-y-3" data-testid="visor-recinto-3d">
      <div className="relative h-[360px] sm:h-[460px] w-full overflow-hidden rounded-3xl border border-border-1 bg-[#141417]">
        <div ref={hostRef} className="h-full w-full" />

        {estado === 'cargando' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141417]/85 text-white p-4">
            <div className="text-[15px] font-semibold">Cargando recinto 3D… {progreso > 0 ? `${progreso}%` : ''}</div>
            <p className="mt-1 text-[13px] text-white/70">Arrastra para rotar · Pellizca o usa rueda para acercar</p>
          </div>
        )}

        {estado === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141417]/95 text-white p-6 text-center gap-3">
            <p className="text-[14px] max-w-md">{mensajeError}</p>
            {onFallback2D && (
              <button type="button" onClick={onFallback2D} className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] px-5 py-2 text-[14px] font-semibold text-[#141417]">
                Ver plano 2D
              </button>
            )}
          </div>
        )}

        {estado === 'listo' && (
          <div className="cristal-glass absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm flex-wrap">
            <span className="font-medium text-text-1">
              {camaraActiva === 'general'
                ? 'Recinto 3D interactivo · Arrastra para rotar y pellizca para acercar'
                : 'Vista estimada desde la silla (referencia aproximada del recinto)'}
            </span>
            <button
              type="button"
              onClick={() => seleccionarCamara('general', null)}
              className="rounded-xl border border-border-1 bg-surface px-3 py-1.5 text-sm font-semibold text-text-1"
            >
              Encuadrar
            </button>
          </div>
        )}
      </div>

      {/* Selector de cámaras / Vista estimada desde la silla */}
      {camaras.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => seleccionarCamara('general', null)}
            className={`cristal-press shrink-0 rounded-2xl px-4 py-2 text-sm font-medium border ${
              camaraActiva === 'general'
                ? 'border-[#141417] bg-[#141417] text-white'
                : 'border-border-1 bg-surface text-text-1'
            }`}
          >
            Vista general 3D
          </button>
          {camaras.map((c, idx) => {
            const cid = c.id || `cam-${idx}`;
            const activa = camaraActiva === cid;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => seleccionarCamara(cid, c)}
                className={`cristal-press shrink-0 rounded-2xl px-4 py-2 text-sm font-medium border ${
                  activa
                    ? 'border-[#FFDB65] bg-[#FFDB65] text-[#141417] font-bold'
                    : 'border-border-1 bg-surface text-text-2 hover:text-text-1'
                }`}
              >
                {c.nombre || c.label || `Silla ${idx + 1}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
