/* src/features/mapa/VisorRecinto3D.jsx
 * Mapa 3D Interactivo con Avatar caminante (GestBot por defecto o personalizable),
 * control por flechas/WASD + D-Pad táctil + modo ubicación GPS en vivo, y Paradas
 * coleccionables en cada stand del recinto.
 *
 * Se carga bajo demanda (`React.lazy`) para no añadir peso al bundle inicial. */

import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  aMundo3D,
  AVATAR_ESTILOS,
  AVATAR_ACCESORIOS,
  AVATARES_AMBIENTE_SOFA,
  ETIQUETA_CATEGORIA,
} from './catalogoRecintoDemo.js';
import {
  construirArquitecturaRecinto3D,
  construirParadas3D,
  construirAvatar3D,
  construirAvataresAmbiente3D,
} from './construirRecinto3D.js';

const VELOCIDAD_CAMINATA = 8.4; // unidades 3D por segundo
const RADIO_PROXIMIDAD = 3.5;   // distancia para activar la tarjeta de Parada cercana

export default function VisorRecinto3D({
  lugares = [],
  visitadas = [],
  conexiones = [],
  temaMapa = null,
  esDemo = false,
  tituloEvento = '',
  perfilAvatar = { estiloId: 'gestbot-oro', accesorioId: 'ninguno', apodo: 'Mi GestBot' },
  destinoCaminar = null,
  onCambiarAvatar = null,
  onDesbloquearParada = null,
  onConectarPersona = null,
  onVerEn2D = null,
  onFallback2D = null,
}) {
  const hostRef = useRef(null);
  const teclasRef = useRef({ up: false, down: false, left: false, right: false });
  const destinoAutoRef = useRef(null);
  const seguirCamaraRef = useRef(true);
  const posAvatarRef = useRef(new THREE.Vector3(-11.4, 0, 10.0)); // Empieza en Puerta Norte
  const gpsRef = useRef({ activo: false, origenLat: null, origenLng: null });

  const [estado, setEstado] = useState('cargando');
  const [modoControl, setModoControl] = useState('explorar'); // explorar | gps
  const [gpsEstado, setGpsEstado] = useState('');
  const [seguirAvatar, setSeguirAvatar] = useState(true);
  const [cercano, setCercano] = useState(null);
  const [personaCercana, setPersonaCercana] = useState(null);
  const [mostrarTutorial, setMostrarTutorial] = useState(true);
  const [abrirAvatarModal, setAbrirAvatarModal] = useState(false);
  const [abrirConexiones, setAbrirConexiones] = useState(false);
  const [compartirZona, setCompartirZona] = useState(false);
  const [codigoAmigo, setCodigoAmigo] = useState('');
  const [mensajeLogro, setMensajeLogro] = useState('');

  const visitadasSet = useMemo(() => new Set(visitadas), [visitadas]);
  const conectadasSet = useMemo(() => new Set(conexiones.map((c) => c.id)), [conexiones]);
  const totalParadas = useMemo(() => lugares.filter((l) => l.esParada).length, [lugares]);
  const puntosTotales = useMemo(
    () => lugares.reduce((acc, l) => (visitadasSet.has(l.id) ? acc + (l.puntosParada || 0) : acc), 0),
    [lugares, visitadasSet],
  );

  useEffect(() => {
    seguirCamaraRef.current = seguirAvatar;
  }, [seguirAvatar]);

  /* Si el usuario eligió "Caminar aquí en 3D" desde el mapa 2D, fijamos destino automático */
  useEffect(() => {
    if (!destinoCaminar) return;
    const { wx, wz } = aMundo3D(destinoCaminar.x, destinoCaminar.y);
    destinoAutoRef.current = { x: wx, z: wz, lugar: destinoCaminar };
    setSeguirAvatar(true);
  }, [destinoCaminar]);

  /* Teclado: Flechas y WASD para mover al avatar sin mover el scroll de la página */
  useEffect(() => {
    const mapTecla = (code) => {
      if (code === 'ArrowUp' || code === 'KeyW') return 'up';
      if (code === 'ArrowDown' || code === 'KeyS') return 'down';
      if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
      if (code === 'ArrowRight' || code === 'KeyD') return 'right';
      return null;
    };

    const onDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const dir = mapTecla(e.code);
      if (!dir) return;
      e.preventDefault();
      teclasRef.current[dir] = true;
      destinoAutoRef.current = null; // El control manual cancela el piloto automático
    };
    const onUp = (e) => {
      const dir = mapTecla(e.code);
      if (dir) teclasRef.current[dir] = false;
    };

    window.addEventListener('keydown', onDown, { passive: false });
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  /* Modo Ubicación Real (GPS) opcional: traduce lat/lng en metros dentro del recinto */
  useEffect(() => {
    if (modoControl !== 'gps') {
      gpsRef.current = { activo: false, origenLat: null, origenLng: null };
      setGpsEstado('');
      return undefined;
    }
    if (!navigator.geolocation) {
      setGpsEstado('Tu navegador no soporta GPS en vivo. Usa las flechas para explorar.');
      return undefined;
    }

    gpsRef.current.activo = true;
    setGpsEstado('Buscando señal GPS para ubicar tu avatar en el recinto…');

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (gpsRef.current.origenLat == null) {
          gpsRef.current.origenLat = latitude;
          gpsRef.current.origenLng = longitude;
        }
        /* Escalamos desplazamiento real en metros al plano del recinto */
        const dz = -(latitude - gpsRef.current.origenLat) * 111111 * 0.25;
        const dx = (longitude - gpsRef.current.origenLng) * 111111 * Math.cos((latitude * Math.PI) / 180) * 0.25;
        const clampedX = Math.max(-20, Math.min(20, dx));
        const clampedZ = Math.max(-12.5, Math.min(12.5, 4 + dz));
        destinoAutoRef.current = { x: clampedX, z: clampedZ, lugar: null };
        setGpsEstado(`Ubicación activa (precisión aproximada ${Math.round(accuracy || 15)} m)`);
      },
      () => {
        setGpsEstado('Sin permiso de ubicación. Puedes seguir moviendo el avatar con las flechas o el mando.');
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 },
    );

    return () => {
      gpsRef.current.activo = false;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [modoControl]);

  /* Escena WebGL Three.js: Recinto + Paradas + Avatar caminante */
  useEffect(() => {
    const contenedor = hostRef.current;
    if (!contenedor) return undefined;

    let cancelado = false;
    let rafId = 0;
    let renderer = null;
    let controls = null;
    let scene = null;
    let camera = null;

    try {
      const ancho = contenedor.clientWidth || 720;
      const alto = contenedor.clientHeight || 500;

      scene = new THREE.Scene();
      const colorFondo = temaMapa?.fondo || '#090E1A';
      scene.background = new THREE.Color(colorFondo);
      scene.fog = new THREE.FogExp2(colorFondo, 0.014);

      camera = new THREE.PerspectiveCamera(46, ancho / alto, 0.1, 300);
      camera.position.set(posAvatarRef.current.x, 12.5, posAvatarRef.current.z + 13.5);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(ancho, alto);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      contenedor.innerHTML = '';
      contenedor.appendChild(renderer.domElement);

      /* Iluminación nocturna estilo feria tecnológica */
      scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));
      const hemi = new THREE.HemisphereLight(0xfff7e0, 0x1e293b, 0.75);
      scene.add(hemi);
      const dir = new THREE.DirectionalLight(0xffffff, 1.05);
      dir.position.set(16, 28, 18);
      scene.add(dir);

      construirArquitecturaRecinto3D(scene, temaMapa);
      const { referencias } = construirParadas3D(scene, lugares, visitadasSet);
      const { referencias: personasRef } = construirAvataresAmbiente3D(
        scene,
        esDemo ? AVATARES_AMBIENTE_SOFA : [],
        conectadasSet,
      );
      const avatar = construirAvatar3D(perfilAvatar);
      avatar.root.position.copy(posAvatarRef.current);
      scene.add(avatar.root);

      /* Línea guía dorada cuando el avatar camina hacia un destino automático */
      const rutaGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.14, 0),
        new THREE.Vector3(0, 0.14, 0),
      ]);
      const rutaLinea = new THREE.Line(
        rutaGeo,
        new THREE.LineBasicMaterial({ color: 0xffdb65, transparent: true, opacity: 0.85 }),
      );
      rutaLinea.visible = false;
      scene.add(rutaLinea);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.minDistance = 6;
      controls.maxDistance = 42;
      controls.target.set(posAvatarRef.current.x, 1.1, posAvatarRef.current.z);
      controls.update();

      /* Tocar o hacer clic en el piso 3D camina al avatar hacia ese punto */
      const raycaster = new THREE.Raycaster();
      const planoSuelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      let pointerDownPos = { x: 0, y: 0 };

      const onPointerDown = (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e) => {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dist > 6) return; // Fue un drag de cámara, no un toque para caminar
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        const punto = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(planoSuelo, punto)) {
          destinoAutoRef.current = {
            x: Math.max(-20.5, Math.min(20.5, punto.x)),
            z: Math.max(-12.5, Math.min(12.5, punto.z)),
            lugar: null,
          };
        }
      };
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const onResize = () => {
        if (!contenedor || !renderer || !camera) return;
        const w = contenedor.clientWidth || 720;
        const h = contenedor.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      setEstado('listo');

      let ultimo = performance.now();
      let ultimoCercanoId = null;
      let ultimaPersonaId = null;

      const loop = (ahora) => {
        if (cancelado) return;
        rafId = window.requestAnimationFrame(loop);

        const dt = Math.min(0.05, Math.max(0.001, (ahora - ultimo) / 1000));
        ultimo = ahora;
        const t = ahora * 0.001;

        /* 1. Movimiento del avatar por teclado/D-Pad o destino automático */
        let vx = 0;
        let vz = 0;
        if (teclasRef.current.left) vx -= 1;
        if (teclasRef.current.right) vx += 1;
        if (teclasRef.current.up) vz -= 1;
        if (teclasRef.current.down) vz += 1;

        let caminando = false;
        if (vx !== 0 || vz !== 0) {
          const mag = Math.hypot(vx, vz) || 1;
          posAvatarRef.current.x = Math.max(-20.5, Math.min(20.5, posAvatarRef.current.x + (vx / mag) * VELOCIDAD_CAMINATA * dt));
          posAvatarRef.current.z = Math.max(-12.5, Math.min(12.5, posAvatarRef.current.z + (vz / mag) * VELOCIDAD_CAMINATA * dt));
          const ang = Math.atan2(vx, vz);
          avatar.root.rotation.y += (Math.atan2(Math.sin(ang - avatar.root.rotation.y), Math.cos(ang - avatar.root.rotation.y))) * 0.22;
          caminando = true;
          rutaLinea.visible = false;
        } else if (destinoAutoRef.current) {
          const dx = destinoAutoRef.current.x - posAvatarRef.current.x;
          const dz = destinoAutoRef.current.z - posAvatarRef.current.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.35) {
            const paso = Math.min(d, VELOCIDAD_CAMINATA * dt);
            posAvatarRef.current.x += (dx / d) * paso;
            posAvatarRef.current.z += (dz / d) * paso;
            const ang = Math.atan2(dx, dz);
            avatar.root.rotation.y += (Math.atan2(Math.sin(ang - avatar.root.rotation.y), Math.cos(ang - avatar.root.rotation.y))) * 0.22;
            caminando = true;
            rutaGeo.setFromPoints([
              new THREE.Vector3(posAvatarRef.current.x, 0.16, posAvatarRef.current.z),
              new THREE.Vector3(destinoAutoRef.current.x, 0.16, destinoAutoRef.current.z),
            ]);
            rutaLinea.visible = true;
          } else {
            destinoAutoRef.current = null;
            rutaLinea.visible = false;
          }
        } else {
          rutaLinea.visible = false;
        }

        avatar.root.position.x = posAvatarRef.current.x;
        avatar.root.position.z = posAvatarRef.current.z;

        /* Animación de caminata y pulso sonar bajo el personaje */
        avatar.cuerpoGrupo.position.y = caminando ? Math.abs(Math.sin(t * 11)) * 0.16 : Math.sin(t * 2.6) * 0.04;
        const escalaPulso = 1 + ((t * 0.85) % 1) * 1.45;
        avatar.pulsoRadar.scale.set(escalaPulso, escalaPulso, 1);
        avatar.pulsoRadar.material.opacity = Math.max(0, 0.55 * (1 - ((t * 0.85) % 1)));

        /* 2. Animación de balizas flotantes y detección de Parada cercana */
        let masCercano = null;
        let minDist = RADIO_PROXIMIDAD;
        for (let i = 0; i < referencias.length; i += 1) {
          const ref = referencias[i];
          if (ref.baliza) {
            ref.baliza.rotation.y = t * 1.35 + i * 0.4;
            ref.baliza.position.y = 3.35 + Math.sin(t * 2.4 + i) * 0.18;
          }
          const d = Math.hypot(posAvatarRef.current.x - ref.wx, posAvatarRef.current.z - ref.wz);
          if (d < minDist) {
            minDist = d;
            masCercano = ref.lugar;
          }
          const pulsoSuelo = d < RADIO_PROXIMIDAD ? 1.16 + Math.sin(t * 6) * 0.08 : 1;
          ref.anilloSuelo.scale.set(pulsoSuelo, pulsoSuelo, 1);
        }

        if ((masCercano?.id || null) !== ultimoCercanoId) {
          ultimoCercanoId = masCercano?.id || null;
          setCercano(masCercano);
        }

        /* 2b. Avatares amigables en el recinto para conexión social QR */
        let personaMasCerca = null;
        let minDistPersona = 3.2;
        for (let i = 0; i < personasRef.length; i += 1) {
          const pr = personasRef[i];
          pr.avatar.cuerpoGrupo.position.y = Math.sin(t * 2.4 + i) * 0.05;
          const dp = Math.hypot(posAvatarRef.current.x - pr.wx, posAvatarRef.current.z - pr.wz);
          if (dp < minDistPersona) {
            minDistPersona = dp;
            personaMasCerca = pr.persona;
          }
        }
        if ((personaMasCerca?.id || null) !== ultimaPersonaId) {
          ultimaPersonaId = personaMasCerca?.id || null;
          setPersonaCercana(personaMasCerca);
        }

        /* 3. Cámara tercera persona siguiendo suavemente al avatar */
        if (seguirCamaraRef.current) {
          const objetivo = new THREE.Vector3(posAvatarRef.current.x, 1.15, posAvatarRef.current.z);
          const delta = objetivo.clone().sub(controls.target);
          controls.target.lerp(objetivo, 0.1);
          camera.position.addScaledVector(delta, 0.1);
        }

        controls.update();
        renderer.render(scene, camera);
      };

      rafId = window.requestAnimationFrame(loop);

      return () => {
        cancelado = true;
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        renderer?.domElement?.removeEventListener('pointerdown', onPointerDown);
        renderer?.domElement?.removeEventListener('pointerup', onPointerUp);
        controls?.dispose();
        renderer?.dispose();
      };
    } catch {
      setEstado('error');
      return undefined;
    }
  }, [lugares, visitadasSet, conectadasSet, perfilAvatar, temaMapa, esDemo]);

  const setDir = useCallback((dir, activo) => {
    teclasRef.current[dir] = activo;
    if (activo) destinoAutoRef.current = null;
  }, []);

  const reclamarParada = (lugar) => {
    if (!lugar || !onDesbloquearParada) return;
    onDesbloquearParada(lugar);
    setMensajeLogro(`Parada desbloqueada: ${lugar.nombre} (+${lugar.puntosParada} pts)`);
    try { navigator.vibrate?.([40, 40, 80]); } catch { /* dispositivo sin vibración */ }
    setTimeout(() => setMensajeLogro(''), 3400);
  };

  const conectarCon = (persona) => {
    if (!persona || !onConectarPersona) return;
    onConectarPersona(persona);
    setMensajeLogro(`Conectaste tu tarjeta QR con ${persona.nombre}`);
    try { navigator.vibrate?.([35, 35, 70]); } catch { /* dispositivo sin vibración */ }
    setTimeout(() => setMensajeLogro(''), 3400);
  };

  const agregarPorCodigo = (e) => {
    e.preventDefault();
    const cod = codigoAmigo.trim().toUpperCase();
    if (!cod) return;
    const match = esDemo ? AVATARES_AMBIENTE_SOFA.find((p) => p.codigoQr === cod) : null;
    conectarCon(match || {
      id: `qr-${cod}`,
      codigoQr: cod,
      nombre: `Visitante ${cod}`,
      rol: 'Asistente del evento',
      zona: 'Recinto del evento',
      estiloId: 'gestbot-oro',
      bio: 'Conexión agregada manualmente por código QR.',
    });
    setCodigoAmigo('');
  };

  const acento = temaMapa?.acento || '#FFDB65';
  const textoAcento = temaMapa?.textoBoton || '#141417';

  return (
    <div className="space-y-3" data-testid="visor-recinto-3d">
      {/* Barra superior compacta en 1 sola fila desplazable en móvil */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 rounded-2xl border border-border-2 bg-surface px-3 py-2.5">
        <span
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-bold text-text-1"
          style={{ backgroundColor: `${acento}2B`, borderColor: `${acento}73` }}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: acento }} aria-hidden="true" />
          Paradas {visitadas.length} de {totalParadas} · {puntosTotales} pts
        </span>
        <button
          type="button"
          onClick={() => { setAbrirAvatarModal((v) => !v); setAbrirConexiones(false); }}
          className="cristal-press shrink-0 rounded-xl border border-border-2 bg-surface-2/80 px-3 py-1 text-[12.5px] font-bold text-text-1 hover:border-[#FFDB65]"
        >
          Avatar: {perfilAvatar.apodo || 'Mi GestBot'}
        </button>
        <button
          type="button"
          onClick={() => { setAbrirConexiones((v) => !v); setAbrirAvatarModal(false); }}
          className={`cristal-press shrink-0 rounded-xl border px-3 py-1 text-[12.5px] font-bold transition-colors ${
            abrirConexiones
              ? 'border-[#38BDF8] bg-[#38BDF8]/18 text-[#7DD3FC]'
              : 'border-border-2 bg-surface-2/80 text-text-1 hover:border-[#38BDF8]'
          }`}
        >
          Conexiones ({conexiones.length})
        </button>
        <div className="shrink-0 inline-flex rounded-xl border border-border-2 bg-bg p-0.5 ml-auto">
          <button
            type="button"
            onClick={() => setModoControl('explorar')}
            style={modoControl === 'explorar' ? { backgroundColor: acento, color: textoAcento } : undefined}
            className={`rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors ${
              modoControl === 'explorar' ? '' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Flechas
          </button>
          <button
            type="button"
            onClick={() => setModoControl('gps')}
            className={`rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors ${
              modoControl === 'gps' ? 'bg-emerald-500 text-[#0B120E]' : 'text-text-2 hover:text-text-1'
            }`}
          >
            GPS
          </button>
        </div>
        <button
          type="button"
          onClick={() => setSeguirAvatar((v) => !v)}
          className={`shrink-0 rounded-xl border px-2.5 py-1 text-[12px] font-bold transition-colors ${
            seguirAvatar
              ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#7DD3FC]'
              : 'border-border-2 bg-surface-2 text-text-2'
          }`}
        >
          {seguirAvatar ? 'Seguir' : 'Libre'}
        </button>
      </div>

      {/* Personalizador rápido de Avatar (inline, sin bloquear el mapa) */}
      {abrirAvatarModal && (
        <div className="rounded-2xl border border-[#FFDB65]/40 bg-surface p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Personaliza tu personaje</p>
              <h3 className="text-[16px] font-bold text-text-1">
                Elige tu GestBot o avatar para recorrer {tituloEvento || 'el recinto'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setAbrirAvatarModal(false)}
              className="rounded-xl border border-border-2 px-3 py-1 text-[12.5px] font-bold text-text-2 hover:text-text-1"
            >
              Listo
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {AVATAR_ESTILOS.map((est) => {
              const activo = perfilAvatar.estiloId === est.id;
              return (
                <button
                  key={est.id}
                  type="button"
                  onClick={() => onCambiarAvatar?.({ ...perfilAvatar, estiloId: est.id })}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    activo
                      ? 'border-[#FFDB65] bg-[#FFDB65]/15 ring-1 ring-[#FFDB65]'
                      : 'border-border-2 bg-bg/60 hover:border-border'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="h-4 w-4 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: est.cuerpo }} />
                    <span className="text-[13px] font-bold text-text-1 truncate">{est.nombre}</span>
                  </div>
                  <p className="text-[11.5px] text-text-3">{est.subtitulo}</p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 flex-wrap pt-1">
            <span className="text-[12.5px] font-semibold text-text-2">Accesorio:</span>
            <div className="flex gap-1.5 flex-wrap">
              {AVATAR_ACCESORIOS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onCambiarAvatar?.({ ...perfilAvatar, accesorioId: acc.id })}
                  className={`rounded-xl px-3 py-1 text-[12.5px] font-bold border ${
                    perfilAvatar.accesorioId === acc.id
                      ? 'border-[#FFDB65] bg-[#FFDB65] text-[#141417]'
                      : 'border-border-2 bg-bg text-text-2 hover:text-text-1'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              maxLength={20}
              value={perfilAvatar.apodo || ''}
              onChange={(e) => onCambiarAvatar?.({ ...perfilAvatar, apodo: e.target.value })}
              placeholder="Nombre de tu avatar"
              className="ml-auto rounded-xl border border-border-2 bg-bg px-3 py-1.5 text-[13px] text-text-1 w-44"
            />
          </div>
        </div>
      )}

      {/* Panel de Conexiones QR del evento (opt-in y no invasivo) */}
      {abrirConexiones && (
        <div className="rounded-2xl border border-[#38BDF8]/40 bg-surface p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">Red social del evento · Privacidad opt-in</p>
              <h3 className="text-[16px] font-bold text-text-1">
                Tus conexiones QR en {tituloEvento || 'el evento'} ({conexiones.length})
              </h3>
            </div>
            <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-text-2 cursor-pointer">
              <input
                type="checkbox"
                checked={compartirZona}
                onChange={(e) => setCompartirZona(e.target.checked)}
                className="h-4 w-4 accent-[#38BDF8]"
              />
              Mostrar en qué zona estoy a mis amigos
            </label>
          </div>

          <form onSubmit={agregarPorCodigo} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={codigoAmigo}
              onChange={(e) => setCodigoAmigo(e.target.value.toUpperCase())}
              placeholder={esDemo ? 'Código QR de amigo (ej. SOFA-VAL01)' : 'Código QR de otro asistente'}
              className="flex-1 rounded-xl border border-border-2 bg-bg px-3.5 py-2 text-[13.5px] font-mono text-text-1"
            />
            <button type="submit" className="rounded-xl bg-[#38BDF8] text-[#0B1220] px-4 py-2 text-[13px] font-bold">
              Agregar conexión QR
            </button>
          </form>

          {conexiones.length === 0 ? (
            <p className="text-[13px] text-text-3">
              {esDemo
                ? 'Aún no tienes conexiones en este evento. Camina en el mapa 3D cerca de Valentina, Mateo o Camila, o ingresa su código QR arriba.'
                : 'Aún no tienes conexiones en este evento. Ingresa el código QR de otro asistente para conectar.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {conexiones.map((c) => (
                <div key={c.id} className="rounded-xl border border-border-2 bg-bg/70 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[14px] text-text-1 truncate">{c.nombre}</strong>
                    <span className="rounded-full bg-emerald-500/15 text-emerald-400 px-2 py-0.5 text-[10.5px] font-bold">QR</span>
                  </div>
                  <p className="text-[12px] text-text-2">{c.rol}</p>
                  <p className="text-[11.5px] text-text-3">{c.zona}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aviso de GPS en vivo si está activo */}
      {gpsEstado && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-[13px] font-medium text-emerald-300">
          {gpsEstado}
        </div>
      )}

      {/* Lienzo 3D interactivo principal */}
      <div className="relative h-[440px] sm:h-[540px] w-full overflow-hidden rounded-3xl border border-border-2 bg-[#090E1A]">
        <div ref={hostRef} className="h-full w-full" />

        {estado === 'cargando' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090E1A]/90 text-white p-4">
            <div className="text-[16px] font-bold">Preparando recinto 3D interactivo…</div>
            <p className="mt-1 text-[13px] text-white/70">Cargando stands, arena y tu avatar GestBot</p>
          </div>
        )}

        {estado === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090E1A]/95 text-white p-6 text-center gap-3">
            <p className="text-[14px] max-w-md">Tu navegador no tiene WebGL disponible para el recinto 3D.</p>
            {onFallback2D && (
              <button type="button" onClick={onFallback2D} className="rounded-2xl bg-[#FFDB65] px-5 py-2 text-[14px] font-bold text-[#141417]">
                Abrir mapa 2D interactivo
              </button>
            )}
          </div>
        )}

        {/* Toast flotante al desbloquear una Parada */}
        {mensajeLogro && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 rounded-2xl border border-emerald-400/60 bg-[#0B1E18]/95 px-5 py-2.5 text-[14px] font-bold text-emerald-300 shadow-2xl">
            {mensajeLogro}
          </div>
        )}

        {/* Mini-tutorial discreto superior (se cierra con un toque) */}
        {estado === 'listo' && mostrarTutorial && (
          <div className="absolute top-3 left-3 right-3 sm:right-auto z-20 max-w-md rounded-2xl border border-[#FFDB65]/40 bg-[#0D1322]/92 px-4 py-3 text-white shadow-xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Guía rápida</p>
                <p className="text-[13.5px] leading-snug text-white/90">
                  Mueve tu avatar con las teclas de flecha, WASD, el mando táctil o tocando cualquier zona del piso. Acércate a un stand para desbloquear su Parada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMostrarTutorial(false)}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-[12px] font-bold text-white/80 hover:bg-white/20 shrink-0"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* Mando direccional táctil (D-Pad) limpio en la esquina inferior derecha */}
        {estado === 'listo' && (
          <div className="absolute bottom-3 right-3 z-20 grid grid-cols-3 gap-1.5 p-2 rounded-2xl border border-white/15 bg-[#0D1322]/85 backdrop-blur-md select-none">
            <div />
            <BotonDir label="Avanzar" rot={0} onPress={(a) => setDir('up', a)} />
            <div />
            <BotonDir label="Izquierda" rot={-90} onPress={(a) => setDir('left', a)} />
            <BotonDir label="Retroceder" rot={180} onPress={(a) => setDir('down', a)} />
            <BotonDir label="Derecha" rot={90} onPress={(a) => setDir('right', a)} />
          </div>
        )}
      </div>

      {/* Tarjetas de proximidad fuera del lienzo 3D: nunca se superponen ni tapan el mapa ni el mando */}
      {estado === 'listo' && (cercano || personaCercana) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cercano && (
            <div className="rounded-2xl border border-[#FFDB65]/55 bg-surface p-4 space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#FFDB65]/18 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">
                  {ETIQUETA_CATEGORIA[cercano.tipo] || 'Lugar'} · {cercano.codigo}
                </span>
                <span className="text-[12px] font-semibold text-emerald-400">
                  {cercano.concurrencia} personas aquí
                </span>
              </div>
              <div>
                <h4 className="text-[16px] font-bold text-text-1 leading-tight">{cercano.nombre}</h4>
                <p className="text-[13px] text-text-2 mt-0.5">{cercano.destacado}</p>
              </div>
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                {cercano.esParada && !visitadasSet.has(cercano.id) && (
                  <button
                    type="button"
                    onClick={() => reclamarParada(cercano)}
                    style={{ backgroundColor: acento, color: textoAcento }}
                    className="rounded-xl px-3.5 py-2 text-[13px] font-bold hover:opacity-90"
                  >
                    Desbloquear Parada (+{cercano.puntosParada} pts)
                  </button>
                )}
                {cercano.esParada && visitadasSet.has(cercano.id) && (
                  <span className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3 py-1.5 text-[12.5px] font-bold">
                    Parada visitada
                  </span>
                )}
                {onVerEn2D && (
                  <button
                    type="button"
                    onClick={() => onVerEn2D(cercano)}
                    className="rounded-xl border border-border-2 bg-bg px-3 py-2 text-[12.5px] font-semibold text-text-1 hover:border-[#FFDB65]"
                  >
                    Ver ficha en 2D
                  </button>
                )}
              </div>
            </div>
          )}

          {personaCercana && (
            <div className="rounded-2xl border border-[#38BDF8]/55 bg-surface p-4 space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#38BDF8]/20 text-[#7DD3FC] px-2.5 py-0.5 text-[11px] font-bold uppercase">
                  Visitante cercano
                </span>
                <span className="text-[11.5px] font-mono text-text-3">{personaCercana.codigoQr}</span>
              </div>
              <div>
                <h4 className="text-[16px] font-bold text-text-1 leading-tight">{personaCercana.nombre}</h4>
                <p className="text-[12.5px] text-[#7DD3FC]">{personaCercana.rol}</p>
                <p className="text-[12.5px] text-text-2 mt-0.5">{personaCercana.bio}</p>
              </div>
              {conectadasSet.has(personaCercana.id) ? (
                <span className="inline-block rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3 py-1.5 text-[12px] font-bold">
                  Ya están conectados en este evento
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => conectarCon(personaCercana)}
                  className="rounded-xl bg-[#38BDF8] text-[#0B1220] px-4 py-2 text-[13px] font-bold hover:opacity-90"
                >
                  Conectar tarjeta QR
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Accesos rápidos para caminar automáticamente a cualquier zona principal en 3D */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[12.5px] font-semibold text-text-3 shrink-0">Caminar hacia:</span>
        {lugares.filter((l) => l.esParada).slice(0, 8).map((l) => {
          const visitada = visitadasSet.has(l.id);
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                const { wx, wz } = aMundo3D(l.x, l.y);
                destinoAutoRef.current = { x: wx, z: wz, lugar: l };
                setSeguirAvatar(true);
              }}
              className={`cristal-press shrink-0 rounded-xl border px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                visitada
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : 'border-border-2 bg-surface text-text-1 hover:border-[#FFDB65]'
              }`}
            >
              {l.codigo} · {l.nombre.split('·')[0].trim()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BotonDir({ label, rot, onPress }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); onPress(true); }}
      onPointerUp={() => onPress(false)}
      onPointerLeave={() => onPress(false)}
      onPointerCancel={() => onPress(false)}
      className="h-10 w-10 rounded-xl border border-white/20 bg-white/10 active:bg-[#FFDB65] active:text-[#141417] text-white flex items-center justify-center transition-colors touch-none"
    >
      <svg
        className="w-5 h-5"
        style={{ transform: `rotate(${rot}deg)` }}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m0 0l-6 6m6-6l6 6" />
      </svg>
    </button>
  );
}
