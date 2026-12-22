/* src/lib/audioPromoGestek.js
 * Motor de sonido cinematográfico con Web Audio API para el video promocional de Gestek.
 *   - Reverb algorítmica estéreo (ConvolverNode) con decaimiento suave de 1.8 s.
 *   - Cama armónica cálida (Dm9, Bbmaj7, Gm9, A7sus4) con filtro paso bajo y pulso subgrave.
 *   - Foley orgánico y metálico enviado a bus seco y bus de reverb (cero ondas square secas). */

function crearContextoAudio() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    return new Ctx();
  } catch {
    return null;
  }
}

function crearImpulsoReverb(ac, duracion = 1.8, decaimiento = 2.6) {
  const largo = Math.floor(ac.sampleRate * duracion);
  const buffer = ac.createBuffer(2, largo, ac.sampleRate);
  for (let canal = 0; canal < 2; canal += 1) {
    const datos = buffer.getChannelData(canal);
    let previo = 0;
    for (let i = 0; i < largo; i += 1) {
      const env = Math.pow(1 - i / largo, decaimiento);
      // Suavizado ligero para evitar cola metálica áspera
      const blanco = Math.random() * 2 - 1;
      previo = previo * 0.42 + blanco * 0.58;
      datos[i] = previo * env * 0.65;
    }
  }
  return buffer;
}

function crearRuidoRosa(ac, duracion) {
  const largo = Math.max(256, Math.floor(ac.sampleRate * duracion));
  const buffer = ac.createBuffer(1, largo, ac.sampleRate);
  const salida = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < largo; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    salida[i] = (b0 + b1 + b2 + white * 0.18) * 0.65;
  }
  return buffer;
}

const ACORDES_PAD = [
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [116.54, 174.61, 220.0, 261.63, 293.66], // Bbmaj7
  [98.0, 146.83, 174.61, 220.0, 233.08],   // Gm9
  [110.0, 164.81, 196.0, 293.66, 329.63],  // A7sus4
];

export function crearMotorAudioPromo() {
  let ctx = null;
  let master = null;
  let reverbBus = null;
  let musicBus = null;
  let chordTimer = null;
  let chordIdx = 0;
  let habilitado = true;
  let activo = false;

  const asegurarContexto = () => {
    if (!ctx) {
      ctx = crearContextoAudio();
      if (!ctx) return null;

      master = ctx.createGain();
      master.gain.value = habilitado ? 0.52 : 0.0001;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 18;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;

      master.connect(limiter);
      limiter.connect(ctx.destination);

      // Bus estéreo de reverb algorítmica
      const convolver = ctx.createConvolver();
      convolver.buffer = crearImpulsoReverb(ctx, 1.8, 2.7);
      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 4200;

      reverbBus = ctx.createGain();
      reverbBus.gain.value = 0.38;
      reverbBus.connect(convolver);
      convolver.connect(reverbFilter);
      reverbFilter.connect(master);

      // Bus de cama armónica
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.28;
      musicBus.connect(master);
      musicBus.connect(reverbBus);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        /* El navegador habilita audio al recibir interacción directa. */
      });
    }
    return ctx;
  };

  const tocarAcorde = (ac) => {
    if (!musicBus || !activo || !habilitado) return;
    const notas = ACORDES_PAD[chordIdx % ACORDES_PAD.length];
    chordIdx += 1;
    const ahora = ac.currentTime;
    const dur = 2.65;

    try {
      // Subgrave suave de pulso
      const sub = ac.createOscillator();
      const subG = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(notas[0] / 2, ahora);
      subG.gain.setValueAtTime(0.0001, ahora);
      subG.gain.exponentialRampToValueAtTime(0.26, ahora + 0.22);
      subG.gain.exponentialRampToValueAtTime(0.0001, ahora + dur);
      sub.connect(subG);
      subG.connect(musicBus);
      sub.start(ahora);
      sub.stop(ahora + dur + 0.08);

      // Voces tipo Rhodes / synth cálido filtrado
      const lpf = ac.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(520, ahora);
      lpf.frequency.exponentialRampToValueAtTime(1150, ahora + 0.55);
      lpf.frequency.exponentialRampToValueAtTime(420, ahora + dur);
      lpf.connect(musicBus);

      notas.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, ahora);
        osc.detune.setValueAtTime((idx - 2) * 3.5, ahora);

        const pico = idx === 0 ? 0.14 : 0.085;
        g.gain.setValueAtTime(0.0001, ahora + idx * 0.025);
        g.gain.exponentialRampToValueAtTime(pico, ahora + 0.18 + idx * 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, ahora + dur);

        osc.connect(g);
        g.connect(lpf);
        osc.start(ahora + idx * 0.02);
        osc.stop(ahora + dur + 0.1);
      });
    } catch {
      /* Acorde opcional; nunca interrumpe la reproducción. */
    }
  };

  const iniciarMusica = (ac) => {
    if (chordTimer) return;
    tocarAcorde(ac);
    chordTimer = setInterval(() => {
      if (activo && habilitado && ctx && ctx.state === 'running') {
        tocarAcorde(ctx);
      }
    }, 2400);
  };

  const detenerMusica = () => {
    if (chordTimer) {
      clearInterval(chordTimer);
      chordTimer = null;
    }
  };

  const conectarSalida = (nodo, nivelSeco = 0.85, nivelReverb = 0.35) => {
    if (!ctx || !master || !reverbBus) return;
    const gDry = ctx.createGain();
    gDry.gain.value = nivelSeco;
    nodo.connect(gDry);
    gDry.connect(master);

    if (nivelReverb > 0) {
      const gWet = ctx.createGain();
      gWet.gain.value = nivelReverb;
      nodo.connect(gWet);
      gWet.connect(reverbBus);
    }
  };

  const tonoSuave = (ac, { freqIni, freqFin, dur = 0.16, vol = 0.2, tipo = 'sine', delay = 0, wet = 0.35 }) => {
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const lpf = ac.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 3400;

    osc.type = tipo;
    osc.frequency.setValueAtTime(freqIni, t0);
    if (freqFin && freqFin !== freqIni) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqFin), t0 + dur);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(lpf);
    lpf.connect(g);
    conectarSalida(g, 0.9, wet);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  };

  const parcialMetalico = (ac, freqBase, delay = 0, vol = 0.16) => {
    // Parciales FM inarmónicos suaves para timbre de eslabón dorado forjado
    const parciales = [
      { mult: 1.0, amp: 1.0, dur: 0.42 },
      { mult: 2.76, amp: 0.32, dur: 0.24 },
      { mult: 5.4, amp: 0.14, dur: 0.13 },
    ];
    parciales.forEach((p) => {
      tonoSuave(ac, {
        freqIni: freqBase * p.mult,
        freqFin: freqBase * p.mult * 0.996,
        dur: p.dur,
        vol: vol * p.amp,
        tipo: 'sine',
        delay,
        wet: 0.55,
      });
    });
  };

  return {
    activar() {
      activo = true;
      if (!habilitado) return;
      const ac = asegurarContexto();
      if (!ac) return;
      if (master) master.gain.setTargetAtTime(0.52, ac.currentTime, 0.06);
      if (musicBus) musicBus.gain.setTargetAtTime(0.28, ac.currentTime, 0.08);
      iniciarMusica(ac);
    },
    detener() {
      activo = false;
      detenerMusica();
      if (ctx && master) {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.09);
      }
    },
    setHabilitado(valor) {
      habilitado = Boolean(valor);
      if (!habilitado) {
        detenerMusica();
        if (ctx && master) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      } else if (activo) {
        const ac = asegurarContexto();
        if (!ac) return;
        if (master) master.gain.setTargetAtTime(0.52, ac.currentTime, 0.06);
        iniciarMusica(ac);
      }
    },
    reproducirEfecto(tipo, extra = 0) {
      if (!habilitado || !activo) return;
      const ac = asegurarContexto();
      if (!ac || ac.state !== 'running') return;

      try {
        switch (tipo) {
          case 'pop':
            // Golpe orgánico tipo marimba o gota cálida
            tonoSuave(ac, { freqIni: 320, freqFin: 112, dur: 0.065, vol: 0.19, tipo: 'triangle', wet: 0.28 });
            break;
          case 'whoosh': {
            const dur = 0.42;
            const src = ac.createBufferSource();
            src.buffer = crearRuidoRosa(ac, dur);
            const bpf = ac.createBiquadFilter();
            bpf.type = 'bandpass';
            bpf.Q.value = 1.6;
            const t0 = ac.currentTime;
            bpf.frequency.setValueAtTime(180, t0);
            bpf.frequency.exponentialRampToValueAtTime(1750, t0 + dur * 0.48);
            bpf.frequency.exponentialRampToValueAtTime(360, t0 + dur);
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.24, t0 + dur * 0.35);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(bpf);
            bpf.connect(g);
            conectarSalida(g, 0.72, 0.6);
            src.start(t0);
            src.stop(t0 + dur + 0.04);
            break;
          }
          case 'click': {
            // Toque háptico de cristal (impulso ultra corto filtrado a 2400 Hz)
            const dur = 0.02;
            const src = ac.createBufferSource();
            src.buffer = crearRuidoRosa(ac, dur);
            const bpf = ac.createBiquadFilter();
            bpf.type = 'bandpass';
            bpf.frequency.value = 2400;
            bpf.Q.value = 4.2;
            const t0 = ac.currentTime;
            const g = ac.createGain();
            g.gain.setValueAtTime(0.001, t0);
            g.gain.linearRampToValueAtTime(0.32, t0 + 0.002);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(bpf);
            bpf.connect(g);
            conectarSalida(g, 0.9, 0.25);
            src.start(t0);
            src.stop(t0 + dur + 0.02);
            break;
          }
          case 'qr': {
            // Arpegio cristalino elegante (D5, F#5, A5, E6)
            const notasQr = [587.33, 739.99, 880.0, 1318.51];
            notasQr.forEach((n, i) => {
              tonoSuave(ac, { freqIni: n, freqFin: n, dur: 0.42, vol: 0.14 - i * 0.015, tipo: 'sine', delay: i * 0.06, wet: 0.65 });
            });
            break;
          }
          case 'eslabon': {
            const pentatonica = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
            const base = pentatonica[Math.min(pentatonica.length - 1, Math.max(0, Number(extra) || 0))];
            parcialMetalico(ac, base, 0, 0.18);
            tonoSuave(ac, { freqIni: base / 2, freqFin: base / 2, dur: 0.16, vol: 0.12, tipo: 'triangle', wet: 0.35 });
            break;
          }
          case 'caida': {
            // Subgrave cinematográfico con roce metálico ligero
            tonoSuave(ac, { freqIni: 112, freqFin: 36, dur: 0.72, vol: 0.34, tipo: 'sine', wet: 0.45 });
            const dur = 0.55;
            const src = ac.createBufferSource();
            src.buffer = crearRuidoRosa(ac, dur);
            const bpf = ac.createBiquadFilter();
            bpf.type = 'bandpass';
            bpf.Q.value = 3.0;
            bpf.frequency.setValueAtTime(1400, ac.currentTime);
            bpf.frequency.exponentialRampToValueAtTime(220, ac.currentTime + dur);
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, ac.currentTime);
            g.gain.linearRampToValueAtTime(0.14, ac.currentTime + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
            src.connect(bpf);
            bpf.connect(g);
            conectarSalida(g, 0.65, 0.55);
            src.start(ac.currentTime);
            src.stop(ac.currentTime + dur + 0.03);
            break;
          }
          case 'logo': {
            // Enganche metálico + acorde dorado amplio (D3, A3, E4, F#4, A4, D5)
            parcialMetalico(ac, 293.66, 0, 0.2);
            const acordeLogo = [146.83, 220.0, 329.63, 369.99, 440.0, 587.33];
            acordeLogo.forEach((f, i) => {
              tonoSuave(ac, {
                freqIni: f,
                freqFin: f,
                dur: 1.9,
                vol: i < 2 ? 0.16 : 0.11,
                tipo: i < 2 ? 'triangle' : 'sine',
                delay: 0.06 + i * 0.025,
                wet: 0.72,
              });
            });
            break;
          }
          default:
            break;
        }
      } catch {
        /* Efecto opcional; si falla no bloquea el video. */
      }
    },
  };
}
