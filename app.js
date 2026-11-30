'use strict';

/* ================= Tiện ích ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const pick = a => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(k, d) {
    try { const v = localStorage.getItem('pettalk.' + k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('pettalk.' + k, JSON.stringify(v)); } catch { /* bỏ qua */ }
  }
};

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ================= Dữ liệu ================= */
const PERSONALITIES = { chanh: '👑 Chảnh chọe', tangdong: '⚡ Tăng động', nhutnhat: '🙈 Nhút nhát', haman: '🍗 Ham ăn' };

const MOODS = {
  hungry: { label: 'Đói', emoji: '🍖' },
  play: { label: 'Đòi chơi', emoji: '🎾' },
  alert: { label: 'Cảnh giác', emoji: '👀' },
  scared: { label: 'Sợ hãi', emoji: '😨' },
  happy: { label: 'Vui mừng', emoji: '😄' },
  annoyed: { label: 'Khó chịu', emoji: '😾' },
  relaxed: { label: 'Thư giãn', emoji: '😌' },
  curious: { label: 'Tò mò', emoji: '🧐' }
};
const SOUND_MOODS = {
  dog: ['hungry', 'play', 'alert', 'scared', 'happy', 'annoyed'],
  cat: ['hungry', 'play', 'relaxed', 'scared', 'annoyed', 'curious']
};

const PHRASES = {
  hungry: {
    chanh: ['{O} ơi, mấy giờ rồi mà bát còn trống? Ta đợi đấy.', 'Hừm, bữa nay định bỏ đói bản cung à?'],
    tangdong: ['Cơm! Cơm! Cơm! {O} ơi nhanh lên nàooo!', 'Đói quá chạy không nổi nữa rồi, cho ăn đi!'],
    nhutnhat: ['{O} ơi… hình như tới giờ ăn rồi ạ…', 'Bé hơi đói… nếu {O} rảnh thì…'],
    haman: ['Bụng réo rồi! Thêm pate nữa nha {O}!', 'Ăn rồi nhưng ăn thêm bữa nữa được không?']
  },
  play: {
    chanh: ['Chán quá. {O} lại đây mua vui cho ta đi.', 'Ta cho phép {O} chơi với ta 5 phút.'],
    tangdong: ['Chơi đi chơi đi! Ném bóng đi {O}!', 'Năng lượng đầy pin rồi, ra ngoài chạy thôi!'],
    nhutnhat: ['{O} chơi với bé một chút được không…', 'Bé muốn chơi… nhưng nhẹ nhẹ thôi nha.'],
    haman: ['Chơi xong có thưởng snack không {O}?', 'Chơi trò tìm đồ ăn đi!']
  },
  alert: {
    chanh: ['Có kẻ lạ ngoài kia. Ta đang canh, {O} đừng ồn.', 'Tiếng gì đó? Ta không thích.'],
    tangdong: ['Ai đó?! Ai đó?! Để bé ra xem!', 'Có động! Có động! {O} ơi nghe không?'],
    nhutnhat: ['Có tiếng gì lạ… {O} ở gần bé nha…', 'Bé thấy lo lo… ngoài kia có ai vậy?'],
    haman: ['Có phải người giao đồ ăn tới không?!', 'Nghe như tiếng mở túi snack… ở đâu vậy?']
  },
  scared: {
    chanh: ['Ta… ta không sợ đâu. Chỉ là muốn {O} ôm thôi.', 'Tiếng đó to quá, {O} xử lý đi.'],
    tangdong: ['Á á! Cái gì vậy?! {O} cứu!', 'Bé không thích tiếng đó chút nào!'],
    nhutnhat: ['Bé sợ lắm… cho bé trốn sau {O} nha…', 'Ôm bé một chút đi {O}…'],
    haman: ['Sợ quá… cho miếng snack để bình tĩnh đi…', 'Bé run quá, ăn gì đó mới hết sợ.']
  },
  happy: {
    chanh: ['Hôm nay {O} cũng được đấy. Ta hài lòng.', 'Được rồi, ta vui. Đừng kể với ai.'],
    tangdong: ['Vui quá vui quá! {O} là nhất!', 'Yeee! {O} về rồi! Quay ba vòng mừng nè!'],
    nhutnhat: ['Bé vui lắm khi có {O} ở đây…', 'Hì… hôm nay thật dễ chịu.'],
    haman: ['Vui như vừa được ăn pate vậy!', 'Hạnh phúc là có {O} và có đồ ăn!']
  },
  annoyed: {
    chanh: ['Đừng làm phiền ta lúc này.', 'Ta đã nói là không thích rồi mà, {O}.'],
    tangdong: ['Thôi đi mà! Bé không chịu đâu!', 'Bực quá! Đừng đụng vào bé nữa!'],
    nhutnhat: ['Bé không thích vậy đâu… {O} dừng lại nha…', 'Cho bé ở một mình chút…'],
    haman: ['Đói nên bực đó, hiểu chưa {O}?', 'Ai đụng vào bát của bé vậy?!']
  },
  relaxed: {
    chanh: ['Gãi cằm tiếp đi, ta chưa cho dừng.', 'Chỗ này được. {O} cứ ở yên đó.'],
    tangdong: ['Phù… chạy xong rồi, giờ nằm nghỉ chút.', 'Thích quá, gãi bụng nữa đi {O}!'],
    nhutnhat: ['Ở cạnh {O} bé thấy an toàn lắm…', 'Bé buồn ngủ rồi… đừng đi đâu nha…'],
    haman: ['No căng bụng, giờ ngủ một giấc thôi.', 'Ăn no rồi, đời thật đẹp.']
  },
  curious: {
    chanh: ['Cái gì kia? Đưa đây ta kiểm tra.', '{O} đang làm gì đó? Báo cáo đi.'],
    tangdong: ['Ơ cái gì vậy? Cho bé xem với!', 'Mới lạ quá! Ngửi thử được không?'],
    nhutnhat: ['Cái đó… có nguy hiểm không {O}?', 'Bé muốn lại gần… nhưng hơi ngại…'],
    haman: ['Cái đó ăn được không {O}?', 'Mùi gì thơm vậy? Cho bé thử với!']
  }
};

const TIPS = {
  hungry: 'Kiểm tra giờ ăn và bát nước của bé.',
  play: 'Dành 10–15 phút chơi ném bóng hoặc cần câu lông với bé.',
  alert: 'Bé đang cảnh giác, đừng tiếp cận đột ngột; để bé quan sát rồi trấn an bằng giọng nhẹ.',
  scared: 'Cho bé chỗ trốn yên tĩnh, giảm tiếng ồn, không ép bé ra ngoài.',
  happy: 'Khen và thưởng để củng cố cảm xúc tích cực.',
  annoyed: 'Cho bé khoảng trống, dừng việc đang làm bé khó chịu.',
  relaxed: 'Bé đang thoải mái, hãy vuốt nhẹ vùng dưới cằm hoặc má.',
  curious: 'Để bé khám phá trong môi trường an toàn.'
};
const DISCLAIMER = 'Kết quả mang tính tham khảo và giải trí, không thay thế bác sĩ thú y.';

/* ================= Hồ sơ bé ================= */
let pets = store.get('pets', null);
if (!Array.isArray(pets) || !pets.length) {
  pets = [{ id: uid(), name: 'Mít', species: 'dog', age: 'adult', size: 'medium', breed: '', personality: 'tangdong' }];
}
let currentId = store.get('current', pets[0].id);
if (!pets.some(p => p.id === currentId)) currentId = pets[0].id;

const pet = () => pets.find(p => p.id === currentId) || pets[0];
const petEmoji = p => (p.species === 'cat' ? '🐱' : '🐶');
const ownerWord = p => (p.species === 'cat' ? 'Sen' : 'Ba mẹ');

function savePets() {
  store.set('pets', pets);
  store.set('current', currentId);
  renderPetChip();
}
function renderPetChip() {
  const p = pet();
  $('#petChip').textContent = `${petEmoji(p)} ${p.name}`;
}

function phraseFor(mood, p = pet()) {
  const set = PHRASES[mood] || PHRASES.happy;
  return pick(set[p.personality] || set.tangdong).replace(/\{O\}/g, ownerWord(p));
}

/* ================= Điều hướng ================= */
function showTab(name) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
  $$('.bottom button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  if (name === 'diary') renderDiary();
  if (name === 'photo') renderSigns();
  if (name === 'profile') renderProfile();
  window.scrollTo({ top: 0 });
}
$$('.bottom button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
$('#petChip').addEventListener('click', () => showTab('profile'));

$$('.seg button').forEach(b => b.addEventListener('click', () => {
  $$('.seg button').forEach(x => x.classList.toggle('on', x === b));
  $('#dir-pet').hidden = b.dataset.dir !== 'pet';
  $('#dir-human').hidden = b.dataset.dir !== 'human';
}));

/* ================= Âm thanh (Web Audio) ================= */
let ctx, masterGain, noiseBuf;
let volume = store.get('volume', 0.5);

function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    masterGain.connect(comp).connect(ctx.destination);
    masterGain.gain.value = volume;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function noise() {
  const c = ac();
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  return s;
}
function env(g, t, peak, attack, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

const SFX = {
  bark(t, f, dur = 0.18, amp = 0.9) {
    const c = ac();
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 1.4, t);
    o.frequency.exponentialRampToValueAtTime(f, t + dur * 0.3);
    o.frequency.exponentialRampToValueAtTime(f * 0.7, t + dur);
    const n = noise();
    const ng = c.createGain(); ng.gain.value = 0.4;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2.6; bp.Q.value = 1.1;
    const g = c.createGain(); env(g, t, amp, 0.012, dur);
    o.connect(bp); n.connect(ng).connect(bp); bp.connect(g).connect(masterGain);
    o.start(t); n.start(t); o.stop(t + dur + 0.05); n.stop(t + dur + 0.05);
  },
  meow(t, f, dur = 0.7, amp = 0.7, rising = false) {
    const c = ac();
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.8, t);
    o.frequency.linearRampToValueAtTime(f * 1.3, t + dur * 0.4);
    o.frequency.linearRampToValueAtTime(rising ? f * 1.5 : f * 0.85, t + dur);
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4;
    f1.frequency.setValueAtTime(700, t);
    f1.frequency.linearRampToValueAtTime(1700, t + dur * 0.45);
    f1.frequency.linearRampToValueAtTime(rising ? 1900 : 800, t + dur);
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6; f2.frequency.value = 2900;
    const g2 = c.createGain(); g2.gain.value = 0.35;
    const g = c.createGain(); env(g, t, amp, 0.06, dur);
    o.connect(f1).connect(g);
    o.connect(f2).connect(g2).connect(g);
    g.connect(masterGain);
    o.start(t); o.stop(t + dur + 0.05);
  },
  growl(t, f = 90, dur = 0.8) {
    const c = ac();
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const lfo = c.createOscillator(); lfo.frequency.value = 28;
    const lg = c.createGain(); lg.gain.value = 0.5;
    const am = c.createGain(); am.gain.value = 0.5;
    lfo.connect(lg).connect(am.gain);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = c.createGain(); env(g, t, 0.9, 0.1, dur);
    o.connect(am).connect(lp).connect(g).connect(masterGain);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  },
  whine(t, f, dur = 0.6) {
    const c = ac();
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * 1.5, t + dur);
    const vib = c.createOscillator(); vib.frequency.value = 7;
    const vg = c.createGain(); vg.gain.value = f * 0.03;
    vib.connect(vg).connect(o.frequency);
    const g = c.createGain(); env(g, t, 0.5, 0.08, dur);
    o.connect(g).connect(masterGain);
    o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  },
  hiss(t, dur = 0.9) {
    const c = ac();
    const n = noise();
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    const g = c.createGain(); env(g, t, 0.6, 0.05, dur);
    n.connect(hp).connect(g).connect(masterGain);
    n.start(t); n.stop(t + dur + 0.05);
  },
  purr(t, dur = 1.6) {
    const c = ac();
    const n = noise();
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const am = c.createGain(); am.gain.value = 0.5;
    const lfo = c.createOscillator(); lfo.frequency.value = 26;
    const lg = c.createGain(); lg.gain.value = 0.5;
    lfo.connect(lg).connect(am.gain);
    const g = c.createGain(); env(g, t, 1.6, 0.2, dur);
    n.connect(lp).connect(am).connect(g).connect(masterGain);
    n.start(t); lfo.start(t); n.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  },
  chirp(t, f, dur = 0.12) {
    const c = ac();
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.6, t + dur);
    const g = c.createGain(); env(g, t, 0.4, 0.01, dur);
    o.connect(g).connect(masterGain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  click(t) {
    const c = ac();
    [0, 0.07].forEach((d, i) => {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = i ? 2200 : 3000;
      const g = c.createGain(); env(g, t + d, 0.6, 0.002, 0.025);
      o.connect(g).connect(masterGain);
      o.start(t + d); o.stop(t + d + 0.04);
    });
  },
  squeak(t) {
    const c = ac();
    [0, 0.3].forEach(d => {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(1300, t + d);
      o.frequency.exponentialRampToValueAtTime(2600, t + d + 0.1);
      o.frequency.exponentialRampToValueAtTime(1500, t + d + 0.22);
      const g = c.createGain(); env(g, t + d, 0.5, 0.01, 0.22);
      o.connect(g).connect(masterGain);
      o.start(t + d); o.stop(t + d + 0.25);
    });
  },
  canOpen(t) {
    const c = ac();
    const n1 = noise();
    const g1 = c.createGain(); env(g1, t, 0.9, 0.001, 0.03);
    n1.connect(g1).connect(masterGain); n1.start(t); n1.stop(t + 0.05);
    const n2 = noise();
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.8;
    const g2 = c.createGain(); env(g2, t + 0.06, 0.7, 0.01, 0.5);
    n2.connect(bp).connect(g2).connect(masterGain); n2.start(t + 0.06); n2.stop(t + 0.6);
  },
  tone(t, f, dur) {
    const c = ac();
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = c.createGain(); env(g, t, 0.5, 0.03, dur);
    o.connect(g).connect(masterGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
};

function voiceBase(p) {
  if (p.species === 'cat') return p.age === 'young' ? 900 : 560;
  const base = { small: 650, medium: 450, large: 290 }[p.size] || 450;
  return p.age === 'young' ? base * 1.3 : base;
}

/* ================= Chiều 1: Người → tiếng bé ================= */
const INTENTS = {
  warning: { label: 'Cảnh báo', emoji: '⚠️', kw: ['không được', 'đừng', 'thôi', 'hư', 'cấm', 'không', 'dung', 'cam'] },
  food: { label: 'Gọi ăn', emoji: '🍚', kw: ['ăn', 'cơm', 'pate', 'hạt', 'đói', 'snack', 'bánh', 'an com'] },
  play: { label: 'Rủ chơi', emoji: '🎾', kw: ['chơi', 'đi dạo', 'bóng', 'chạy', 'dạo', 'choi'] },
  command: { label: 'Ra lệnh', emoji: '☝️', kw: ['ngồi', 'nằm', 'đứng', 'bắt tay', 'chờ', 'đợi', 'im', 'ngoi', 'nam xuong'] },
  praise: { label: 'Khen', emoji: '🌟', kw: ['ngoan', 'giỏi', 'tốt lắm', 'tuyệt', 'xuất sắc', 'gioi'] },
  affection: { label: 'Âu yếm', emoji: '💕', kw: ['yêu', 'thương', 'cưng', 'nhớ', 'ôm', 'hôn', 'yeu', 'thuong'] },
  call: { label: 'Gọi bé', emoji: '📣', kw: ['lại đây', 'về đây', 'đâu rồi', 'ơi', 'đến đây', 'lai day', 've day'] }
};
const QUICK = ['Lại đây nào!', 'Ăn cơm thôi!', 'Ngoan lắm!', 'Đi chơi không?', 'Ngồi xuống!', 'Không được cắn!', 'Yêu bé nhất!'];

function detectIntent(text) {
  const s = ' ' + text.toLowerCase().normalize('NFC').replace(/[!?.,;:]/g, ' ') + ' ';
  const name = pet().name.toLowerCase();
  let best = null, bestScore = 0;
  for (const [key, it] of Object.entries(INTENTS)) {
    let score = 0;
    it.kw.forEach(k => { if (s.includes(' ' + k + ' ') || (k.includes(' ') && s.includes(k))) score += k.length > 3 ? 2 : 1; });
    if (score > bestScore) { bestScore = score; best = key; }
  }
  if (!best && name && s.includes(name)) best = 'call';
  return best || 'call';
}

function playIntent(intent, p = pet()) {
  const c = ac();
  const t = c.currentTime + 0.05;
  const f = voiceBase(p);
  if (p.species === 'dog') {
    switch (intent) {
      case 'call': SFX.bark(t, f); SFX.bark(t + 0.45, f * 1.05); return 'Hai tiếng sủa vừa phải, ngắt quãng – kiểu "gâu… gâu?" gọi bạn';
      case 'praise': SFX.whine(t, f * 1.4, 0.45); SFX.bark(t + 0.55, f * 1.2, 0.12, 0.6); return 'Tiếng ư ử cao dần rồi một tiếng sủa nhỏ – vui vẻ, thân thiện';
      case 'command': SFX.bark(t, f * 0.85, 0.22, 1); return 'Một tiếng sủa trầm, dứt khoát';
      case 'affection': SFX.whine(t, f * 1.2, 0.9); return 'Tiếng rên ư ử nhẹ nhàng, âu yếm';
      case 'warning': SFX.growl(t, f * 0.22, 0.7); SFX.bark(t + 0.75, f * 0.75, 0.22, 1); return 'Tiếng gừ trầm kèm một tiếng sủa cảnh báo';
      case 'food': [0, 0.22, 0.44].forEach(d => SFX.bark(t + d, f * 1.15, 0.13)); return 'Ba tiếng sủa nhanh, hào hứng';
      case 'play': [0, 0.16, 0.32, 0.48].forEach((d, i) => SFX.bark(t + d, f * (1.3 + i * 0.05), 0.11, 0.8)); return 'Chuỗi sủa cao, nhanh – mời gọi chơi đùa';
    }
  } else {
    switch (intent) {
      case 'call': SFX.meow(t, f, 0.6, 0.7, true); return 'Tiếng "meo?" lên giọng ở cuối như đang hỏi';
      case 'praise': [0, 0.09, 0.18].forEach(d => SFX.chirp(t + d, f * 1.6, 0.08)); SFX.purr(t + 0.35, 1.2); return 'Tiếng "rừ" líu lo rồi rừ rừ hài lòng';
      case 'command': SFX.meow(t, f * 0.9, 0.35, 0.8); return 'Một tiếng "meo" ngắn, dứt khoát';
      case 'affection': SFX.purr(t, 1.6); SFX.meow(t + 1.4, f * 1.1, 0.45, 0.4); return 'Rừ rừ êm ái và một tiếng meo nhỏ nhẹ';
      case 'warning': SFX.hiss(t, 0.9); return 'Tiếng "khè" cảnh báo';
      case 'food': SFX.meow(t, f, 0.9, 0.8); SFX.meow(t + 1.0, f * 1.05, 0.7, 0.7); return 'Hai tiếng "meooo" kéo dài – kiểu đòi ăn';
      case 'play': [0, 0.18, 0.36].forEach(d => SFX.chirp(t + d, f * 1.8, 0.1)); return 'Ba tiếng líu ríu (chirp) phấn khích';
    }
  }
  return '';
}

function renderQuick() {
  $('#quickPhrases').innerHTML = QUICK.map(q => `<button type="button" class="chip">${esc(q)}</button>`).join('');
  $$('#quickPhrases .chip').forEach(b => b.addEventListener('click', () => { $('#humanText').value = b.textContent; translateHuman(); }));
}

function translateHuman() {
  const text = $('#humanText').value.trim();
  if (!text) { toast('Hãy nhập hoặc nói một câu trước nhé'); return; }
  const p = pet();
  const intent = detectIntent(text);
  const it = INTENTS[intent];
  const desc = playIntent(intent, p);
  const stats = store.get('reactions', {});
  const key = p.id + ':' + intent;
  const s = stats[key];
  const eff = s && s.total ? `<p class="feats">Âm thanh "${it.label}" hiệu quả ${Math.round((s.hit / s.total) * 100)}% với ${esc(p.name)} (${s.total} lần chấm)</p>` : '';
  const box = $('#humanResult');
  box.hidden = false;
  box.innerHTML = `
    <h3>${it.emoji} Sắc thái: ${it.label}</h3>
    <div class="bubble">“${esc(text)}” → ${p.species === 'cat' ? '🐱 Meo!' : '🐶 Gâu!'}</div>
    <p>${esc(desc)}</p>
    ${eff}
    <div class="row"><button type="button" class="secondary" id="replay">🔁 Phát lại</button></div>
    <div class="feedback"><span>${esc(p.name)} phản ứng thế nào?</span>
      <button type="button" class="chip" data-r="1">👀 Quay đầu</button>
      <button type="button" class="chip" data-r="1">🐕 Vẫy đuôi / lại gần</button>
      <button type="button" class="chip" data-r="0">😐 Không để ý</button>
    </div>
    <p class="disclaimer">Giữ âm lượng vừa phải, không phát liên tục để tránh làm bé hoảng sợ.</p>`;
  $('#replay').addEventListener('click', () => playIntent(intent, p));
  $$('.feedback .chip', box).forEach(b => b.addEventListener('click', () => {
    const all = store.get('reactions', {});
    const r = all[key] || { hit: 0, total: 0 };
    r.total++; r.hit += Number(b.dataset.r);
    all[key] = r;
    store.set('reactions', all);
    addDiary({ kind: 'talk', mood: null, text: `Bạn: “${text}” (${it.label}) – ${b.textContent.trim()}` });
    toast('Đã ghi nhận phản ứng của bé 👍');
    $('.feedback', box).innerHTML = `<span>Cảm ơn! Đã lưu vào nhật ký.</span>`;
  }));
}
$('#speakBtn').addEventListener('click', translateHuman);
$('#humanText').addEventListener('keydown', e => { if (e.key === 'Enter') translateHuman(); });

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let sttActive = null;
$('#sttBtn').addEventListener('click', () => {
  if (!SpeechRec) { toast('Trình duyệt này chưa hỗ trợ nhận giọng nói – hãy gõ câu bạn muốn nói'); return; }
  if (sttActive) { sttActive.stop(); return; }
  const rec = new SpeechRec();
  rec.lang = 'vi-VN';
  rec.interimResults = true;
  rec.onresult = e => { $('#humanText').value = [...e.results].map(r => r[0].transcript).join(' '); };
  rec.onerror = e => toast(e.error === 'not-allowed' ? 'Bạn cần cho phép dùng micro' : 'Không nghe rõ, thử lại nhé');
  rec.onend = () => {
    sttActive = null;
    $('#sttBtn').classList.remove('rec');
    if ($('#humanText').value.trim()) translateHuman();
  };
  sttActive = rec;
  $('#sttBtn').classList.add('rec');
  rec.start();
});

/* ================= Chiều 2: Tiếng bé → Tiếng Việt ================= */
function mono(buf) {
  const out = new Float32Array(buf.length);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) out[i] += d[i] / buf.numberOfChannels;
  }
  // hạ mẫu xuống ~16–24 kHz để tính cao độ nhanh hơn
  const step = buf.sampleRate > 32000 ? 2 : 1;
  if (step === 1) return { data: out, sr: buf.sampleRate };
  const ds = new Float32Array(Math.floor(out.length / step));
  for (let i = 0; i < ds.length; i++) ds[i] = (out[i * 2] + out[i * 2 + 1]) / 2;
  return { data: ds, sr: buf.sampleRate / step };
}

function pitchOf(d, start, n, sr) {
  const minLag = Math.floor(sr / 1500), maxLag = Math.min(Math.floor(sr / 60), n - 1);
  let e0 = 0;
  for (let j = 0; j < n; j++) e0 += d[start + j] * d[start + j];
  if (e0 < 1e-6) return 0;
  const r = new Float32Array(maxLag + 2);
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let j = 0; j < n - lag; j++) s += d[start + j] * d[start + j + lag];
    r[lag] = s / e0;
    if (r[lag] > best) best = r[lag];
  }
  if (best < 0.45) return 0;
  // lấy đỉnh đầu tiên gần bằng đỉnh lớn nhất để tránh nhầm quãng tám thấp
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (r[lag] >= best * 0.9 && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) return sr / lag;
  }
  return 0;
}

function analyzeBuffer(buf) {
  const { data, sr } = mono(buf);
  const frame = 1024, hop = 512;
  const frames = [];
  for (let i = 0; i + frame <= data.length; i += hop) {
    let sum = 0, zc = 0;
    for (let j = 0; j < frame; j++) {
      const v = data[i + j];
      sum += v * v;
      if (j && (v >= 0) !== (data[i + j - 1] >= 0)) zc++;
    }
    frames.push({ rms: Math.sqrt(sum / frame), zcr: zc / frame, i });
  }
  if (frames.length < 4) return null;
  const sorted = frames.map(f => f.rms).sort((a, b) => a - b);
  const peak = sorted[sorted.length - 1];
  if (peak < 0.008) return null;
  const floor = sorted[Math.floor(sorted.length * 0.2)];
  const thr = Math.max(Math.min(floor * 2.5, peak * 0.5), peak * 0.22, 0.006);
  const active = frames.map(f => f.rms > thr);
  const bursts = [];
  let cur = 0;
  active.forEach(a => { if (a) cur++; else if (cur) { bursts.push(cur); cur = 0; } });
  if (cur) bursts.push(cur);
  const realBursts = bursts.filter(b => b >= 2);
  const pitches = [];
  const zcrs = [];
  frames.forEach((f, k) => {
    if (!active[k]) return;
    zcrs.push(f.zcr);
    const p = pitchOf(data, f.i, frame, sr);
    if (p) pitches.push(p);
  });
  const frameSec = hop / sr;
  const activeCount = active.filter(Boolean).length;
  const ps = pitches.slice().sort((a, b) => a - b);
  const pitch = ps.length ? ps[Math.floor(ps.length / 2)] : 0;
  const pMean = avg(pitches);
  const pStd = pitches.length ? Math.sqrt(avg(pitches.map(x => (x - pMean) ** 2))) : 0;
  return {
    duration: data.length / sr,
    bursts: Math.max(1, realBursts.length),
    meanBurst: avg(realBursts.length ? realBursts : bursts) * frameSec,
    longest: (bursts.length ? Math.max(...bursts) : 0) * frameSec,
    pitch,
    pitchVar: pMean ? pStd / pMean : 0,
    pitched: activeCount ? pitches.length / activeCount : 0,
    loud: peak,
    zcr: avg(zcrs)
  };
}

function scoreSound(f, species) {
  const hiP = f.pitch ? clamp((f.pitch - 350) / 500) : 0;
  const loP = f.pitch ? clamp((350 - f.pitch) / 250) : 0.3;
  const midP = f.pitch ? clamp(1 - Math.abs(f.pitch - 550) / 400) : 0;
  const many = clamp((f.bursts - 1) / 5);
  const long = clamp((f.meanBurst - 0.25) / 1);
  const loud = clamp(f.loud / 0.35);
  const noisy = clamp((f.zcr - 0.12) / 0.2) * (1 - f.pitched);
  const varP = clamp(f.pitchVar / 0.3);
  if (species === 'dog') {
    return {
      hungry: 0.4 + many * 0.8 + (1 - long) * 0.3 + midP * 0.5,
      play: hiP + many + varP * 0.6,
      alert: loP * 0.8 + loud + many * 0.6 + (1 - long) * 0.3,
      scared: hiP + long + (1 - loud) * 0.6,
      happy: hiP * 0.6 + varP * 0.8 + loud * 0.4 + many * 0.3,
      annoyed: loP * 1.2 + long + noisy * 0.5
    };
  }
  const purr = clamp(1 - f.zcr / 0.05) * clamp(f.longest / 1.2) * (f.pitch && f.pitch > 200 ? 0.2 : 1);
  return {
    hungry: 0.3 + long * 0.8 + many * 0.6 + midP * 0.6,
    play: hiP * 0.6 + varP * 0.6 + (1 - long) * 0.6,
    relaxed: purr * 2.2 + (1 - loud) * 0.4,
    scared: hiP * 0.8 + loud * 0.8 + noisy * 0.6,
    annoyed: noisy * 1.4 + loP * 0.5 + long * 0.4,
    curious: (1 - long) * 0.6 + (1 - many) * 0.5 + hiP * 0.4
  };
}

function toPercents(scores, temp = 2.2) {
  const entries = Object.entries(scores);
  const ex = entries.map(([k, v]) => [k, Math.exp(v * temp)]);
  const sum = ex.reduce((a, [, v]) => a + v, 0);
  return ex.map(([k, v]) => [k, (v / sum) * 100]).sort((a, b) => b[1] - a[1]);
}

function barsHTML(list) {
  return `<div class="bars">${list.slice(0, 3).map(([k, v]) => `
    <div class="bar"><span>${MOODS[k].emoji} ${MOODS[k].label}</span>
      <div class="track"><div class="fill" style="width:${Math.max(3, v).toFixed(0)}%"></div></div>
      <b>${Math.round(v)}%</b></div>`).join('')}</div>`;
}

function getBias(p) { return store.get('bias', {})[p.id] || {}; }
function nudgeBias(p, mood, delta) {
  const all = store.get('bias', {});
  const b = all[p.id] || {};
  b[mood] = clamp((b[mood] || 0) + delta, -1, 1.5);
  all[p.id] = b;
  store.set('bias', all);
}

function showSoundResult(f) {
  const box = $('#petResult');
  box.hidden = false;
  const p = pet();
  if (!f) {
    box.innerHTML = `<h3>🤔 Chưa nghe rõ tiếng ${esc(p.name)}</h3><p class="muted">Hãy đưa điện thoại lại gần hơn và thu lại khi bé đang kêu nhé.</p>`;
    return;
  }
  const scores = scoreSound(f, p.species);
  const bias = getBias(p);
  Object.keys(scores).forEach(k => { scores[k] += bias[k] || 0; });
  const list = toPercents(scores);
  const [mood, pct] = list[0];
  const phrase = phraseFor(mood, p);
  const care = ['scared', 'annoyed'].includes(mood) ? '<p class="warn small">Nếu bé rên rỉ hoặc căng thẳng kéo dài, hãy đưa bé đi khám thú y.</p>' : '';
  box.innerHTML = `
    <h3>${MOODS[mood].emoji} ${esc(p.name)} có vẻ: ${MOODS[mood].label} ${Math.round(pct)}%</h3>
    <div class="bubble">“${esc(phrase)}”</div>
    ${barsHTML(list)}
    <p class="feats">Cao độ ~${f.pitch ? Math.round(f.pitch) + ' Hz' : 'thấp/không rõ'} · ${f.bursts} tiếng · dài nhất ${f.longest.toFixed(1).replace('.', ',')} giây</p>
    <p class="tip">💡 ${TIPS[mood]}</p>
    ${care}
    <div class="feedback" id="soundFb"><span>Đoán đúng không?</span>
      <button type="button" class="chip ok" data-a="ok">👍 Đúng</button>
      <button type="button" class="chip no" data-a="no">👎 Sai</button>
    </div>
    <p class="disclaimer">${DISCLAIMER}</p>`;
  const entry = addDiary({ kind: 'sound', mood, pct: Math.round(pct), text: phrase });
  const fb = $('#soundFb');
  fb.querySelector('[data-a="ok"]').addEventListener('click', () => {
    nudgeBias(p, mood, 0.1);
    fb.innerHTML = '<span>Cảm ơn! AI sẽ quen giọng bé hơn 🐾</span>';
  });
  fb.querySelector('[data-a="no"]').addEventListener('click', () => {
    fb.innerHTML = `<span>Thật ra bé đang:</span>` + SOUND_MOODS[p.species].filter(k => k !== mood)
      .map(k => `<button type="button" class="chip" data-m="${k}">${MOODS[k].emoji} ${MOODS[k].label}</button>`).join('');
    $$('[data-m]', fb).forEach(b => b.addEventListener('click', () => {
      nudgeBias(p, b.dataset.m, 0.3);
      nudgeBias(p, mood, -0.1);
      updateDiary(entry.id, { mood: b.dataset.m, pct: null, text: `${phraseFor(b.dataset.m, p)} (đã sửa)` });
      fb.innerHTML = '<span>Đã sửa! Lần sau AI sẽ đoán sát hơn với bé.</span>';
    }));
  });
}

function decode(arrayBuf) {
  const c = ac();
  return new Promise((res, rej) => {
    const p = c.decodeAudioData(arrayBuf, res, rej);
    if (p && p.then) p.then(res, rej);
  });
}

async function analyzeArrayBuffer(ab) {
  $('#recHint').textContent = 'Đang phân tích…';
  try {
    const buf = await decode(ab);
    await new Promise(r => setTimeout(r, 30));
    showSoundResult(analyzeBuffer(buf));
  } catch (e) {
    toast('Không đọc được file âm thanh này');
  }
  $('#recHint').textContent = 'Nhấn để thu tiếng bé kêu (4 giây)';
}

let recording = null;
$('#recBtn').addEventListener('click', async () => {
  if (recording) { recording.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Trình duyệt chưa hỗ trợ thu âm – hãy chọn file ghi âm'); return; }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch {
    toast('Bạn cần cho phép dùng micro để thu tiếng bé');
    return;
  }
  const c = ac();
  const src = c.createMediaStreamSource(stream);
  const an = c.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const tmp = new Float32Array(an.fftSize);
  const mr = new MediaRecorder(stream);
  const chunks = [];
  let raf, timer;
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  mr.onstop = async () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    stream.getTracks().forEach(t => t.stop());
    src.disconnect();
    recording = null;
    $('#recBtn').classList.remove('rec');
    $('#meterBar').style.width = '0';
    const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
    analyzeArrayBuffer(await blob.arrayBuffer());
  };
  const tick = () => {
    an.getFloatTimeDomainData(tmp);
    let s = 0;
    for (const v of tmp) s += v * v;
    $('#meterBar').style.width = clamp(Math.sqrt(s / tmp.length) * 400, 0, 100) + '%';
    raf = requestAnimationFrame(tick);
  };
  recording = mr;
  mr.start();
  tick();
  $('#recBtn').classList.add('rec');
  $('#recHint').textContent = 'Đang nghe bé… (nhấn lần nữa để dừng)';
  timer = setTimeout(() => mr.state === 'recording' && mr.stop(), 4000);
});

$('#audioFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (file) analyzeArrayBuffer(await file.arrayBuffer());
  e.target.value = '';
});

/* ================= Ảnh: đọc tâm trạng ================= */
const SIGNS_COMMON = [
  { key: 'eyes', label: '👁️ Mắt', opts: [
    ['Lờ đờ, chớp chậm', { relaxed: 2 }],
    ['Mở to, đồng tử giãn', { scared: 1.5, alert: 1, play: 0.5 }],
    ['Nhìn chằm chằm', { alert: 1.5, annoyed: 0.5 }],
    ['Lảng đi, né tránh', { scared: 1, annoyed: 0.5 }],
    ['Sáng, long lanh', { happy: 1, curious: 1 }]
  ] },
  { key: 'ears', label: '👂 Tai', opts: [
    ['Vểnh về phía trước', { curious: 1.5, alert: 1 }],
    ['Thả lỏng tự nhiên', { relaxed: 1.5, happy: 0.5 }],
    ['Ép sát ra sau', { scared: 1.5, annoyed: 1.5 }],
    ['Xoay qua lại', { alert: 1, curious: 0.5 }]
  ] },
  { key: 'mouth', label: '👄 Miệng', opts: [
    ['Hé thả lỏng, thè lưỡi', { happy: 2, relaxed: 0.5 }],
    ['Ngậm chặt', { alert: 1, scared: 0.5 }],
    ['Nhe răng', { annoyed: 2, scared: 0.5 }],
    ['Liếm mép', { hungry: 1.5, scared: 0.5 }],
    ['Ngáp', { relaxed: 1, scared: 0.3 }]
  ] }
];
const SIGNS_TAIL = {
  dog: { key: 'tail', label: '🐕 Đuôi', opts: [
    ['Vẫy rộng, thả lỏng', { happy: 2, play: 1 }],
    ['Dựng cao', { curious: 1, alert: 1, happy: 0.5 }],
    ['Kẹp giữa chân', { scared: 2 }],
    ['Cứng, vẫy nhanh biên độ hẹp', { alert: 1.5, annoyed: 1 }],
    ['Hạ thấp, đứng yên', { relaxed: 1, scared: 0.5 }]
  ] },
  cat: { key: 'tail', label: '🐈 Đuôi', opts: [
    ['Dựng thẳng, cong móc câu', { happy: 2, curious: 1 }],
    ['Quất mạnh qua lại', { annoyed: 2 }],
    ['Xù to như chổi', { scared: 2, alert: 1 }],
    ['Quấn quanh người', { relaxed: 1.5 }],
    ['Hạ thấp, kẹp lại', { scared: 1.5 }]
  ] }
};
const SIGNS_BODY = [
  { key: 'body', label: '🧍 Dáng người', opts: [
    ['Nằm ngửa khoe bụng', { relaxed: 2, happy: 1 }],
    ['Chổng mông mời chơi', { play: 2.5 }],
    ['Lưng cong, co người', { scared: 1.5, annoyed: 1 }],
    ['Căng cứng, đứng im', { alert: 2 }],
    ['Ngồi chờ trước bát', { hungry: 2.5 }]
  ] },
  { key: 'fur', label: '🧶 Lông', opts: [
    ['Mượt, nằm êm', { relaxed: 1 }],
    ['Dựng dọc sống lưng', { alert: 1.5, scared: 1, annoyed: 0.5 }]
  ] }
];
const signGroups = () => [...SIGNS_COMMON, SIGNS_TAIL[pet().species], ...SIGNS_BODY];

let photoImg = null;
let selectedSigns = {};

function renderSigns() {
  const wrap = $('#signs');
  wrap.innerHTML = signGroups().map(g => `
    <div class="sign-group"><b>${g.label}</b><div class="chips">
      ${g.opts.map(([label], i) => `<button type="button" class="chip${selectedSigns[g.key] === i ? ' on' : ''}" data-g="${g.key}" data-i="${i}">${esc(label)}</button>`).join('')}
    </div></div>`).join('');
  $$('.chip', wrap).forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.g, i = Number(b.dataset.i);
    selectedSigns[g] = selectedSigns[g] === i ? undefined : i;
    renderSigns();
  }));
}

function drawPhoto(bubbleText) {
  const cv = $('#photoCanvas');
  if (!photoImg) return;
  const maxW = 1080;
  const scale = Math.min(1, maxW / photoImg.naturalWidth);
  const w = Math.round(photoImg.naturalWidth * scale), h = Math.round(photoImg.naturalHeight * scale);
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.drawImage(photoImg, 0, 0, w, h);
  if (!bubbleText) return;
  const fs = Math.max(22, Math.round(w / 22));
  g.font = `700 ${fs}px "Be Vietnam Pro", system-ui, sans-serif`;
  const pad = fs * 0.7, maxText = w * 0.8 - pad * 2;
  const words = bubbleText.split(' ');
  const lines = [];
  let line = '';
  words.forEach(wd => {
    const test = line ? line + ' ' + wd : wd;
    if (g.measureText(test).width > maxText && line) { lines.push(line); line = wd; } else line = test;
  });
  if (line) lines.push(line);
  const lh = fs * 1.3;
  const bw = Math.min(w * 0.8, Math.max(...lines.map(l => g.measureText(l).width)) + pad * 2);
  const bh = lines.length * lh + pad * 1.4;
  const x = (w - bw) / 2, y = Math.max(12, h * 0.05);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.strokeStyle = '#ff7a45';
  g.lineWidth = Math.max(3, fs / 7);
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, bw, bh, fs * 0.8); else g.rect(x, y, bw, bh);
  g.moveTo(x + bw * 0.25, y + bh);
  g.lineTo(x + bw * 0.22, y + bh + fs * 0.9);
  g.lineTo(x + bw * 0.36, y + bh);
  g.fill();
  g.stroke();
  g.fillStyle = '#2b2118';
  g.textBaseline = 'top';
  lines.forEach((l, i) => g.fillText(l, x + pad, y + pad * 0.7 + i * lh));
  g.font = `600 ${Math.round(fs * 0.6)}px "Be Vietnam Pro", system-ui, sans-serif`;
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.textBaseline = 'bottom';
  g.fillText('🐾 PetTalk AI', 14, h - 12);
}

$('#photoInput').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    photoImg = img;
    selectedSigns = {};
    $('#photoWork').hidden = false;
    $('#photoResult').hidden = true;
    drawPhoto();
    renderSigns();
    $('#photoWork').scrollIntoView({ behavior: 'smooth' });
  };
  img.onerror = () => toast('Không mở được ảnh này');
  img.src = URL.createObjectURL(file);
});

$('#readMood').addEventListener('click', () => {
  const groups = signGroups();
  const chosen = groups.filter(g => selectedSigns[g.key] !== undefined);
  if (!chosen.length) { toast('Chọn ít nhất một dấu hiệu bạn thấy trên ảnh nhé'); return; }
  const scores = {};
  Object.keys(MOODS).forEach(k => { scores[k] = 0; });
  chosen.forEach(g => {
    const w = g.opts[selectedSigns[g.key]][1];
    Object.entries(w).forEach(([k, v]) => { scores[k] += v; });
  });
  const list = toPercents(scores, 1.4);
  const [mood, pct] = list[0];
  const p = pet();
  const phrase = phraseFor(mood, p);
  drawPhoto(phrase);
  const box = $('#photoResult');
  box.hidden = false;
  box.innerHTML = `
    <h3>${MOODS[mood].emoji} ${esc(p.name)} có vẻ: ${MOODS[mood].label} ${Math.round(pct)}%</h3>
    ${barsHTML(list)}
    <p class="tip">💡 ${TIPS[mood]}</p>
    ${['scared', 'annoyed'].includes(mood) ? '<p class="warn small">Nếu bé căng thẳng kéo dài, hãy đưa bé đi khám thú y.</p>' : ''}
    <div class="row"><button type="button" class="secondary" id="newPhrase">🔁 Câu thoại khác</button>
    <button type="button" class="secondary" id="sharePhoto">📤 Chia sẻ / Lưu ảnh</button></div>
    <p class="disclaimer">${DISCLAIMER}</p>`;
  const entry = addDiary({ kind: 'photo', mood, pct: Math.round(pct), text: phrase });
  $('#newPhrase').addEventListener('click', () => {
    const np = phraseFor(mood, p);
    drawPhoto(np);
    updateDiary(entry.id, { text: np });
  });
  $('#sharePhoto').addEventListener('click', sharePhoto);
  $('#photoCanvas').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

function sharePhoto() {
  $('#photoCanvas').toBlob(async blob => {
    if (!blob) return;
    const file = new File([blob], `pettalk-${pet().name}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'PetTalk AI', text: `${pet().name} nói gì nè 🐾` }); return; } catch { /* người dùng hủy */ }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
}

/* ================= Huấn luyện ================= */
const TRAIN = [
  ['👆', 'Clicker', t => SFX.click(t)],
  ['🧸', 'Đồ chơi chít chít', t => SFX.squeak(t)],
  ['🥫', 'Khui hộp pate', t => SFX.canOpen(t)],
  ['🐦', 'Chim hót', t => [0, 0.15, 0.3, 0.6, 0.72].forEach(d => SFX.chirp(t + d, 2600 + Math.random() * 900, 0.09))],
  ['🐱', 'Mèo con kêu', t => SFX.meow(t, 950, 0.55, 0.6)],
  ['🐶', 'Cún sủa', t => { SFX.bark(t, 500); SFX.bark(t + 0.35, 520); }]
];
function renderTrain() {
  $('#soundGrid').innerHTML = TRAIN.map(([e, l], i) => `<button type="button" class="sound" data-i="${i}"><span>${e}</span>${l}</button>`).join('');
  $$('#soundGrid .sound').forEach(b => b.addEventListener('click', () => {
    const c = ac();
    TRAIN[b.dataset.i][2](c.currentTime + 0.03);
  }));
  const vol = $('#volume');
  vol.value = volume;
  vol.addEventListener('input', () => {
    volume = Number(vol.value);
    store.set('volume', volume);
    if (masterGain) masterGain.gain.value = volume;
  });
  const wf = $('#whistleFreq');
  const upd = () => { $('#whistleOut').textContent = (wf.value / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' kHz'; };
  wf.addEventListener('input', upd);
  upd();
  let busy = false;
  $('#whistleBtn').addEventListener('click', () => {
    if (busy) return;
    busy = true;
    SFX.tone(ac().currentTime + 0.03, Number(wf.value), 1);
    setTimeout(() => { busy = false; }, 1500);
  });
}

/* ================= Nhật ký ================= */
function diary() { return store.get('diary', []); }
function addDiary(e) {
  const list = diary();
  const entry = { id: uid(), t: Date.now(), petId: pet().id, ...e };
  list.unshift(entry);
  store.set('diary', list.slice(0, 500));
  return entry;
}
function updateDiary(id, patch) {
  const list = diary();
  const e = list.find(x => x.id === id);
  if (e) { Object.assign(e, patch); store.set('diary', list); }
}

function renderDiary() {
  const p = pet();
  const mine = diary().filter(e => e.petId === p.id);
  const week = mine.filter(e => e.mood && Date.now() - e.t < 7 * 864e5);
  const counts = {};
  week.forEach(e => { counts[e.mood] = (counts[e.mood] || 0) + 1; });
  const max = Math.max(1, ...Object.values(counts));
  $('#moodStats').innerHTML = week.length
    ? Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `
      <div class="stat"><span>${MOODS[k].emoji} ${MOODS[k].label}</span>
        <div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div>
        <b>${v}</b></div>`).join('')
    : `<p class="empty">Chưa có dữ liệu tuần này. Hãy thử dịch tiếng kêu hoặc quét ảnh ${esc(p.name)}!</p>`;

  const stress = (counts.scared || 0) + (counts.annoyed || 0);
  $('#diaryAlert').innerHTML = week.length >= 5 && stress / week.length >= 0.4
    ? `<div class="card warn">⚠️ Tuần này ${esc(p.name)} có nhiều dấu hiệu sợ hãi/khó chịu hơn bình thường (${stress}/${week.length} lần). Hãy để ý môi trường quanh bé và đưa bé đi khám nếu kéo dài.</div>`
    : '';

  const icons = { sound: '🎙️', photo: '📷', talk: '🗣️' };
  $('#diaryList').innerHTML = mine.length
    ? mine.slice(0, 100).map(e => `
      <li><span class="ico">${icons[e.kind] || '🐾'}</span><div>
        <div>${e.mood ? `<b>${MOODS[e.mood].emoji} ${MOODS[e.mood].label}${e.pct ? ' ' + e.pct + '%' : ''}</b> – ` : ''}${esc(e.text || '')}</div>
        <div class="meta">${new Date(e.t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</div>
      </div></li>`).join('')
    : '<li class="empty" style="display:block">Nhật ký trống</li>';
}
$('#clearDiary').addEventListener('click', () => {
  if (!confirm(`Xóa toàn bộ nhật ký của ${pet().name}?`)) return;
  store.set('diary', diary().filter(e => e.petId !== pet().id));
  renderDiary();
});

/* ================= Trang hồ sơ ================= */
function renderProfile() {
  const p = pet();
  $('#welcome').hidden = !!store.get('onboarded', false);
  $('#petList').innerHTML = pets.map(x => `<button type="button" class="chip${x.id === p.id ? ' on' : ''}" data-id="${x.id}">${petEmoji(x)} ${esc(x.name)}</button>`).join('');
  $$('#petList .chip').forEach(b => b.addEventListener('click', () => {
    currentId = b.dataset.id;
    savePets();
    renderProfile();
  }));
  const f = $('#petForm');
  f.petname.value = p.name;
  f.species.value = p.species;
  f.age.value = p.age;
  f.size.value = p.size || 'medium';
  f.breed.value = p.breed || '';
  $('.dog-only', f).hidden = p.species !== 'dog';
  $('#personalityChips').innerHTML = Object.entries(PERSONALITIES)
    .map(([k, l]) => `<button type="button" class="chip${p.personality === k ? ' on' : ''}" data-k="${k}">${l}</button>`).join('');
  $$('#personalityChips .chip').forEach(b => b.addEventListener('click', () => {
    $$('#personalityChips .chip').forEach(x => x.classList.toggle('on', x === b));
  }));
  $('#deletePet').hidden = pets.length < 2;
}
$('#petForm').species.addEventListener('change', e => { $('.dog-only').hidden = e.target.value !== 'dog'; });
$('#petForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const p = pet();
  p.name = f.petname.value.trim() || 'Bé';
  p.species = f.species.value;
  p.age = f.age.value;
  p.size = f.size.value;
  p.breed = f.breed.value.trim();
  const on = $('#personalityChips .chip.on');
  if (on) p.personality = on.dataset.k;
  store.set('onboarded', true);
  savePets();
  renderProfile();
  toast(`Đã lưu hồ sơ ${p.name} 🐾`);
});
$('#addPet').addEventListener('click', () => {
  const p = { id: uid(), name: 'Bé mới', species: 'cat', age: 'adult', size: 'medium', breed: '', personality: 'chanh' };
  pets.push(p);
  currentId = p.id;
  savePets();
  renderProfile();
  $('#petForm').petname.focus();
  $('#petForm').petname.select();
});
$('#deletePet').addEventListener('click', () => {
  if (pets.length < 2 || !confirm(`Xóa hồ sơ ${pet().name}?`)) return;
  pets = pets.filter(x => x.id !== currentId);
  currentId = pets[0].id;
  savePets();
  renderProfile();
});

/* ================= Khởi động ================= */
renderPetChip();
renderQuick();
renderTrain();
if (!store.get('onboarded', false)) showTab('profile');
