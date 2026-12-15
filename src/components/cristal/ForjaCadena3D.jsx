/* src/components/cristal/ForjaCadena3D.jsx — Cadena metálica 3D interactiva (Three.js WebGL).
 *
 * Carga diferida (React.lazy) para no pesar en el arranque inicial.
 * Dibuja 4 eslabones ovalados entrelazados a 90° en 3D real con acabado PBR
 * seleccionable (Oro Cristal A / Plata Pulida / Bronce Forjado), órbita táctil
 * y estallido de chispas doradas al forjar el pase QR. */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const METALES_FORJA = [
  { id: 'oro',    nombre: 'Oro Cristal A',   color: 0xffdb65, emisivo: 0x3b2a04, metal: 0.92, rugosidad: 0.22, muestra: 'radial-gradient(circle at 32% 22%, #fff6d0, #ffdb65 40%, #8a6412 85%)' },
  { id: 'plata',  nombre: 'Plata Pulida',    color: 0xe6e8ef, emisivo: 0x161820, metal: 0.95, rugosidad: 0.16, muestra: 'radial-gradient(circle at 32% 22%, #ffffff, #d3d7e2 45%, #5b6170 85%)' },
  { id: 'bronce', nombre: 'Bronce Forjado',  color: 0xd98e54, emisivo: 0x2b1305, metal: 0.88, rugosidad: 0.28, muestra: 'radial-gradient(circle at 32% 22%, #ffe0c4, #d98e54 42%, #6b3510 85%)' },
];

/* Curva cerrada en forma de estadio/eslabón ovalado 3D */
function crearGeometriaEslabon() {
  const pts = [];
  const largo = 0.85;
  const radio = 0.52;
  const pasos = 48;
  for (let i = 0; i < pasos; i++) {
    const t = (i / pasos) * Math.PI * 2;
    const cx = Math.cos(t) >= 0 ? largo * 0.5 : -largo * 0.5;
    const x = cx + Math.cos(t) * radio;
    const y = Math.sin(t) * radio;
    pts.push(new THREE.Vector3(x, y, 0));
  }
  const curva = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curva, 72, 0.155, 20, true);
}

export default function ForjaCadena3D({
  metal = 'oro',
  forjando = false,
  eslabonesListos = 3,
  altura = 300,
}) {
  const hostRef = useRef(null);
  const stateRef = useRef({ metal, forjando, eslabonesListos });
  stateRef.current = { metal, forjando, eslabonesListos };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let cancelado = false;
    let rafId = 0;
    let renderer = null;
    let controls = null;

    try {
      const w = host.clientWidth || 520;
      const h = host.clientHeight || altura;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
      camera.position.set(0, 0.55, 6.4);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      /* Iluminación de estudio de joyería */
      scene.add(new THREE.AmbientLight(0xfff5de, 0.7));
      const key = new THREE.DirectionalLight(0xfff3d1, 2.4);
      key.position.set(5, 7, 6);
      scene.add(key);

      const rim = new THREE.DirectionalLight(0xa5b4fc, 1.2);
      rim.position.set(-6, -3, -5);
      scene.add(rim);

      const forgeLight = new THREE.PointLight(0xffdb65, 0, 12);
      forgeLight.position.set(0, 0.6, 2.2);
      scene.add(forgeLight);

      /* Cadena de 4 eslabones entrelazados a 90° */
      const grupo = new THREE.Group();
      scene.add(grupo);

      const geom = crearGeometriaEslabon();
      const matActivo = new THREE.MeshStandardMaterial({
        color: 0xffdb65,
        emissive: 0x3b2a04,
        metalness: 0.92,
        roughness: 0.22,
      });
      const matPendiente = new THREE.MeshStandardMaterial({
        color: 0x52525b,
        emissive: 0x0a0a0c,
        metalness: 0.7,
        roughness: 0.45,
      });

      const eslabonesMeshes = [];
      for (let i = 0; i < 4; i++) {
        const mesh = new THREE.Mesh(geom, matActivo);
        mesh.position.x = (i - 1.5) * 1.42;
        mesh.rotation.x = i % 2 === 0 ? 0.2 : Math.PI * 0.5 + 0.2;
        grupo.add(mesh);
        eslabonesMeshes.push(mesh);
      }

      /* Partículas de chispas de forja */
      const sparkCount = 48;
      const sparkPos = new Float32Array(sparkCount * 3);
      const sparkVel = Array.from({ length: sparkCount }, () => ({
        vx: (Math.random() - 0.5) * 0.14,
        vy: Math.random() * 0.12 + 0.02,
        vz: (Math.random() - 0.5) * 0.14,
      }));
      const sparkGeom = new THREE.BufferGeometry();
      sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
      const sparkMat = new THREE.PointsMaterial({
        color: 0xffe89e,
        size: 0.12,
        transparent: true,
        opacity: 0,
      });
      const sparks = new THREE.Points(sparkGeom, sparkMat);
      scene.add(sparks);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 4.2;
      controls.maxDistance = 9.5;

      const onResize = () => {
        if (!host || !renderer) return;
        const nw = host.clientWidth || 520;
        const nh = host.clientHeight || altura;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', onResize);

      let t = 0;
      let forjandoPrev = false;
      const resetSparks = () => {
        for (let i = 0; i < sparkCount; i++) {
          sparkPos[i * 3] = (Math.random() - 0.5) * 1.8;
          sparkPos[i * 3 + 1] = (Math.random() - 0.5) * 0.6;
          sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
        }
        sparkGeom.attributes.position.needsUpdate = true;
      };

      const anim = () => {
        if (cancelado) return;
        rafId = window.requestAnimationFrame(anim);
        t += 0.016;

        const { metal: mId, forjando: esForja, eslabonesListos: listos } = stateRef.current;
        const mDef = METALES_FORJA.find((m) => m.id === mId) || METALES_FORJA[0];
        matActivo.color.setHex(mDef.color);
        matActivo.emissive.setHex(mDef.emisivo);
        matActivo.metalness = mDef.metal;
        matActivo.roughness = mDef.rugosidad;

        eslabonesMeshes.forEach((mesh, idx) => {
          mesh.material = (esForja || idx < listos) ? matActivo : matPendiente;
        });

        if (esForja && !forjandoPrev) resetSparks();
        forjandoPrev = esForja;

        if (esForja) {
          grupo.rotation.y += 0.048;
          grupo.rotation.z = Math.sin(t * 9) * 0.09;
          forgeLight.intensity = 2.8 + Math.sin(t * 18) * 1.4;
          sparkMat.opacity = 0.92;
          for (let i = 0; i < sparkCount; i++) {
            sparkPos[i * 3]     += sparkVel[i].vx;
            sparkPos[i * 3 + 1] += sparkVel[i].vy;
            sparkPos[i * 3 + 2] += sparkVel[i].vz;
            sparkVel[i].vy -= 0.003;
            if (sparkPos[i * 3 + 1] < -2.2) {
              sparkPos[i * 3] = (Math.random() - 0.5) * 1.6;
              sparkPos[i * 3 + 1] = 0;
              sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
              sparkVel[i].vy = Math.random() * 0.12 + 0.03;
            }
          }
          sparkGeom.attributes.position.needsUpdate = true;
        } else {
          grupo.rotation.y = Math.sin(t * 0.55) * 0.35;
          grupo.rotation.z = Math.cos(t * 0.4) * 0.06;
          grupo.position.y = Math.sin(t * 1.2) * 0.08;
          forgeLight.intensity *= 0.9;
          sparkMat.opacity *= 0.88;
        }

        controls.update();
        renderer.render(scene, camera);
      };
      anim();

      return () => {
        cancelado = true;
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        geom.dispose();
        matActivo.dispose();
        matPendiente.dispose();
        sparkGeom.dispose();
        sparkMat.dispose();
        controls?.dispose();
        renderer?.dispose();
      };
    } catch {
      /* si WebGL no está disponible el contenedor padre ofrece el modo QR plano */
      return undefined;
    }
  }, [altura]);

  return (
    <div
      ref={hostRef}
      style={{ height: `${altura}px` }}
      className="w-full cursor-grab active:cursor-grabbing"
      data-testid="forja-cadena-3d-canvas"
    />
  );
}
