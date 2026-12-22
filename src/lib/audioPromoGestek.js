/* src/lib/audioPromoGestek.js
 * Motor de sonido sintetizado via Web Audio API para el video promocional de Gestek.
 * Cero archivos MP3 externos y cero dependencias. Si el navegador no soporta audio
 * o restringe la reproducción, falla en silencio sin interrumpir la animación. */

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

export function crearMotorAudioPromo() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let padOscA = null;
  let padOscB = null;
  let habilitado = true;
  let activo = false;

  const asegurarContexto = () => {
    if (!ctx) {
      ctx = crearContextoAudio();
      if (!ctx) return null;
      master = ctx.createGain();
      master.gain.value = habilitado ? 0.42 : 0;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        /* Navegador aún espera interacción directa; se reintenta en el próximo toque. */
      });
    }
    return ctx;
  };

  const iniciarPad = (ac) => {
    if (padOscA || !master) return;
    try {
      const filtro = ac.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 340;
      filtro.Q.value = 0.8;

      padGain = ac.createGain();
      padGain.gain.setValueAtTime(0.0001, ac.currentTime);
      padGain.gain.exponentialRampToValueAtTime(0.11, ac.currentTime + 0.9);

      padOscA = ac.createOscillator();
      padOscA.type = 'triangle';
      padOscA.frequency.value = 65.41; // C2

      padOscB = ac.createOscillator();
      padOscB.type = 'sine';
      padOscB.frequency.value = 98.0; // G2

      padOscA.connect(filtro);
      padOscB.connect(filtro);
      filtro.connect(padGain);
      padGain.connect(master);

      padOscA.start();
      padOscB.start();
    } catch {
      /* Pad opcional; si falla no bloquea los efectos. */
    }
  };

  const detenerPad = () => {
    if (!padOscA || !ctx || !padGain) return;
    const ahora = ctx.currentTime;
    try {
      padGain.gain.cancelScheduledValues(ahora);
      padGain.gain.setTargetAtTime(0.0001, ahora, 0.14);
      const oscA = padOscA;
      const oscB = padOscB;
      padOscA = null;
      padOscB = null;
      padGain = null;
      setTimeout(() => {
        try { oscA.stop(); } catch { /* ya detenido */ }
        try { oscB.stop(); } catch { /* ya detenido */ }
      }, 420);
    } catch {
      padOscA = null;
      padOscB = null;
      padGain = null;
    }
  };

  const pulsoTono = (ac, { freqIni, freqFin, dur = 0.12, vol = 0.22, tipo = 'sine', delay = 0 }) => {
    if (!master) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freqIni, t0);
    if (freqFin && freqFin !== freqIni) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqFin), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  };

  const ruidoFiltrado = (ac, { freqIni = 320, freqFin = 1900, dur = 0.24, vol = 0.18, q = 2.4 }) => {
    if (!master) return;
    const size = Math.max(256, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, size, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;

    const filtro = ac.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.Q.value = q;
    const t0 = ac.currentTime;
    filtro.frequency.setValueAtTime(freqIni, t0);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(80, freqFin), t0 + dur);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filtro);
    filtro.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  };

  return {
    activar() {
      activo = true;
      if (!habilitado) return;
      const ac = asegurarContexto();
      if (!ac) return;
      if (master) master.gain.setTargetAtTime(0.42, ac.currentTime, 0.08);
      iniciarPad(ac);
    },
    detener() {
      activo = false;
      detenerPad();
      if (ctx && master) {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
    },
    setHabilitado(valor) {
      habilitado = Boolean(valor);
      if (!habilitado) {
        detenerPad();
        if (ctx && master) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } else if (activo) {
        const ac = asegurarContexto();
        if (!ac) return;
        if (master) master.gain.setTargetAtTime(0.42, ac.currentTime, 0.08);
        iniciarPad(ac);
      }
    },
    reproducirEfecto(tipo, extra = 0) {
      if (!habilitado || !activo) return;
      const ac = asegurarContexto();
      if (!ac || ac.state !== 'running') return;
      try {
        switch (tipo) {
          case 'pop':
            pulsoTono(ac, { freqIni: 220, freqFin: 420, dur: 0.085, vol: 0.16, tipo: 'triangle' });
            break;
          case 'whoosh':
            ruidoFiltrado(ac, { freqIni: 280, freqFin: 2100, dur: 0.28, vol: 0.22, q: 1.8 });
            pulsoTono(ac, { freqIni: 120, freqFin: 78, dur: 0.2, vol: 0.15, tipo: 'sine' });
            break;
          case 'click':
            pulsoTono(ac, { freqIni: 1180, freqFin: 480, dur: 0.045, vol: 0.18, tipo: 'square' });
            break;
          case 'qr':
            pulsoTono(ac, { freqIni: 587.33, freqFin: 587.33, dur: 0.11, vol: 0.2, tipo: 'sine' });
            pulsoTono(ac, { freqIni: 880.0, freqFin: 880.0, dur: 0.22, vol: 0.22, tipo: 'sine', delay: 0.085 });
            break;
          case 'eslabon': {
            const escala = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
            const nota = escala[Math.min(escala.length - 1, Math.max(0, Number(extra) || 0))];
            pulsoTono(ac, { freqIni: nota, freqFin: nota * 1.015, dur: 0.22, vol: 0.2, tipo: 'triangle' });
            pulsoTono(ac, { freqIni: nota * 2.5, freqFin: nota * 2.4, dur: 0.09, vol: 0.08, tipo: 'sine' });
            break;
          }
          case 'caida':
            pulsoTono(ac, { freqIni: 210, freqFin: 52, dur: 0.55, vol: 0.26, tipo: 'triangle' });
            ruidoFiltrado(ac, { freqIni: 900, freqFin: 240, dur: 0.36, vol: 0.14, q: 1.5 });
            break;
          case 'logo':
            pulsoTono(ac, { freqIni: 130.81, freqFin: 130.81, dur: 1.25, vol: 0.22, tipo: 'triangle' });
            pulsoTono(ac, { freqIni: 196.0, freqFin: 196.0, dur: 1.2, vol: 0.17, tipo: 'sine', delay: 0.04 });
            pulsoTono(ac, { freqIni: 261.63, freqFin: 261.63, dur: 1.15, vol: 0.15, tipo: 'sine', delay: 0.08 });
            pulsoTono(ac, { freqIni: 392.0, freqFin: 392.0, dur: 1.1, vol: 0.14, tipo: 'sine', delay: 0.12 });
            pulsoTono(ac, { freqIni: 523.25, freqFin: 523.25, dur: 0.9, vol: 0.1, tipo: 'triangle', delay: 0.16 });
            break;
          default:
            break;
        }
      } catch {
        /* Efecto opcional; ignorar fallos puntuales de audio. */
      }
    },
  };
}
