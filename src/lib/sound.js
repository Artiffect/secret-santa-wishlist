// 효과음과 배경 음악. 음원 파일 없이 Web Audio로 그 자리에서 합성한다.
// 브라우저는 사용자가 페이지를 한 번 누르기 전에는 소리를 막으므로,
// 첫 클릭(pointerdown) 때 오디오를 깨우고 배경 음악을 시작한다.

const STORAGE_KEY = 'secret-santa-sound'; // 'on' | 'off'
const MASTER_GAIN = 0.9;
const MUSIC_GAIN = 0.06; // 배경 음악은 효과음보다 훨씬 작게
const FX_GAIN = 0.32;

let ctx = null;
let master = null;
let fxBus = null;
let musicBus = null;
let enabled = readEnabled();
const listeners = new Set();

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function isSoundOn() {
  return enabled;
}

export function subscribeSound(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setSoundOn(next) {
  enabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
  } catch {
    // 저장이 막혀도 이번 방문 동안은 그대로 동작
  }
  listeners.forEach((fn) => fn(next));
  if (next) {
    wake();
    startMusic();
  } else {
    stopMusic();
  }
}

// 잔향용 임펄스: 서서히 사라지는 잡음 (작은 방이 아니라 넓은 공간처럼 2~3초)
function makeImpulse(audio, seconds) {
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

// 오디오 그래프를 처음 만들거나, 잠든 컨텍스트를 깨운다. 사용자 클릭 안에서 불러야 한다.
function wake() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = MASTER_GAIN;
    // 여러 소리가 겹쳐도 찢어지지 않게 마지막에 살짝 눌러 준다
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(ctx.destination);
    fxBus = ctx.createGain();
    fxBus.gain.value = FX_GAIN;
    fxBus.connect(master);
    const reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx, 2.8);
    reverb.connect(master);
    const fxSend = ctx.createGain();
    fxSend.gain.value = 0.18;
    fxBus.connect(fxSend).connect(reverb);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);
    const musicSend = ctx.createGain();
    musicSend.gain.value = 0.6;
    musicBus.connect(musicSend).connect(reverb);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 소리가 켜져 있을 때만 컨텍스트를 돌려준다
function ready() {
  if (!enabled) return null;
  return wake();
}

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// 종·오르골 소리: 기본음에 맑은 배음(정수배가 아닌 2.76배 등)을 얹고 빠르게 울렸다 길게 사라진다
function bell(
  freq,
  when,
  { gain = 1, decay = 1.2, bus = fxBus, partials = [1, 2.76, 5.4], weights = [1, 0.32, 0.12] } = {},
) {
  partials.forEach((ratio, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    const peak = gain * weights[i];
    const d = decay / (1 + i * 0.9); // 높은 배음일수록 먼저 사라진다
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + d);
    osc.connect(g).connect(bus);
    osc.start(when);
    osc.stop(when + d + 0.05);
  });
}

function noiseBurst(when, { duration = 0.06, freq = 1800, q = 1.2, gain = 0.6, type = 'bandpass', bus = fxBus } = {}) {
  const length = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(bus);
  src.start(when);
}

// 썰매 방울 "찰랑": 작은 금속 방울 여러 개가 짧은 틈을 두고 연달아 부딪히는 소리.
// 방울 하나 = 높고 서로 안 맞는 음 몇 개가 아주 짧게 울림 + 부딪히는 "치" 잡음
function jingle(when, { strength = 1, hits = 6, spread = 0.16, bus = fxBus } = {}) {
  for (let h = 0; h < hits; h++) {
    const t = when + (h / hits) * spread + Math.random() * 0.012;
    const level = strength * (0.6 + Math.random() * 0.4) * (1 - h / (hits * 1.6));
    for (let k = 0; k < 4; k++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 2600 + Math.random() * 5200;
      const d = 0.06 + Math.random() * 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11 * level, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g).connect(bus);
      osc.start(t);
      osc.stop(t + d + 0.02);
    }
    noiseBurst(t, { duration: 0.035, freq: 6500, type: 'highpass', q: 0.7, gain: 0.09 * level, bus });
  }
}

// ───────── 효과음 ─────────

// 상자 뚜껑이 "뽁" 열리는 소리
export function playPop() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, t);
  osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(g).connect(fxBus);
  osc.start(t);
  osc.stop(t + 0.15);
  noiseBurst(t, { duration: 0.05, freq: 2400, gain: 0.35 });
}

// 썰매 방울을 한 번 흔드는 소리 (상자 열 때)
export function playJingle() {
  if (!ready()) return;
  jingle(ctx.currentTime, { strength: 1, hits: 9, spread: 0.32 });
}

// 상자 안에서 빛이 새어 나올 때의 반짝이는 종소리 (도-미-솔-도 위로)
export function playChime() {
  if (!ready()) return;
  const t = ctx.currentTime;
  [84, 88, 91, 96].forEach((n, i) => bell(midi(n), t + i * 0.07, { gain: 0.5 - i * 0.06, decay: 1.4 }));
}

// 전구: 유리 "띵". 전구 색마다 다른 음 (펜타토닉이라 아무렇게나 눌러도 어울린다)
const LIGHT_NOTES = [84, 86, 88, 91, 93, 96];
export function playLight(colorIndex = 0) {
  if (!ready()) return;
  const n = LIGHT_NOTES[colorIndex % LIGHT_NOTES.length];
  bell(midi(n), ctx.currentTime, { gain: 0.55, decay: 0.7, partials: [1, 2, 4.2], weights: [1, 0.25, 0.08] });
}

// 꼭대기 별: 위로 휘리릭 올라가는 반짝 소리
export function playStar() {
  if (!ready()) return;
  const t = ctx.currentTime;
  [79, 84, 86, 88, 91, 93, 96, 100].forEach((n, i) =>
    bell(midi(n), t + i * 0.045, { gain: 0.32 + i * 0.02, decay: 0.9 + i * 0.08 }),
  );
}

// 랜덤으로 열기: 빛이 상자를 지날 때마다 "틱"
export function playTick() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 1900;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  osc.connect(g).connect(fxBus);
  osc.start(t);
  osc.stop(t + 0.05);
}

// 리스트 복사: "딩동"
export function playCopy() {
  if (!ready()) return;
  const t = ctx.currentTime;
  bell(midi(88), t, { gain: 0.55, decay: 1 });
  bell(midi(84), t + 0.16, { gain: 0.55, decay: 1.3 });
}

// 마지막 쪽지: 오르골로 "We Wish You a Merry Christmas" 첫 소절 (전래 캐럴)
const NOTE_MELODY = [
  [74, 1],
  [79, 1],
  [79, 0.5],
  [81, 0.5],
  [79, 0.5],
  [78, 0.5],
  [76, 1],
  [76, 1],
  [79, 2],
];
export function playNoteMelody() {
  if (!ready()) return;
  duckMusic(4);
  const beat = 0.34;
  let t = ctx.currentTime + 0.05;
  for (const [n, len] of NOTE_MELODY) {
    bell(midi(n + 12), t, { gain: 0.45, decay: 1.6 });
    t += len * beat;
  }
}

// ───────── 배경 음악: 오르골 「고요한 밤」 (F. X. Gruber, 1818, 저작권 만료) ─────────
// 느린 3/4박자 선율을 오르골로, 아래에 따뜻한 화음을 길게 깔고 잔향으로 감싼다.

const BPM = 66;
const Q = 60 / BPM; // 4분음표 길이(초)
const BAR_BEATS = 3;
const [C4, D4, E4, F4, G4, A4, B4, C5, D5, E5, F5] = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77];

// [음높이(MIDI), 박자]. 오르골처럼 한 옥타브 위(+12)로 연주한다
const ROUND_LINE = [
  [A4, 2],
  [A4, 1],
  [C5, 1.5],
  [B4, 0.5],
  [A4, 1],
  [G4, 1.5],
  [A4, 0.5],
  [G4, 1],
  [E4, 3],
];
const MELODY = [
  [G4, 1.5],
  [A4, 0.5],
  [G4, 1],
  [E4, 3],
  [G4, 1.5],
  [A4, 0.5],
  [G4, 1],
  [E4, 3],
  [D5, 2],
  [D5, 1],
  [B4, 3],
  [C5, 2],
  [C5, 1],
  [G4, 3],
  ...ROUND_LINE,
  ...ROUND_LINE,
  [D5, 2],
  [D5, 1],
  [F5, 1.5],
  [D5, 0.5],
  [B4, 1],
  [C5, 3],
  [E5, 3],
  [C5, 1.5],
  [G4, 0.5],
  [E4, 1],
  [G4, 1.5],
  [F4, 0.5],
  [D4, 1],
  [C4, 6],
  [null, 6], // 두 마디 쉬고 다시 처음부터
];
// 마디마다의 화음 (24마디 + 쉬는 2마디)
const CHORDS = [...'CCCCGGCCFFCCFFCCGGCCCGCC', null, null];
const VOICING = { C: [48, 55, 64], G: [43, 50, 59], F: [41, 48, 57] };
const LOOP_BEATS = CHORDS.length * BAR_BEATS;

// 한 바퀴 안의 음과 화음을 박자 순서로 미리 늘어놓는다 (같은 화음이 이어지면 한 번에 길게)
const EVENTS = (() => {
  const events = [];
  let beat = 0;
  for (const [n, len] of MELODY) {
    if (n != null) events.push({ beat, n });
    beat += len;
  }
  for (let bar = 0; bar < CHORDS.length;) {
    const chord = CHORDS[bar];
    let run = 1;
    while (CHORDS[bar + run] === chord) run++;
    if (chord) events.push({ beat: bar * BAR_BEATS, chord: VOICING[chord], beats: run * BAR_BEATS });
    bar += run;
  }
  // 썰매 방울: 마디 첫 박마다 작게 "찰랑", 네 마디 소절이 시작될 때는 조금 길게 흔든다
  CHORDS.forEach((chord, bar) => {
    if (!chord) return;
    const phrase = bar % 4 === 0;
    events.push({
      beat: bar * BAR_BEATS,
      jingle: phrase ? { strength: 0.9, hits: 8, spread: 0.45 } : { strength: 0.45, hits: 3, spread: 0.1 },
    });
  });
  return events.sort((a, b) => a.beat - b.beat);
})();

// 화음 패드: 살짝 어긋나게 맞춘 두 음을 겹쳐 부드럽게 퍼지게 하고, 천천히 커졌다 천천히 사라진다
function pad(notes, when, duration, bus) {
  const g = ctx.createGain();
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 1000;
  lowpass.Q.value = 0.3;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(0.2, when + 1);
  g.gain.setValueAtTime(0.2, when + duration - 0.3);
  g.gain.linearRampToValueAtTime(0.0001, when + duration + 1.5);
  lowpass.connect(g).connect(bus);
  for (const n of notes) {
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = midi(n);
      osc.detune.value = detune;
      og.gain.value = 0.5 / notes.length;
      osc.connect(og).connect(lowpass);
      osc.start(when);
      osc.stop(when + duration + 1.6);
    }
  }
}

const LOOK_AHEAD = 0.8;
let musicTimer = null;
let session = null; // 이번에 재생 중인 음악의 볼륨 노드. 끌 때 이것만 줄여서 남은 꼬리음을 정리한다
let loopStart = 0;
let eventIndex = 0;
let duckUntil = 0;

function scheduleMusic() {
  const horizon = ctx.currentTime + LOOK_AHEAD;
  for (;;) {
    const ev = EVENTS[eventIndex];
    const at = loopStart + ev.beat * Q;
    if (at >= horizon) break;
    if (ev.chord) {
      pad(ev.chord, at, ev.beats * Q, session);
    } else if (ev.jingle) {
      jingle(at, { ...ev.jingle, bus: session });
    } else {
      bell(midi(ev.n + 12), at, {
        gain: 0.75,
        decay: 2.6,
        bus: session,
        partials: [1, 2, 4],
        weights: [1, 0.16, 0.05],
      });
    }
    eventIndex++;
    if (eventIndex === EVENTS.length) {
      eventIndex = 0;
      loopStart += LOOP_BEATS * Q;
    }
  }
  // 쪽지 멜로디가 나오는 동안은 배경 음악을 낮춘다
  const target = ctx.currentTime < duckUntil ? MUSIC_GAIN * 0.2 : MUSIC_GAIN;
  musicBus.gain.setTargetAtTime(target, ctx.currentTime, 0.3);
}

export function startMusic() {
  if (!ready() || musicTimer) return;
  session = ctx.createGain();
  session.connect(musicBus);
  loopStart = ctx.currentTime + 0.2;
  eventIndex = 0;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setValueAtTime(0, ctx.currentTime);
  musicBus.gain.setTargetAtTime(MUSIC_GAIN, ctx.currentTime, 1.2);
  scheduleMusic();
  musicTimer = setInterval(scheduleMusic, 200);
}

export function stopMusic() {
  if (!musicTimer) return;
  clearInterval(musicTimer);
  musicTimer = null;
  const ending = session;
  session = null;
  if (ctx && ending) {
    ending.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => ending.disconnect(), 1500);
  }
}

function duckMusic(seconds) {
  if (ctx) duckUntil = ctx.currentTime + seconds;
}

// 첫 클릭에서 오디오를 깨우고 음악을 시작한다. 탭을 떠나 있으면 잠깐 멈춘다.
export function installSoundUnlock() {
  const unlock = () => {
    if (enabled) startMusic();
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
  const onVisibility = () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (enabled) ctx.resume();
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
