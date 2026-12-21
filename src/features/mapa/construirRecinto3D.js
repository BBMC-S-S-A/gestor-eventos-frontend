/* src/features/mapa/construirRecinto3D.js
 * Constructor modular de la escena 3D del recinto y el avatar caminante (GestBot o personaje).
 * Sólo es importado por VisorRecinto3D.jsx (lazy chunk), manteniendo `three` fuera del bundle inicial. */

import * as THREE from 'three';
import { aMundo3D, AVATAR_ESTILOS } from './catalogoRecintoDemo.js';

/* Crea una etiqueta flotante nítida usando CanvasTexture para stands y zonas */
function crearEtiquetaSprite(texto, subtexto = '', colorBorde = '#FFDB65') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(11, 16, 27, 0.90)';
  ctx.strokeStyle = colorBorde;
  ctx.lineWidth = 6;

  const r = 26;
  ctx.beginPath();
  ctx.moveTo(18 + r, 14);
  ctx.lineTo(494 - r, 14);
  ctx.quadraticCurveTo(494, 14, 494, 14 + r);
  ctx.lineTo(494, 114 - r);
  ctx.quadraticCurveTo(494, 114, 494 - r, 114);
  ctx.lineTo(18 + r, 114);
  ctx.quadraticCurveTo(18, 114, 18, 114 - r);
  ctx.lineTo(18, 14 + r);
  ctx.quadraticCurveTo(18, 14, 18 + r, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px Bahnschrift, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tituloCorto = texto.length > 26 ? `${texto.slice(0, 25)}…` : texto;
  ctx.fillText(tituloCorto, 256, subtexto ? 50 : 64);

  if (subtexto) {
    ctx.fillStyle = colorBorde;
    ctx.font = 'bold 21px Bahnschrift, system-ui, sans-serif';
    ctx.fillText(subtexto, 256, 86);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 0.80, 1);
  return sprite;
}

/* Construye la arquitectura detallada del recinto 3D usando la temática del evento */
export function construirArquitecturaRecinto3D(scene, temaMapa = null) {
  const grupo = new THREE.Group();
  grupo.name = 'recinto-arquitectonico';

  const colorPiso = new THREE.Color(temaMapa?.piso || '#0E1525');
  const colorPasillos = new THREE.Color(temaMapa?.pasillos || '#1B2742');
  const colorParedes = new THREE.Color(temaMapa?.paredes || '#1F2B44');
  const colorAcento = new THREE.Color(temaMapa?.acento || '#FFDB65');

  /* Piso principal con tono temático */
  const pisoGeo = new THREE.PlaneGeometry(48, 32);
  const pisoMat = new THREE.MeshStandardMaterial({
    color: colorPiso,
    roughness: 0.85,
    metalness: 0.15,
  });
  const piso = new THREE.Mesh(pisoGeo, pisoMat);
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  grupo.add(piso);

  /* Cuadrícula arquitectónica fina */
  const grid = new THREE.GridHelper(46, 46, colorParedes, colorPiso);
  grid.position.y = 0.015;
  grupo.add(grid);

  /* Perímetro arquitectónico del pabellón */
  const bordeMat = new THREE.MeshStandardMaterial({ color: colorParedes, roughness: 0.6, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: colorAcento, emissive: colorAcento, emissiveIntensity: 0.35 });

  const muros = [
    { w: 44, h: 1.4, d: 0.5, x: 0, z: -14.2 },
    { w: 0.5, h: 1.4, d: 28.4, x: -22, z: 0 },
    { w: 0.5, h: 1.4, d: 28.4, x: 22, z: 0 },
    { w: 12, h: 1.2, d: 0.5, x: -16, z: 14.2 },
    { w: 12, h: 1.2, d: 0.5, x: 16, z: 14.2 },
  ];
  muros.forEach((m) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(m.w, m.h, m.d), bordeMat);
    mesh.position.set(m.x, m.h / 2, m.z);
    grupo.add(mesh);
  });

  /* Corredores peatonales iluminados (alineados 1 a 1 con el plano 2D) */
  const pasilloMat = new THREE.MeshStandardMaterial({ color: colorPasillos, roughness: 0.7 });
  const lineaGuiaMat = new THREE.MeshBasicMaterial({ color: colorAcento, transparent: true, opacity: 0.35 });

  const corredores = [
    { w: 38, d: 2.6, x: 0, z: 9.8 },   // Corredor Central Sur (y ~ 85)
    { w: 2.8, d: 21, x: 0, z: 1.5 },   // Eje Central Norte-Sur (x = 50)
    { w: 2.2, d: 18, x: -11.5, z: 1 }, // Pasillo Expositores Oeste
    { w: 2.2, d: 18, x: 11.5, z: 1 },  // Pasillo Plazoleta Este
  ];
  corredores.forEach((c) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(c.w, 0.04, c.d), pasilloMat);
    p.position.set(c.x, 0.02, c.z);
    grupo.add(p);

    const linea = new THREE.Mesh(
      new THREE.BoxGeometry(c.w > c.d ? c.w - 1.5 : 0.12, 0.05, c.d > c.w ? c.d - 1.5 : 0.12),
      lineaGuiaMat,
    );
    linea.position.set(c.x, 0.03, c.z);
    grupo.add(linea);
  });

  /* ── ZONA 1: ARENA PRINCIPAL ESPORTS (Norte Centro) ── */
  const arenaBase = new THREE.Mesh(
    new THREE.BoxGeometry(14.5, 0.25, 8.2),
    new THREE.MeshStandardMaterial({ color: 0x181f36, roughness: 0.5, metalness: 0.25 }),
  );
  arenaBase.position.set(0, 0.125, -8.2);
  grupo.add(arenaBase);

  const tarima = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.9, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x22293e, roughness: 0.4, metalness: 0.5 }),
  );
  tarima.position.set(0, 0.55, -10.5);
  grupo.add(tarima);

  /* Pantalla LED gigante temática */
  const pantallaLed = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 3.2, 0.25),
    new THREE.MeshStandardMaterial({
      color: colorAcento,
      emissive: colorAcento,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    }),
  );
  pantallaLed.position.set(0, 2.7, -11.7);
  grupo.add(pantallaLed);

  /* Arcos de iluminación (trusses) sobre la arena */
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
  [-5.2, 5.2].forEach((tx) => {
    const pilar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 0.35), trussMat);
    pilar.position.set(tx, 2.6, -11.5);
    grupo.add(pilar);
  });
  const viga = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.35, 0.35), trussMat);
  viga.position.set(0, 5.1, -11.5);
  grupo.add(viga);

  /* Gradas escalonadas frente al escenario */
  for (let i = 0; i < 3; i += 1) {
    const grada = new THREE.Mesh(
      new THREE.BoxGeometry(10.2 + i * 1.1, 0.35 + i * 0.22, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x26314c, roughness: 0.7 }),
    );
    grada.position.set(0, 0.25 + i * 0.14, -6.5 + i * 1.15);
    grupo.add(grada);
  }

  /* ── ZONA 2: PABELLÓN DE EXPOSITORES (Ala Oeste) ── */
  const pisoExpo = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.08, 14.5),
    new THREE.MeshStandardMaterial({ color: 0x101e34, roughness: 0.8 }),
  );
  pisoExpo.position.set(-14.6, 0.04, -3.2);
  grupo.add(pisoExpo);

  /* ── ZONA 3: PLAZOLETA GASTRONÓMICA POS (Ala Este) ── */
  const pisoGastro = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 0.08, 14.5),
    new THREE.MeshStandardMaterial({ color: 0x0d2626, roughness: 0.8 }),
  );
  pisoGastro.position.set(14.6, 0.04, -3.2);
  grupo.add(pisoGastro);

  /* Mesas bistro en la plazoleta */
  const mesaMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45, metalness: 0.2 });
  const pataMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const mx = 10.2 + col * 2.2;
      const mz = -6.5 + row * 3.8;
      const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16), mesaMat);
      tapa.position.set(mx, 0.78, mz);
      const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 10), pataMat);
      pata.position.set(mx, 0.38, mz);
      grupo.add(tapa, pata);
    }
  }

  /* ── ZONA 4: LOUNGE RUEDA DE NEGOCIOS (Centro Sur) ── */
  const pisoB2B = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.6, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x221b3d, roughness: 0.7 }),
  );
  pisoB2B.position.set(0, 0.06, 4.4);
  grupo.add(pisoB2B);

  const anilloB2B = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.55, 32),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
  );
  anilloB2B.rotation.x = -Math.PI / 2;
  anilloB2B.position.set(0, 0.13, 4.4);
  grupo.add(anilloB2B);

  /* ── ARCOS DE PUERTAS (Norte y Este) ── */
  [
    { x: -11.4, z: 10.2, color: 0xffdb65 },
    { x: 12.3, z: 10.2, color: 0x10b981 },
  ].forEach((arco) => {
    const aMat = new THREE.MeshStandardMaterial({ color: arco.color, emissive: arco.color, emissiveIntensity: 0.35 });
    const izq = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), aMat);
    izq.position.set(arco.x - 1.9, 1.6, arco.z);
    const der = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), aMat);
    der.position.set(arco.x + 1.9, 1.6, arco.z);
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.42, 0.42), trimMat);
    top.position.set(arco.x, 3.2, arco.z);
    grupo.add(izq, der, top);
  });

  scene.add(grupo);
  return grupo;
}

/* Construye los stands 3D + balizas flotantes (Paradas estilo Pokémon GO con identidad Gestek) */
export function construirParadas3D(scene, lugares = [], visitadasSet = new Set()) {
  const grupo = new THREE.Group();
  grupo.name = 'paradas-recinto';
  const referencias = [];

  lugares.forEach((lugar) => {
    const { wx, wz } = aMundo3D(lugar.x, lugar.y);
    const nodo = new THREE.Group();
    nodo.position.set(wx, 0, wz);
    nodo.userData = { lugarId: lugar.id };

    const visitada = visitadasSet.has(lugar.id);
    const colorHex = visitada ? '#10B981' : (lugar.color || '#FFDB65');
    const colorNum = new THREE.Color(colorHex);

    /* Estructura física del stand o local */
    if (lugar.tipo === 'expositor' || lugar.tipo === 'comida') {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.16, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.6 }),
      );
      base.position.y = 0.08;
      nodo.add(base);

      const mostrador = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.95, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.3 }),
      );
      mostrador.position.set(0, 0.55, -0.45);
      nodo.add(mostrador);

      const techo = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.14, 2.3),
        new THREE.MeshStandardMaterial({ color: colorNum, emissive: colorNum, emissiveIntensity: 0.25, roughness: 0.35 }),
      );
      techo.position.y = 2.35;
      nodo.add(techo);

      [[-1.15, -0.95], [1.15, -0.95]].forEach(([px, pz]) => {
        const poste = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, 2.3, 8),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 }),
        );
        poste.position.set(px, 1.15, pz);
        nodo.add(poste);
      });
    }

    /* Anillo luminoso en el suelo (zona de proximidad de la Parada) */
    const anilloSuelo = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.72, 32),
      new THREE.MeshBasicMaterial({
        color: colorNum,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: lugar.esParada ? 0.65 : 0.3,
      }),
    );
    anilloSuelo.rotation.x = -Math.PI / 2;
    anilloSuelo.position.y = 0.09;
    nodo.add(anilloSuelo);

    /* Baliza flotante giratoria (eslabón doble Gestek) para las Paradas coleccionables */
    let baliza = null;
    if (lugar.esParada) {
      baliza = new THREE.Group();
      baliza.position.y = 3.35;
      const matBaliza = new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: 0.65,
        metalness: 0.7,
        roughness: 0.2,
      });
      const aro1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 12, 28), matBaliza);
      aro1.rotation.z = Math.PI / 4;
      const aro2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 12, 28), matBaliza);
      aro2.rotation.z = -Math.PI / 4;
      aro2.rotation.y = Math.PI / 2;
      baliza.add(aro1, aro2);
      nodo.add(baliza);
    }

    /* Etiqueta flotante limpia y corta del punto */
    const nombreCorto = lugar.nombre.split('·')[0].trim();
    const sprite = crearEtiquetaSprite(
      nombreCorto,
      visitada ? 'Visitada' : lugar.esParada ? `${lugar.codigo} · +${lugar.puntosParada} pts` : lugar.codigo,
      colorHex,
    );
    if (sprite) {
      sprite.position.y = lugar.esParada ? 4.25 : 3.05;
      nodo.add(sprite);
    }

    grupo.add(nodo);
    referencias.push({
      id: lugar.id,
      lugar,
      wx,
      wz,
      nodo,
      baliza,
      anilloSuelo,
      visitada,
    });
  });

  scene.add(grupo);
  return { grupo, referencias };
}

/* Construye el Avatar 3D caminante (GestBot estilo WALL-E por defecto o personaje personalizable) */
export function construirAvatar3D(perfil = {}) {
  const estilo = AVATAR_ESTILOS.find((e) => e.id === perfil.estiloId) || AVATAR_ESTILOS[0];
  const accesorio = perfil.accesorioId || 'ninguno';

  const root = new THREE.Group();
  root.name = 'avatar-jugador';

  const matCuerpo = new THREE.MeshStandardMaterial({
    color: new THREE.Color(estilo.cuerpo),
    metalness: estilo.tipo === 'robot' ? 0.55 : 0.15,
    roughness: estilo.tipo === 'robot' ? 0.28 : 0.6,
  });
  const matAcento = new THREE.MeshStandardMaterial({
    color: new THREE.Color(estilo.acento),
    metalness: 0.4,
    roughness: 0.45,
  });
  const matVisor = new THREE.MeshStandardMaterial({
    color: new THREE.Color(estilo.visor),
    emissive: new THREE.Color(estilo.visor),
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });

  const cuerpoGrupo = new THREE.Group();
  root.add(cuerpoGrupo);

  if (estilo.tipo === 'robot') {
    /* Orugas laterales estilo GestBot */
    [-0.52, 0.52].forEach((ox) => {
      const oruga = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.95), matAcento);
      oruga.position.set(ox, 0.22, 0);
      cuerpoGrupo.add(oruga);
    });

    /* Chasis principal */
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.78), matCuerpo);
    torso.position.y = 0.74;
    cuerpoGrupo.add(torso);

    /* Emblema del pecho */
    const emblema = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18), matVisor);
    emblema.position.set(0, 0.74, 0.41);
    cuerpoGrupo.add(emblema);

    /* Cuello y cabeza rectangular con visor luminoso */
    const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), matAcento);
    cuello.position.y = 1.18;
    cuerpoGrupo.add(cuello);

    const cabeza = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.62), matAcento);
    cabeza.position.y = 1.54;
    cuerpoGrupo.add(cabeza);

    /* Ojos LED expresivos */
    [-0.22, 0.22].forEach((ex) => {
      const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), matVisor);
      ojo.position.set(ex, 1.55, 0.30);
      cuerpoGrupo.add(ojo);
    });

    /* Antena dorada superior */
    const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), matCuerpo);
    antena.position.y = 1.96;
    const punta = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), matVisor);
    punta.position.y = 2.15;
    cuerpoGrupo.add(antena, punta);
  } else {
    /* Personaje estilizado (Explorador o Gamer Neon) */
    const piernaIzq = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 10), matAcento);
    piernaIzq.position.set(-0.2, 0.28, 0);
    const piernaDer = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 10), matAcento);
    piernaDer.position.set(0.2, 0.28, 0);
    cuerpoGrupo.add(piernaIzq, piernaDer);

    const chaqueta = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.78, 16), matCuerpo);
    chaqueta.position.y = 0.92;
    cuerpoGrupo.add(chaqueta);

    const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.28), matAcento);
    mochila.position.set(0, 0.95, -0.36);
    cuerpoGrupo.add(mochila);

    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 }));
    cabeza.position.y = 1.62;
    cuerpoGrupo.add(cabeza);

    const gafas = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.16), matVisor);
    gafas.position.set(0, 1.64, 0.32);
    cuerpoGrupo.add(gafas);
  }

  /* Accesorios desbloqueables sobre la cabeza */
  if (accesorio === 'corona') {
    const corona = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.07, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffdb65, emissive: 0xffb800, emissiveIntensity: 0.5, metalness: 0.8 }),
    );
    corona.rotation.x = Math.PI / 2;
    corona.position.y = 2.05;
    cuerpoGrupo.add(corona);
  } else if (accesorio === 'chef') {
    const gorro = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.28, 0.42, 14),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    );
    gorro.position.y = 2.08;
    cuerpoGrupo.add(gorro);
  } else if (accesorio === 'visor') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.045, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.62;
    cuerpoGrupo.add(halo);
  }

  /* Anillo radar en el suelo (efecto sonar bajo el avatar) */
  const auraMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(estilo.aura),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const anilloBase = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.96, 32), auraMat);
  anilloBase.rotation.x = -Math.PI / 2;
  anilloBase.position.y = 0.07;
  root.add(anilloBase);

  const pulsoRadar = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 32),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(estilo.aura),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    }),
  );
  pulsoRadar.rotation.x = -Math.PI / 2;
  pulsoRadar.position.y = 0.06;
  root.add(pulsoRadar);

  /* Luz puntual cálida que acompaña al avatar por el recinto */
  const luzAvatar = new THREE.PointLight(new THREE.Color(estilo.aura), 1.4, 8);
  luzAvatar.position.set(0, 2.2, 0);
  root.add(luzAvatar);

  return { root, cuerpoGrupo, pulsoRadar };
}

/* Construye avatares amigables en el recinto para probar conexiones sociales QR opt-in */
export function construirAvataresAmbiente3D(scene, personas = [], conectadasSet = new Set()) {
  const grupo = new THREE.Group();
  grupo.name = 'avatares-ambiente';
  const referencias = [];

  personas.forEach((persona, idx) => {
    const { wx, wz } = aMundo3D(persona.x, persona.y);
    const av = construirAvatar3D({
      estiloId: persona.estiloId || 'gestbot-cian',
      accesorioId: persona.accesorioId || 'ninguno',
    });
    av.root.position.set(wx, 0, wz);
    av.root.rotation.y = (idx * 1.4) % (Math.PI * 2);

    const conectada = conectadasSet.has(persona.id);
    const sprite = crearEtiquetaSprite(
      persona.nombre,
      conectada ? 'Conectado' : 'Conectar QR',
      conectada ? '#10B981' : '#38BDF8',
    );
    if (sprite) {
      sprite.position.y = 2.85;
      sprite.scale.set(2.8, 0.70, 1);
      av.root.add(sprite);
    }

    grupo.add(av.root);
    referencias.push({
      id: persona.id,
      persona,
      wx,
      wz,
      avatar: av,
      conectada,
    });
  });

  scene.add(grupo);
  return { grupo, referencias };
}
