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
  curious: { label: 'Tò mò', emoji: '🧐' },
  lonely: { label: 'Cô đơn, nhớ chủ', emoji: '🥺' },
  pain: { label: 'Đau, không khỏe', emoji: '🤕' },
  attention: { label: 'Đòi được chú ý', emoji: '🙋' },
  affection: { label: 'Âu yếm', emoji: '🥰' }
};
const SOUND_MOODS = {
  dog: ['hungry', 'play', 'alert', 'scared', 'happy', 'annoyed', 'lonely', 'pain', 'attention'],
  cat: ['hungry', 'play', 'relaxed', 'scared', 'annoyed', 'curious', 'lonely', 'pain', 'attention', 'affection']
};
const POSITIVE = ['happy', 'relaxed', 'play', 'affection', 'curious'];
const NEGATIVE = ['scared', 'annoyed', 'pain', 'lonely'];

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
  lonely: {
    chanh: ['{O} đi đâu lâu vậy? Ta… không nhớ đâu, chỉ hỏi thôi.', 'Nhà vắng quá. {O} về sớm đi, ta cho phép.'],
    tangdong: ['{O} ơiii! Về chơi với bé điii!', 'Không có {O} chán lắm, chạy vòng vòng mãi rồi!'],
    nhutnhat: ['{O} đâu rồi… bé ở một mình hơi sợ…', 'Bé nhớ {O} lắm… {O} về nhanh nha…'],
    haman: ['{O} đi vắng, bát cũng vắng… buồn ghê.', 'Nhớ {O}, nhớ cả túi snack {O} cầm nữa.']
  },
  pain: {
    chanh: ['Ta thấy không ổn. {O} xem giúp ta chỗ này đi.', 'Đừng chạm vào ta lúc này, ta đang đau.'],
    tangdong: ['Ui da! Bé đau, không chạy nổi nữa…', 'Có chỗ đau lắm {O} ơi, xem cho bé với!'],
    nhutnhat: ['Bé đau… {O} nhẹ tay thôi nha…', 'Bé không khỏe… cho bé nằm yên một chút…'],
    haman: ['Đau tới mức không muốn ăn luôn đó {O}…', 'Bụng khó chịu quá, hôm nay bé không ham ăn.']
  },
  attention: {
    chanh: ['{O} nhìn ta đây này. Đặt điện thoại xuống.', 'Ta ở đây cả buổi mà {O} không thèm để ý à?'],
    tangdong: ['Nhìn bé nè! Nhìn bé nè! {O} ơi!', 'Chơi với bé đi mà, đừng làm việc nữa!'],
    nhutnhat: ['{O} ơi… để ý bé một chút được không…', 'Bé ngồi đây đợi {O} nãy giờ nè…'],
    haman: ['{O} ơi, bé ngoan mà, thưởng bé đi!', 'Để ý bé đi, nhất là cái bát của bé.']
  },
  affection: {
    chanh: ['Thôi được, ta cho {O} vuốt thêm một chút.', 'Ta chỉ cọ vào {O} vì {O} ấm thôi đấy.'],
    tangdong: ['Thương {O} nhất trên đời luôn!', 'Ôm bé đi, ôm thật chặt vào!'],
    nhutnhat: ['Ở cạnh {O} bé thấy bình yên lắm…', 'Bé thương {O}… nằm đây với bé nha…'],
    haman: ['Thương {O} gần bằng thương pate luôn!', 'Yêu {O} vì {O} là người cho bé ăn!']
  },
  curious: {
    chanh: ['Cái gì kia? Đưa đây ta kiểm tra.', '{O} đang làm gì đó? Báo cáo đi.'],
    tangdong: ['Ơ cái gì vậy? Cho bé xem với!', 'Mới lạ quá! Ngửi thử được không?'],
    nhutnhat: ['Cái đó… có nguy hiểm không {O}?', 'Bé muốn lại gần… nhưng hơi ngại…'],
    haman: ['Cái đó ăn được không {O}?', 'Mùi gì thơm vậy? Cho bé thử với!']
  }
};

const SILENT_PHRASES = {
  chanh: 'Ta im lặng vì ta thích thế. {O} đừng làm phiền.',
  tangdong: 'Suỵt… bé đang rình con thạch sùng, {O} đừng ồn!',
  nhutnhat: 'Bé vẫn ở đây… chỉ là bé ngại kêu thôi…',
  haman: 'Đang mơ thấy pate nên không rảnh kêu đâu {O}…'
};

const TIPS = {
  hungry: 'Kiểm tra giờ ăn và bát nước của bé.',
  play: 'Dành 10–15 phút chơi ném bóng hoặc cần câu lông với bé.',
  alert: 'Bé đang cảnh giác, đừng tiếp cận đột ngột; để bé quan sát rồi trấn an bằng giọng nhẹ.',
  scared: 'Cho bé chỗ trốn yên tĩnh, giảm tiếng ồn, không ép bé ra ngoài.',
  happy: 'Khen và thưởng để củng cố cảm xúc tích cực.',
  annoyed: 'Cho bé khoảng trống, dừng việc đang làm bé khó chịu.',
  relaxed: 'Bé đang thoải mái, hãy vuốt nhẹ vùng dưới cằm hoặc má.',
  curious: 'Để bé khám phá trong môi trường an toàn.',
  lonely: 'Để lại đồ chơi gặm/nhồi thức ăn khi đi vắng, bật nhạc nhẹ và dành thời gian chơi với bé khi về.',
  pain: 'Kiểm tra nhẹ nhàng xem bé có vết thương, đi khập khiễng hay đau khi chạm không. Nếu bé kêu đau nhiều lần, hãy đưa bé đi khám thú y.',
  attention: 'Dành vài phút chơi hoặc vuốt ve bé, nhưng đừng thưởng ngay khi bé kêu đòi để bé không quen kêu mãi.',
  affection: 'Đáp lại bằng vuốt ve nhẹ nhàng – đây là lúc gắn kết tốt nhất.'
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
let volume = store.get('volume2', 1);
// khuếch đại thêm rồi chặn đỉnh để tiếng to, rõ mà không rè
const BOOST = 1.6;

function ac() {
  if (!ctx) {
    // iOS: vẫn phát tiếng khi gạt công tắc im lặng
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* bỏ qua */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.1;
    masterGain.connect(limiter).connect(ctx.destination);
    masterGain.gain.value = volume * BOOST;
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

/* Tiếng thật của chó mèo (thư mục sounds/, nguồn ở sounds/CREDITS.md) */
const CLIPS = ['dog-bark', 'dog-bark2', 'dog-barks', 'dog-growl', 'cat-meow', 'cat-meow2', 'cat-meow3', 'cat-meow-long', 'cat-purr', 'cat-hiss'];
const clipBufs = {};
let clipsLoading = null;
let activeClips = [];

function loadClips() {
  if (!clipsLoading) {
    clipsLoading = Promise.all(CLIPS.map(async n => {
      const r = await fetch(`sounds/${n}.mp3`);
      clipBufs[n] = await decode(await r.arrayBuffer());
    })).catch(e => { clipsLoading = null; throw e; });
  }
  return clipsLoading;
}
function stopClips() {
  activeClips.forEach(s => { try { s.stop(); } catch { /* đã dừng */ } });
  activeClips = [];
}
// phát một đoạn tại thời điểm t, trả về độ dài thực (giây)
function playClip(name, rate, t) {
  const b = clipBufs[name];
  if (!b) return 0;
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.playbackRate.value = rate;
  s.connect(masterGain);
  s.start(t);
  activeClips.push(s);
  return b.duration / rate;
}
// chó nhỏ/con non giọng cao hơn, chó lớn giọng trầm hơn
function voiceRate(p) {
  const r = p.species === 'cat' ? 1 : ({ small: 1.15, medium: 1, large: 0.88 }[p.size] || 1);
  return p.age === 'young' ? r * 1.12 : r;
}
// mỗi bước: [tên đoạn, khoảng nghỉ sau đó (giây), hệ số cao độ]
const INTENT_SOUNDS = {
  dog: {
    call: { seq: [['dog-bark', 0.35], ['dog-bark', 0]], desc: 'Hai tiếng sủa "gâu… gâu!" gọi bé lại' },
    praise: { seq: [['dog-bark', 0.15, 1.15], ['dog-bark', 0, 1.2]], desc: 'Hai tiếng sủa nhỏ, cao giọng – vui vẻ, thân thiện' },
    command: { seq: [['dog-bark2', 0]], desc: 'Một tiếng sủa to, dứt khoát' },
    affection: { seq: [['dog-bark', 0, 1.2]], desc: 'Một tiếng sủa nhẹ, cao giọng – thân thiện' },
    warning: { seq: [['dog-growl', 0.1], ['dog-bark2', 0, 0.92]], desc: 'Tiếng gừ trầm rồi một tiếng sủa cảnh báo' },
    food: { seq: [['dog-barks', 0]], desc: 'Chuỗi sủa hào hứng' },
    play: { seq: [['dog-barks', 0, 1.12]], desc: 'Chuỗi sủa cao, nhanh – rủ bé chơi' }
  },
  cat: {
    call: { seq: [['cat-meow', 0]], desc: 'Tiếng "meo" gọi bé' },
    praise: { seq: [['cat-purr', 0]], desc: 'Tiếng rừ rừ hài lòng' },
    command: { seq: [['cat-meow2', 0]], desc: 'Một tiếng "meo" ngắn, rõ' },
    affection: { seq: [['cat-purr', 0.1], ['cat-meow3', 0, 1.08]], desc: 'Rừ rừ êm ái rồi một tiếng meo nhỏ' },
    warning: { seq: [['cat-hiss', 0]], desc: 'Tiếng "khè" cảnh báo' },
    food: { seq: [['cat-meow-long', 0.3], ['cat-meow3', 0]], desc: 'Hai tiếng "meooo" kéo dài – kiểu đòi ăn' },
    play: { seq: [['cat-meow', 0.15, 1.15], ['cat-meow2', 0, 1.15]], desc: 'Hai tiếng meo cao, nhanh – rủ bé chơi' }
  }
};

function playSeq(seq, rate = 1) {
  ac(); // mở khóa âm thanh ngay trong lúc chạm (iOS)
  loadClips().then(() => {
    stopClips();
    let t = ctx.currentTime + 0.05;
    seq.forEach(([n, gap = 0, rr = 1]) => { t += playClip(n, rate * rr, t) + gap; });
  }).catch(() => toast('Không tải được âm thanh, kiểm tra mạng rồi thử lại'));
}

function playIntent(intent, p = pet()) {
  const s = INTENT_SOUNDS[p.species][intent] || INTENT_SOUNDS[p.species].call;
  playSeq(s.seq, voiceRate(p));
  return s.desc;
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
    <p class="tip">📢 Bật loa điện thoại to, hướng loa về phía bé và đứng gần bé (1–2 m).</p>
    <p class="disclaimer">Chó mèo không hiểu từng chữ, bé nhận ra qua ngữ điệu và âm thanh quen thuộc. Đừng phát liên tục để bé không hoảng sợ.</p>`;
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
  if (frames.length < 4) return { silent: true, loud: 0 };
  const sorted = frames.map(f => f.rms).sort((a, b) => a - b);
  const peak = sorted[sorted.length - 1];
  const floor = sorted[Math.floor(sorted.length * 0.2)];
  // im lặng: không có tiếng nào nổi hẳn lên trên tiếng ồn nền (tiếng nhỏ vẫn được phân tích)
  if (peak < 0.0012 || peak < floor * 3) return { silent: true, loud: peak };
  const thr = Math.max(Math.min(floor * 2.5, peak * 0.5), peak * 0.22, 0.0012);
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
    crest: activeCount ? peak / (avg(frames.filter((f, k) => active[k]).map(f => f.rms)) || peak) : 1,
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
  const sharp = clamp((f.crest - 1.6) / 2);
  if (species === 'dog') {
    return {
      hungry: 0.4 + many * 0.8 + (1 - long) * 0.3 + midP * 0.5,
      play: hiP + many + varP * 0.6,
      alert: loP * 0.8 + loud + many * 0.6 + (1 - long) * 0.3,
      scared: hiP + long + (1 - loud) * 0.6,
      happy: hiP * 0.6 + varP * 0.8 + loud * 0.4 + many * 0.3,
      annoyed: loP * 1.2 + long + noisy * 0.5,
      lonely: long * 1.2 + midP * 0.4 + hiP * 0.4 + (1 - many) * 0.4,
      pain: hiP * 0.8 + sharp * 1.2 + loud * 0.4 - many * 0.3,
      attention: many * 0.9 + midP * 0.5 + (1 - long) * 0.3 + 0.2
    };
  }
  const purr = clamp(1 - f.zcr / 0.05) * clamp(f.longest / 1.2) * (f.pitch && f.pitch > 200 ? 0.2 : 1);
  return {
    hungry: 0.3 + long * 0.8 + many * 0.6 + midP * 0.6,
    play: hiP * 0.6 + varP * 0.6 + (1 - long) * 0.6,
    relaxed: purr * 2.2 + (1 - loud) * 0.4,
    scared: hiP * 0.8 + loud * 0.8 + noisy * 0.6,
    annoyed: noisy * 1.4 + loP * 0.5 + long * 0.4,
    curious: (1 - long) * 0.6 + (1 - many) * 0.5 + hiP * 0.4,
    lonely: long * 1.2 + loP * 0.4 + loud * 0.4,
    pain: hiP * 0.6 + loud * 0.8 + noisy * 0.4 + sharp * 0.8,
    attention: many * 0.9 + midP * 0.5 + (1 - long) * 0.3,
    affection: purr * 1.2 + (1 - loud) * 0.4 + hiP * (1 - long) * 0.5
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

function intensityOf(f) {
  const v = clamp(f.loud / 0.35) * 0.6 + clamp((f.bursts - 1) / 5) * 0.4;
  return v < 0.35 ? ['Nhẹ', 1] : v < 0.7 ? ['Vừa', 2] : ['Mạnh', 3];
}
function reasonsOf(f, species) {
  const r = [];
  if (f.pitch > 600) r.push(`Giọng cao (~${Math.round(f.pitch)} Hz): hay gặp khi bé phấn khích, đòi hỏi, sợ hoặc đau.`);
  else if (f.pitch && f.pitch < 300) r.push(`Giọng trầm (~${Math.round(f.pitch)} Hz): hay gặp khi bé cảnh giác, gừ hoặc khó chịu.`);
  else if (f.pitch) r.push(`Giọng trung bình (~${Math.round(f.pitch)} Hz): kiểu gọi, đòi hỏi bình thường.`);
  else r.push(species === 'cat' ? 'Tiếng trầm, rung đều, gần như không có cao độ: giống tiếng rừ rừ.' : 'Tiếng ồn, không rõ cao độ: có thể là tiếng gừ hoặc thở mạnh.');
  if (f.bursts >= 4) r.push(`Kêu ${f.bursts} tiếng liên tiếp: bé đang đòi hỏi, phấn khích hoặc báo động.`);
  else if (f.bursts === 1) r.push('Chỉ một tiếng: bé đang gọi, hỏi hoặc phản ứng nhanh.');
  else r.push(`Kêu ${f.bursts} tiếng: mức độ đòi hỏi vừa phải.`);
  if (f.longest >= 1) r.push(`Tiếng dài nhất ${f.longest.toFixed(1).replace('.', ',')} giây: kiểu rên, hú hoặc meo kéo dài khi bé muốn gì đó hoặc buồn.`);
  if (f.crest > 3) r.push('Tiếng bật ra đột ngột: có thể do giật mình hoặc đau.');
  r.push(f.loud > 0.3 ? 'Tiếng to: cảm xúc mạnh.' : f.loud < 0.05 ? 'Tiếng nhỏ: cảm xúc nhẹ, hoặc bé ở xa điện thoại.' : 'Âm lượng vừa.');
  return r;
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
  if (f.silent) {
    const phrase = (SILENT_PHRASES[p.personality] || SILENT_PHRASES.tangdong).replace(/\{O\}/g, ownerWord(p));
    box.innerHTML = `
      <h3>🤫 ${esc(p.name)} đang im lặng</h3>
      <div class="bubble">“${esc(phrase)}”</div>
      <p>App không nghe thấy tiếng kêu nào nổi lên trên tiếng ồn xung quanh. Khi im lặng, bé thường đang <b>thư giãn, ngủ hoặc chăm chú quan sát</b>.</p>
      <p class="tip">💡 Muốn biết rõ hơn: chụp ảnh bé ở tab Ảnh, hoặc bật <b>Nghe tự động</b> để app tự dịch ngay khi bé kêu, kể cả tiếng rất nhỏ. Để điện thoại cách bé khoảng 1 mét.</p>
      <div class="row wrap">
        <button type="button" class="secondary" id="silentPhoto">📷 Đọc tâm trạng qua ảnh</button>
        <button type="button" class="secondary" id="silentAuto">👂 Bật nghe tự động</button>
      </div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    $('#silentPhoto').addEventListener('click', () => showTab('photo'));
    $('#silentAuto').addEventListener('click', () => { if (!autoState) $('#autoBtn').click(); });
    addDiary({ kind: 'sound', mood: 'relaxed', pct: null, text: `${phrase} (im lặng)` });
    return;
  }
  const scores = scoreSound(f, p.species);
  const bias = getBias(p);
  Object.keys(scores).forEach(k => { scores[k] += bias[k] || 0; });
  const list = toPercents(scores);
  const [mood, pct] = list[0];
  const phrase = phraseFor(mood, p);
  const care = ['scared', 'annoyed', 'pain'].includes(mood) ? '<p class="warn small">Nếu bé rên rỉ hoặc căng thẳng kéo dài, hãy đưa bé đi khám thú y.</p>' : '';
  box.innerHTML = `
    <h3>${MOODS[mood].emoji} ${esc(p.name)} có vẻ: ${MOODS[mood].label} ${Math.round(pct)}%</h3>
    <div class="bubble">“${esc(phrase)}”</div>
    ${barsHTML(list)}
    <p class="feats">Cao độ ~${f.pitch ? Math.round(f.pitch) + ' Hz' : 'thấp/không rõ'} · ${f.bursts} tiếng · dài nhất ${f.longest.toFixed(1).replace('.', ',')} giây</p>
    <p class="level">Mức độ cảm xúc: <b>${intensityOf(f)[0]}</b> <span class="dots">${'●'.repeat(intensityOf(f)[1])}${'○'.repeat(3 - intensityOf(f)[1])}</span></p>
    <details class="why"><summary>🔎 Vì sao app đoán vậy?</summary>${'<ul class="tips">' + reasonsOf(f, p.species).map(x => `<li>${x}</li>`).join('') + '</ul>'}</details>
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

const REC_SECONDS = 6;
const REC_HINT = `Nhấn để nghe bé kêu (${REC_SECONDS} giây)`;
const setHint = t => { $('#recHint').textContent = t; };

async function analyzeArrayBuffer(ab) {
  setHint('Đang phân tích…');
  try {
    const buf = await decode(ab);
    await new Promise(r => setTimeout(r, 30));
    showSoundResult(analyzeBuffer(buf));
  } catch (e) {
    toast('Không đọc được file âm thanh này');
  }
  setHint(REC_HINT);
}

const SITE_URL = 'https://may992193-a11y.github.io/pettalk-ai/';

function deviceInfo() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|TikTok|musical_ly|Messenger/i.test(ua);
  const browser = /SamsungBrowser/i.test(ua) ? 'samsung' : /CriOS/i.test(ua) ? 'chrome-ios' : /EdgiOS|EdgA/i.test(ua) ? 'edge'
    : /Firefox|FxiOS/i.test(ua) ? 'firefox' : ios ? 'safari' : 'chrome';
  return { ios, android, inApp, browser };
}

// Hình minh họa màn hình cài đặt để người dùng nhận ra đúng chỗ cần bấm
function settingsMock(rows) {
  return `<div class="mock">${rows.map(([label, value, hl]) => `
    <div class="mock-row${hl ? ' hl' : ''}"><span>${label}</span><b>${value}</b></div>`).join('')}</div>`;
}

function micGuide(d) {
  if (d.inApp) return {
    steps: [`Bấm <b>⋯</b> hoặc <b>⋮</b> ở góc trên màn hình.`, `Chọn <b>Mở bằng trình duyệt</b> (${d.ios ? 'Safari' : 'Chrome'}).`, 'Bấm lại nút micro và chọn <b>Cho phép</b>.'],
    mock: settingsMock([['🔗 Sao chép liên kết', ''], [`🌐 Mở bằng ${d.ios ? 'Safari' : 'Chrome'}`, '›', true]])
  };
  if (d.browser === 'safari') return {
    steps: ['Bấm <b>aA</b> ở bên trái thanh địa chỉ.', 'Chọn <b>Cài đặt trang web</b>.', 'Mục <b>Micrô</b> → chọn <b>Cho phép</b>.'],
    alt: 'Hoặc: <b>Cài đặt</b> iPhone → <b>Ứng dụng</b> → <b>Safari</b> → <b>Micrô</b> → <b>Cho phép</b>.',
    mock: settingsMock([['🔒 may992193-a11y.github.io', ''], ['📷 Camera', 'Hỏi'], ['🎙️ Micrô', 'Cho phép ✓', true]])
  };
  if (d.ios) return {
    steps: ['Mở <b>Cài đặt</b> của iPhone.', `Kéo xuống <b>Ứng dụng</b> → chọn <b>${d.browser === 'chrome-ios' ? 'Chrome' : d.browser === 'edge' ? 'Edge' : 'Firefox'}</b>.`, 'Bật công tắc <b>Micrô</b>.'],
    mock: settingsMock([['🎙️ Micrô', '● Bật', true], ['📷 Camera', '○ Tắt']])
  };
  if (d.browser === 'samsung') return {
    steps: ['Bấm biểu tượng <b>🔒</b> bên trái địa chỉ trang.', 'Chọn <b>Quyền</b>.', '<b>Micrô</b> → <b>Cho phép</b>.'],
    alt: 'Nếu không thấy: <b>Cài đặt</b> điện thoại → <b>Ứng dụng</b> → <b>Samsung Internet</b> → <b>Quyền</b> → <b>Micrô</b> → <b>Chỉ cho phép khi dùng ứng dụng</b>.',
    mock: settingsMock([['🔒 may992193-a11y.github.io', ''], ['🎙️ Micrô', 'Cho phép', true], ['📍 Vị trí', 'Hỏi']])
  };
  return {
    steps: ['Bấm biểu tượng <b>⚙ / 🔒</b> bên trái địa chỉ trang.', 'Chọn <b>Quyền</b> (hoặc <b>Cài đặt trang web</b>).', '<b>Micrô</b> → bật <b>Cho phép</b>.'],
    alt: 'Nếu không thấy: <b>Cài đặt</b> điện thoại → <b>Ứng dụng</b> → <b>Chrome</b> → <b>Quyền</b> → <b>Micrô</b> → <b>Chỉ cho phép khi dùng ứng dụng</b>.',
    mock: settingsMock([['🔒 may992193-a11y.github.io', ''], ['🎙️ Micrô', 'Cho phép ●', true], ['🔔 Thông báo', 'Hỏi']])
  };
}

function closeMicSheet() { $('#micSheet').hidden = true; }

function micHelp(reason) {
  const d = deviceInfo();
  const title = {
    denied: d.inApp ? 'Mở bằng trình duyệt để dùng micro' : 'Bật micro để nghe bé',
    nodevice: 'Không tìm thấy micro trên máy',
    busy: 'Micro đang bị ứng dụng khác dùng',
    unsupported: 'Trình duyệt này không hỗ trợ thu âm',
    insecure: 'Cần mở trang bằng https'
  }[reason];
  const g = reason === 'denied' ? micGuide(d) : {
    steps: {
      nodevice: ['Kiểm tra máy có micro và micro chưa bị tắt trong cài đặt.'],
      busy: ['Tắt cuộc gọi hoặc ứng dụng ghi âm đang dùng micro rồi thử lại.'],
      unsupported: ['Mở trang bằng Chrome (Android) hoặc Safari (iPhone) bản mới.'],
      insecure: [`Mở đúng link ${SITE_URL}`]
    }[reason]
  };
  // trên Android có thể chuyển thẳng trang sang Chrome; trên iPhone chỉ sao chép được link
  const openOut = d.inApp
    ? (d.android
        ? `<a class="primary" href="intent://${SITE_URL.replace('https://', '')}#Intent;scheme=https;package=com.android.chrome;end">🌐 Mở bằng Chrome</a>`
        : '<button type="button" class="primary" id="micCopy">🔗 Sao chép link để mở bằng Safari</button>')
    : '';
  $('#micSheetBody').innerHTML = `
    <div class="sheet-icon"><svg><use href="#i-mic"/></svg><span class="slash"></span></div>
    <h3>${title}</h3>
    ${reason === 'denied' && !d.inApp ? '<p class="muted small">Trình duyệt chặn trang web tự mở phần cài đặt của điện thoại, nên bạn làm theo 3 bước dưới đây (chỉ cần làm một lần):</p>' : ''}
    ${g.mock || ''}
    <ol class="steps">${g.steps.map(x => `<li>${x}</li>`).join('')}</ol>
    ${g.alt ? `<p class="small muted">${g.alt}</p>` : ''}
    ${reason === 'denied' && !d.inApp ? '<p class="auto-note">✨ Bật xong quay lại đây, app sẽ <b>tự bắt đầu nghe</b>.</p>' : ''}
    ${openOut}
    <button type="button" class="${openOut ? 'secondary' : 'primary'}" id="micRetry">🔄 Tôi đã bật xong – thử lại</button>
    <button type="button" class="ghost small" id="micClose">Để sau</button>`;
  $('#micSheet').hidden = false;
  $('#micRetry').addEventListener('click', () => { closeMicSheet(); $(pendingStart || '#recBtn').click(); });
  $('#micClose').addEventListener('click', closeMicSheet);
  const copy = $('#micCopy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(SITE_URL); toast('Đã sao chép link – mở Safari và dán vào thanh địa chỉ'); }
    catch { toast(SITE_URL); }
  });
}
$('#micSheet').addEventListener('click', e => { if (e.target.id === 'micSheet') closeMicSheet(); });

// lời nhắc hiện cùng lúc với hộp xin quyền của điện thoại
let coachTimer = null;
function showMicCoach(on) {
  clearTimeout(coachTimer);
  if (on) coachTimer = setTimeout(() => { $('#micCoach').hidden = false; }, 350);
  else $('#micCoach').hidden = true;
}

// Giữ micro mở trong phiên dùng để trình duyệt (nhất là Safari trên iPhone) không hỏi quyền lại mỗi lần bấm.
let micStream = null, micIdle = null, pendingStart = null;
const MIC_KEEP_MS = 3 * 60 * 1000;

function releaseMic() {
  clearTimeout(micIdle);
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  micStream = null;
}
function releaseMicLater() {
  clearTimeout(micIdle);
  micIdle = setTimeout(releaseMic, MIC_KEEP_MS);
}

function setMicStatus(state) {
  const el = $('#micStatus');
  if (!el) return;
  el.dataset.state = state;
  el.textContent = {
    granted: '🟢 Micro đã được cho phép',
    prompt: '🎙️ Bấm nút micro, trình duyệt sẽ hỏi quyền – chọn “Cho phép”',
    denied: '🔴 Micro đang bị chặn – xem hướng dẫn bật lại bên dưới',
    asking: '⏳ Đang xin quyền micro… hãy chọn “Cho phép”'
  }[state] || '';
}

async function watchMicPermission() {
  if (!navigator.permissions || !navigator.permissions.query) { setMicStatus('prompt'); return; }
  try {
    const st = await navigator.permissions.query({ name: 'microphone' });
    setMicStatus(st.state);
    st.onchange = () => {
      setMicStatus(st.state);
      // vừa bật quyền trong cài đặt → tự bắt đầu nghe, không cần bấm lại
      if (st.state === 'granted' && pendingStart) {
        const btn = pendingStart;
        pendingStart = null;
        closeMicSheet();
        toast('Đã có quyền micro, bắt đầu nghe bé 🎙️');
        $(btn).click();
      }
    };
  } catch {
    setMicStatus('prompt');
  }
}

async function getMic(startBtn) {
  if (micStream && micStream.getAudioTracks().some(t => t.readyState === 'live')) {
    clearTimeout(micIdle);
    return micStream;
  }
  if (!window.isSecureContext) { micHelp('insecure'); return null; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micHelp('unsupported'); return null; }
  setMicStatus('asking');
  showMicCoach(true);
  // tắt lọc ồn / tự chỉnh âm lượng để giữ nguyên tiếng bé, kể cả tiếng nhỏ
  const raw = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
  try {
    micStream = await navigator.mediaDevices.getUserMedia(raw);
  } catch (e) {
    let err = e;
    if (e.name === 'OverconstrainedError' || e.name === 'TypeError') {
      try { micStream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e2) { err = e2; }
    }
    if (!micStream) {
      showMicCoach(false);
      const reason = err.name === 'NotFoundError' ? 'nodevice' : err.name === 'NotReadableError' ? 'busy' : 'denied';
      setMicStatus(reason === 'denied' ? 'denied' : 'prompt');
      if (reason === 'denied') pendingStart = startBtn;
      micHelp(reason);
      return null;
    }
  }
  showMicCoach(false);
  closeMicSheet();
  setMicStatus('granted');
  micStream.getAudioTracks().forEach(t => { t.onended = () => { micStream = null; }; });
  return micStream;
}

function openMic(stream) {
  const c = ac();
  const src = c.createMediaStreamSource(stream);
  const proc = c.createScriptProcessor(4096, 1, 1);
  const mute = c.createGain();
  mute.gain.value = 0;
  src.connect(proc);
  proc.connect(mute).connect(c.destination);
  return {
    c, proc,
    close() {
      proc.onaudioprocess = null;
      src.disconnect(); proc.disconnect(); mute.disconnect();
      releaseMicLater();
    }
  };
}

function pcmBuffer(chunks, sampleRate) {
  const d = new Float32Array(chunks.reduce((a, ch) => a + ch.length, 0));
  let o = 0;
  chunks.forEach(ch => { d.set(ch, o); o += ch.length; });
  return { sampleRate, length: d.length, numberOfChannels: 1, getChannelData: () => d };
}
function levelOf(d) {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i] * d[i];
  return Math.sqrt(s / d.length);
}
// thang căn bậc hai để tiếng rất nhỏ vẫn thấy vạch nhúc nhích
const showLevel = rms => { $('#meterBar').style.width = clamp(Math.sqrt(rms) * 230, 0, 100) + '%'; };

let recState = null;
let autoState = null;

$('#recBtn').addEventListener('click', async () => {
  if (recState) { recState.stop(); return; }
  if (autoState) stopAuto();
  ac(); // tạo/đánh thức bộ âm thanh ngay lúc bấm – iPhone bắt buộc
  const stream = await getMic('#recBtn');
  if (!stream) return;
  $('#petResult').hidden = true;
  const mic = openMic(stream);
  const chunks = [];
  let left = REC_SECONDS, timer, tick;
  const finish = () => {
    if (!recState) return;
    recState = null;
    clearTimeout(timer); clearInterval(tick);
    mic.close();
    $('#recBtn').classList.remove('rec');
    showLevel(0);
    setHint('Đang phân tích…');
    setTimeout(() => {
      showSoundResult(analyzeBuffer(pcmBuffer(chunks, mic.c.sampleRate)));
      setHint(REC_HINT);
    }, 30);
  };
  mic.proc.onaudioprocess = e => {
    const d = new Float32Array(e.inputBuffer.getChannelData(0));
    chunks.push(d);
    showLevel(levelOf(d));
  };
  recState = { stop: finish };
  $('#recBtn').classList.add('rec');
  setHint(`Đang nghe bé… còn ${left} giây (nhấn để dừng)`);
  tick = setInterval(() => { left--; if (left > 0) setHint(`Đang nghe bé… còn ${left} giây (nhấn để dừng)`); }, 1000);
  timer = setTimeout(finish, REC_SECONDS * 1000);
});

function stopAuto() {
  if (!autoState) return;
  autoState.mic.close();
  autoState = null;
  $('#autoBtn').classList.remove('on');
  $('#autoBtn').textContent = '👂 Nghe tự động';
  showLevel(0);
  setHint(REC_HINT);
}

$('#autoBtn').addEventListener('click', async () => {
  if (autoState) { stopAuto(); return; }
  if (recState) recState.stop();
  ac();
  const stream = await getMic('#autoBtn');
  if (!stream) return;
  const mic = openMic(stream);
  const sr = mic.c.sampleRate;
  const calib = [];
  let floor = null, event = null, quiet = 0, pre = [];
  mic.proc.onaudioprocess = e => {
    if (!autoState) return;
    const d = new Float32Array(e.inputBuffer.getChannelData(0));
    const lv = levelOf(d);
    showLevel(lv);
    if (floor === null) { // đo tiếng ồn nền trong 1 giây đầu
      calib.push(lv);
      if (calib.length * d.length >= sr) {
        floor = Math.max(calib.sort((a, b) => a - b)[Math.floor(calib.length / 2)], 0.0003);
        setHint('👂 Đang nghe… bé kêu là app tự dịch (nhấn nút dưới để dừng)');
      }
      return;
    }
    const loudNow = lv > Math.max(floor * 3.5, 0.0012);
    if (!event) {
      pre.push(d);
      if (pre.length > 2) pre.shift();
      if (loudNow) { event = [...pre]; quiet = 0; setHint('🐾 Nghe thấy bé kêu…'); }
      else floor = floor * 0.97 + lv * 0.03; // bám theo tiếng ồn xung quanh
      return;
    }
    event.push(d);
    quiet = loudNow ? 0 : quiet + d.length;
    const len = event.length * d.length;
    if (quiet > sr * 0.7 || len > sr * 5) {
      const buf = pcmBuffer(event, sr);
      event = null; pre = [];
      const f = len > sr * 0.3 ? analyzeBuffer(buf) : { silent: true };
      if (!f.silent) {
        autoState.count++;
        showSoundResult(f);
        $('#petResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      setHint(`👂 Đang nghe… đã dịch ${autoState.count} lần (nhấn nút dưới để dừng)`);
    }
  };
  autoState = { mic, count: 0 };
  $('#autoBtn').classList.add('on');
  $('#autoBtn').textContent = '⏹ Dừng nghe tự động';
  setHint('Đang đo tiếng ồn xung quanh, giữ yên 1 giây…');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (recState) recState.stop(); stopAuto(); releaseMic(); }
});
watchMicPermission();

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
    ['Nheo, híp mắt, mắt lờ đờ kéo dài', { pain: 2, relaxed: 0.3 }],
    ['Nhìn theo chủ không rời', { attention: 1.5, affection: 1, lonely: 0.5 }],
    ['Sáng, long lanh', { happy: 1, curious: 1 }]
  ] },
  { key: 'ears', label: '👂 Tai', opts: [
    ['Vểnh về phía trước', { curious: 1.5, alert: 1 }],
    ['Thả lỏng tự nhiên', { relaxed: 1.5, happy: 0.5 }],
    ['Ép sát ra sau', { scared: 1.5, annoyed: 1.5 }],
    ['Cụp, xoay sang hai bên', { pain: 1.5, scared: 0.5, lonely: 0.5 }],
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
    ['Ngồi chờ trước bát', { hungry: 2.5 }],
    ['Gù lưng, co cụm, ít cử động', { pain: 2.5, scared: 0.5 }],
    ['Dụi đầu, cọ người vào chủ', { affection: 2.5, attention: 0.5 }],
    ['Nằm chờ ở cửa, nhìn ra ngoài', { lonely: 2.5 }],
    ['Cào cửa, đi theo, đẩy tay chủ', { attention: 2.5, play: 0.5 }]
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
  ['🐶', 'Chó sủa', () => playSeq([['dog-bark', 0.3], ['dog-bark2', 0]])],
  ['🐕', 'Chó gừ', () => playSeq([['dog-growl', 0]])],
  ['🐱', 'Mèo kêu', () => playSeq([['cat-meow', 0]])],
  ['😺', 'Mèo đòi ăn', () => playSeq([['cat-meow-long', 0]])]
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
    store.set('volume2', volume);
    if (masterGain) masterGain.gain.value = volume * BOOST;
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

const DAYPARTS = [['🌅 Sáng', 5, 11], ['☀️ Trưa chiều', 11, 17], ['🌆 Tối', 17, 22], ['🌙 Đêm', 22, 29]];
function moodInsights(p, mine) {
  const now = Date.now();
  const inRange = (a, b) => mine.filter(e => e.mood && now - e.t >= a * 864e5 && now - e.t < b * 864e5);
  const week = inRange(0, 7), prev = inRange(7, 14);
  if (week.length < 3) return `<p class="empty">Cần ít nhất 3 lần dịch hoặc quét ảnh trong tuần để phân tích sâu tâm trạng của ${esc(p.name)}.</p>`;
  const happyIdx = list => list.length ? Math.round(list.filter(e => POSITIVE.includes(e.mood)).length / list.length * 100) : null;
  const hi = happyIdx(week), hp = happyIdx(prev);
  const count = list => list.reduce((m, e) => (m[e.mood] = (m[e.mood] || 0) + 1, m), {});
  const top = Object.entries(count(week)).sort((a, b) => b[1] - a[1])[0][0];
  const parts = DAYPARTS.map(([label, from, to]) => {
    const list = week.filter(e => { let h = new Date(e.t).getHours(); if (h < 5) h += 24; return h >= from && h < to; });
    if (!list.length) return `<div class="part"><b>${label}</b><span class="muted small">chưa có</span></div>`;
    const m = Object.entries(count(list)).sort((a, b) => b[1] - a[1])[0][0];
    return `<div class="part"><b>${label}</b><span>${MOODS[m].emoji} ${MOODS[m].label}</span><span class="muted small">${list.length} lần</span></div>`;
  }).join('');
  const notes = [];
  const c = count(week);
  if ((c.lonely || 0) >= 2) notes.push(`${p.name} hay cô đơn, nhớ chủ (${c.lonely} lần). Thử để lại đồ chơi nhồi thức ăn và bật nhạc nhẹ khi đi vắng.`);
  if ((c.pain || 0) >= 1) notes.push(`Có ${c.pain} lần app ghi nhận dấu hiệu đau. Hãy kiểm tra ở tab Sức khỏe và đưa bé đi khám nếu lặp lại.`);
  if ((c.attention || 0) >= 3) notes.push(`${p.name} đòi được chú ý nhiều (${c.attention} lần). Lên lịch chơi cố định mỗi ngày để bé bớt kêu đòi.`);
  if ((c.scared || 0) >= 2) notes.push(`${p.name} sợ hãi ${c.scared} lần. Để ý tiếng ồn hoặc người lạ quanh giờ đó.`);
  if (hp !== null && prev.length >= 3) notes.push(hi >= hp ? `Chỉ số vui vẻ tăng ${hi - hp} điểm so với tuần trước. Tuyệt vời! 🎉` : `Chỉ số vui vẻ giảm ${hp - hi} điểm so với tuần trước. Bé cần thêm thời gian chơi và quan tâm.`);
  if (!notes.length) notes.push(`${p.name} đang khá ổn định. Cứ giữ thói quen chơi và chăm sóc hiện tại nhé.`);
  return `
    <div class="gauge"><div class="gauge-fill" style="width:${hi}%"></div></div>
    <p class="gauge-label">Chỉ số vui vẻ tuần này: <b>${hi}/100</b>${hp !== null && prev.length >= 3 ? ` <span class="muted small">(tuần trước ${hp})</span>` : ''}</p>
    <p>Tâm trạng chủ đạo: <b>${MOODS[top].emoji} ${MOODS[top].label}</b></p>
    <div class="parts">${parts}</div>
    <h4>Nhận xét</h4><ul class="tips">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`;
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

  $('#moodInsights').innerHTML = moodInsights(p, mine);
  const stress = (counts.scared || 0) + (counts.annoyed || 0) + (counts.pain || 0);
  $('#diaryAlert').innerHTML = week.length >= 5 && stress / week.length >= 0.4
    ? `<div class="card warn">⚠️ Tuần này ${esc(p.name)} có nhiều dấu hiệu sợ hãi/khó chịu hơn bình thường (${stress}/${week.length} lần). Hãy để ý môi trường quanh bé và đưa bé đi khám nếu kéo dài.</div>`
    : '';

  const icons = { sound: '🎙️', photo: '📷', talk: '🗣️', health: '🩺' };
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
  f.weight.value = p.weight || '';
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
  p.weight = f.weight.value ? Number(f.weight.value) : '';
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
loadClips().catch(() => { /* thử lại khi bấm phát */ });
if (!store.get('onboarded', false)) showTab('profile');
