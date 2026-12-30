// Sonidos sintetizados con Web Audio (originales, sin archivos de audio)

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function nota(
  c: AudioContext,
  freq: number,
  inicio: number,
  dur: number,
  tipo: OscillatorType = "triangle",
  vol = 0.08,
  destino: AudioNode = c.destination
) {
  const t = c.currentTime + inicio;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = tipo;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(destino);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** Reverb simple (ruido con caída). */
function reverb(c: AudioContext, segundos = 1.6) {
  const largo = Math.floor(c.sampleRate * segundos);
  const buffer = c.createBuffer(2, largo, c.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = buffer.getChannelData(canal);
    for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / largo, 2.5);
  }
  const conv = c.createConvolver();
  conv.buffer = buffer;
  return conv;
}

// Curva de distorsión compartida
let curva: Float32Array<ArrayBuffer> | null = null;
function curvaDistorsion() {
  if (curva) return curva;
  curva = new Float32Array(new ArrayBuffer(2048 * 4));
  for (let i = 0; i < 2048; i++) {
    const x = (i / 2047) * 2 - 1;
    curva[i] = Math.tanh(x * 9);
  }
  return curva;
}

/** Crea una "banda": guitarra distorsionada + batería, conectadas a una mezcla con reverb. */
function banda(c: AudioContext, volumen = 0.8) {
  const t0 = c.currentTime + 0.03;
  const master = c.createGain();
  master.gain.value = volumen;
  const humedo = c.createGain();
  humedo.gain.value = 0.25;
  humedo.connect(reverb(c)).connect(master);
  master.connect(c.destination);

  const guitarra = (
    freqs: number[],
    inicio: number,
    dur: number,
    opts: {
      mute?: boolean;
      vol?: number;
      vibrato?: boolean;
      deslizarDesde?: number;
      caida?: number; // cents que baja la nota al final (efecto "derrumbe")
      oscuro?: boolean;
    } = {}
  ) => {
    const t = t0 + inicio;
    const dist = c.createWaveShaper();
    dist.curve = curvaDistorsion();
    dist.oversample = "4x";
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 90;
    const amp = c.createBiquadFilter();
    amp.type = "lowpass";
    amp.frequency.value = opts.mute ? 900 : opts.oscuro ? 2200 : 3800;
    const medios = c.createBiquadFilter();
    medios.type = "peaking";
    medios.frequency.value = 1200;
    medios.gain.value = 4;
    const g = c.createGain();
    const vol = opts.vol ?? 0.16;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    if (!opts.mute) g.gain.setValueAtTime(vol, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const entrada = c.createGain();
    entrada.gain.value = 0.35;
    entrada.connect(dist).connect(hp).connect(medios).connect(amp).connect(g);
    g.connect(master);
    g.connect(humedo);

    let mod: GainNode | null = null;
    if (opts.vibrato) {
      const lfo = c.createOscillator();
      lfo.frequency.value = 5.5;
      mod = c.createGain();
      mod.gain.setValueAtTime(0, t);
      mod.gain.linearRampToValueAtTime(18, t + 0.5);
      lfo.connect(mod);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    freqs.forEach((f, i) =>
      [-6, 6].forEach((cents) => {
        const o = c.createOscillator();
        o.type = "sawtooth";
        if (opts.deslizarDesde && i === 0) {
          o.frequency.setValueAtTime(opts.deslizarDesde, t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
        } else {
          o.frequency.value = f;
        }
        o.detune.setValueAtTime(cents, t);
        if (opts.caida) {
          o.detune.setValueAtTime(cents, t + dur * 0.35);
          o.detune.linearRampToValueAtTime(cents - opts.caida, t + dur);
        }
        if (mod) mod.connect(o.detune);
        o.connect(entrada);
        o.start(t);
        o.stop(t + dur + 0.1);
      })
    );
  };

  const bombo = (inicio: number, vol = 0.5) => {
    const t = t0 + inicio;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.35);
  };

  const ruido = (inicio: number, dur: number, tipo: BiquadFilterType, freq: number, vol: number) => {
    const t = t0 + inicio;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    g.connect(master);
    g.connect(humedo);
    src.start(t);
  };

  const redoblante = (inicio: number) => {
    ruido(inicio, 0.18, "bandpass", 1800, 0.35);
    nota(c, 190, 0.03 + inicio + 0.02, 0.1, "triangle", 0.08, master);
  };
  const platillo = (inicio: number, dur = 2.2) => ruido(inicio, dur, "highpass", 6000, 0.12);

  return { guitarra, bombo, redoblante, platillo };
}

// Acordes de quinta (power chords)
const E5 = [82.41, 123.47, 164.81];
const F5 = [87.31, 130.81, 174.61];
const G5 = [98, 146.83, 196];
const A5 = [110, 164.81, 220];
const B5 = [123.47, 185, 246.94];
const D5 = [73.42, 110, 146.83];
const Eb5 = [77.78, 116.54, 155.56];

/* ===================== Interfaz (toques cortos) ===================== */

/** Toque suave al cambiar de pantalla o abrir algo (tipo "pop"). */
export function sonidoClick() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(1500, t);
  o.frequency.exponentialRampToValueAtTime(700, t + 0.05);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.1);
}

/** Misión creada: barrido corto + dos notas que confirman. */
export function sonidoCrear() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // Barrido "whoosh"
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.25), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 2;
  bp.frequency.setValueAtTime(500, t);
  bp.frequency.exponentialRampToValueAtTime(4000, t + 0.22);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  // Confirmación
  nota(c, 1046.5, 0.14, 0.12, "triangle", 0.08);
  nota(c, 1568, 0.22, 0.22, "triangle", 0.08);
}

/** Pitido corto al recibir una misión. */
export function sonidoNuevaMision() {
  const c = audio();
  if (!c) return;
  [660, 880, 1320].forEach((f, i) => nota(c, f, i * 0.12, 0.11, "square", 0.06));
}

/** Aviso suave (la otra persona cumplió tu misión). */
export function sonidoAviso() {
  const c = audio();
  if (!c) return;
  nota(c, 784, 0, 0.15, "triangle", 0.08);
  nota(c, 1175, 0.12, 0.3, "triangle", 0.08);
}

/* ===================== Guitarras (con emoción) ===================== */

/** Aceptar: dos golpes de guitarra que suben. */
export function sonidoAceptar() {
  const c = audio();
  if (!c) return;
  const b = banda(c, 0.7);
  b.guitarra(E5, 0, 0.12, { mute: true });
  b.guitarra(E5, 0.12, 0.12, { mute: true });
  b.guitarra(A5, 0.26, 0.25);
  b.guitarra(B5, 0.52, 0.7, { vibrato: true });
  b.bombo(0);
  b.bombo(0.26);
  b.redoblante(0.52);
}

/** Rechazar: dos golpes que bajan, más apagados. */
export function sonidoRechazar() {
  const c = audio();
  if (!c) return;
  const b = banda(c, 0.7);
  b.guitarra(A5, 0, 0.22, { oscuro: true });
  b.guitarra(F5, 0.26, 0.6, { oscuro: true, caida: 60 });
  b.bombo(0);
  b.bombo(0.26);
}

/** Misión fallida: acordes que descienden y el último se "derrumba". */
export function sonidoFallida() {
  const c = audio();
  if (!c) return;
  const b = banda(c, 0.8);
  b.guitarra(E5, 0, 0.3, { oscuro: true });
  b.guitarra(Eb5, 0.32, 0.3, { oscuro: true });
  b.guitarra(D5, 0.64, 1.3, { oscuro: true, caida: 250 });
  b.bombo(0);
  b.bombo(0.32);
  b.bombo(0.64, 0.6);
  b.platillo(0.64, 1.2);
}

/**
 * Misión superada: riff de guitarra eléctrica (chugs con palm mute → dos acordes
 * de golpe → acorde final sonando + nota solista), con bombo, redoblante y platillo.
 */
export function sonidoMisionSuperada() {
  const c = audio();
  if (!c) return;
  const b = banda(c, 0.8);
  const corchea = 0.16;
  [0, 1, 2, 3].forEach((i) => b.guitarra(E5, i * corchea, 0.13, { mute: true }));
  b.guitarra(G5, 4 * corchea, 0.3);
  b.guitarra(A5, 6 * corchea, 0.3);
  b.guitarra(D5, 8 * corchea, 0.12, { mute: true });
  b.guitarra(E5, 9 * corchea, 2.6, { vibrato: true, vol: 0.18 });
  b.guitarra([659.25], 10 * corchea, 2.2, { vibrato: true, vol: 0.09, deslizarDesde: 587.33 });
  [0, 2, 4, 6].forEach((i) => b.bombo(i * corchea));
  b.redoblante(4 * corchea);
  b.redoblante(6 * corchea);
  b.redoblante(8 * corchea);
  b.bombo(9 * corchea);
  b.platillo(9 * corchea);
}

/** Activa el audio dentro de un click (para poder sonar después, ej: tras el login). */
export function prepararAudio() {
  audio();
}

/** Intro al entrar: subida de sintetizador + golpe de guitarra con platillo. */
export function sonidoIntro() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // Subida ("riser")
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(300, t);
  lp.frequency.exponentialRampToValueAtTime(5000, t + 0.55);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.07, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
  lp.connect(g).connect(c.destination);
  [-8, 8].forEach((cents) => {
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(440, t + 0.55);
    o.detune.value = cents;
    o.connect(lp);
    o.start(t);
    o.stop(t + 0.65);
  });
  // Golpe
  const b = banda(c, 0.8);
  b.guitarra(E5, 0.55, 1.5, { vibrato: true, vol: 0.17 });
  b.guitarra([329.63], 0.55, 1.4, { vol: 0.07 });
  b.bombo(0.55, 0.6);
  b.platillo(0.55, 1.6);
}

/** Caja registradora: "cha-ching" corto al guardar un gasto. */
export function sonidoCaja() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // Golpe metálico (ruido filtrado)
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.08), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 3000;
  const g = c.createGain();
  g.gain.value = 0.25;
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  // Campanita doble
  nota(c, 1975.5, 0.06, 0.35, "triangle", 0.09);
  nota(c, 2637, 0.14, 0.6, "triangle", 0.08);
  nota(c, 3951, 0.14, 0.4, "sine", 0.03);
}
