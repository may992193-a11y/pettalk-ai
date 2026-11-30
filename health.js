'use strict';
/* Sức khỏe: kiểm tra triệu chứng, gợi ý xử lý, phiếu gửi bác sĩ thú y, và AI đọc ảnh (Claude).
   Dùng chung các hàm và dữ liệu của app.js (classic script nên chia sẻ phạm vi toàn cục). */

/* ================= Triệu chứng ================= */
const SYMPTOM_GROUPS = [
  ['🍽️ Ăn uống', [
    ['an_kem', 'Bỏ ăn / ăn ít hẳn'],
    ['uong_nhieu', 'Uống nước nhiều bất thường'],
    ['sut_can', 'Sụt cân'],
    ['hoi_mieng', 'Hôi miệng, chảy dãi, khó nhai']
  ]],
  ['🤢 Tiêu hóa', [
    ['non', 'Nôn'],
    ['tieu_chay', 'Tiêu chảy'],
    ['tao_bon', 'Táo bón, rặn khó'],
    ['non_mau', 'Nôn ra máu / phân có máu'],
    ['bung_chuong', 'Bụng chướng to, nôn khan không ra gì']
  ]],
  ['😮‍💨 Hô hấp', [
    ['ho', 'Ho'],
    ['hat_hoi', 'Hắt hơi, chảy nước mũi'],
    ['kho_tho', 'Thở gấp, khó thở, thở há miệng']
  ]],
  ['🧶 Da, lông, mắt, tai', [
    ['gai_nhieu', 'Gãi, liếm nhiều, rụng lông'],
    ['da_do', 'Da đỏ, mẩn, vảy, có mùi'],
    ['ve_bo_chet', 'Thấy ve, bọ chét'],
    ['mat_ghen', 'Mắt đỏ, nhiều ghèn, nheo mắt'],
    ['tai_mui', 'Tai có mùi, lắc đầu, gãi tai']
  ]],
  ['🦴 Vận động, toàn thân', [
    ['li_bi', 'Lờ đờ, mệt, nằm một chỗ'],
    ['di_khap', 'Đi khập khiễng, đau khi chạm'],
    ['co_giat', 'Co giật'],
    ['chan_thuong', 'Chấn thương, chảy máu, ngã, bị xe tông'],
    ['loi_nhot', 'Lợi nhợt nhạt hoặc vàng, mắt vàng']
  ]],
  ['💧 Tiểu tiện, ngộ độc', [
    ['tieu_kho', 'Đi tiểu khó, rặn tiểu, tiểu ra máu'],
    ['khong_tieu', 'Rặn mà không tiểu được'],
    ['an_doc', 'Nghi ăn phải chất độc (sô cô la, nho, hành tỏi, thuốc của người, thuốc chuột…)']
  ]]
];
const SYMPTOM_LABEL = Object.fromEntries(SYMPTOM_GROUPS.flatMap(([, list]) => list));
const RED_FLAGS = ['non_mau', 'bung_chuong', 'kho_tho', 'co_giat', 'chan_thuong', 'loi_nhot', 'khong_tieu', 'an_doc'];

const CONDITIONS = [
  { name: 'Rối loạn tiêu hóa nhẹ (ăn bậy, đổi thức ăn đột ngột)', sp: ['dog', 'cat'], sym: { non: 2, tieu_chay: 2, an_kem: 1 }, urgency: 'monitor',
    care: ['Cho uống nước sạch đầy đủ, theo dõi bé có giữ được nước không.', 'Cho ăn ít, chia nhỏ bữa, thức ăn dễ tiêu (cơm trắng nấu nhừ với thịt gà luộc bỏ da, không gia vị) trong 1–2 ngày.', 'Mèo không được nhịn ăn quá 24 giờ vì dễ bị gan nhiễm mỡ.'],
    vet: 'Bác sĩ có thể khám, xét nghiệm phân, cho thuốc chống nôn, men tiêu hóa và truyền dịch nếu bé mất nước.' },
  { name: 'Parvo (viêm ruột do virus ở chó)', sp: ['dog'], sym: { non: 2, tieu_chay: 2, non_mau: 3, li_bi: 2, an_kem: 1 }, urgency: 'emergency', young: 1.5,
    care: ['Cách ly bé với chó khác, giữ ấm và đưa đi khám ngay, bệnh tiến triển rất nhanh.'],
    vet: 'Xét nghiệm nhanh Parvo, truyền dịch, chống nôn, kháng sinh chống bội nhiễm, điều trị nội trú. Phòng bệnh bằng tiêm vắc-xin đủ mũi.' },
  { name: 'Giảm bạch cầu ở mèo (FPV)', sp: ['cat'], sym: { non: 2, tieu_chay: 2, non_mau: 2, li_bi: 2, an_kem: 2 }, urgency: 'emergency', young: 1.5,
    care: ['Cách ly với mèo khác, giữ ấm, đưa đi khám ngay.'],
    vet: 'Xét nghiệm nhanh, truyền dịch, chống nôn, kháng sinh chống bội nhiễm, chăm sóc nội trú. Phòng bệnh bằng vắc-xin.' },
  { name: 'Cúm mèo / viêm đường hô hấp trên', sp: ['cat'], sym: { hat_hoi: 3, mat_ghen: 2, an_kem: 1, li_bi: 1, ho: 1 }, urgency: 'soon',
    care: ['Lau sạch ghèn và nước mũi bằng bông thấm nước muối sinh lý ấm.', 'Cho ăn đồ ăn ướt, hâm ấm để bé dễ ngửi mùi và chịu ăn.', 'Cho bé ở nơi ấm, tránh gió lùa.'],
    vet: 'Bác sĩ có thể cho thuốc nhỏ mắt, kháng sinh nếu bội nhiễm, khí dung, thuốc hỗ trợ. Phòng bằng vắc-xin.' },
  { name: 'Ho cũi chó / viêm đường hô hấp', sp: ['dog'], sym: { ho: 3, hat_hoi: 2, mat_ghen: 1 }, urgency: 'soon',
    care: ['Cho bé nghỉ ngơi, hạn chế chạy nhảy, dùng yếm thay vòng cổ để không đè lên khí quản.', 'Giữ không khí trong nhà thoáng, không khói thuốc.'],
    vet: 'Khám phổi, có thể cho thuốc giảm ho, kháng sinh nếu có nhiễm khuẩn.' },
  { name: 'Bệnh Care (Distemper) ở chó', sp: ['dog'], sym: { ho: 1, hat_hoi: 2, mat_ghen: 2, li_bi: 2, tieu_chay: 1, co_giat: 3, an_kem: 1 }, urgency: 'emergency', young: 1.4,
    care: ['Cách ly bé với chó khác và đưa đi khám ngay.'],
    vet: 'Xét nghiệm nhanh, điều trị hỗ trợ (truyền dịch, kháng sinh chống bội nhiễm, chống co giật). Phòng bằng vắc-xin.' },
  { name: 'Viêm da, dị ứng hoặc nấm da', sp: ['dog', 'cat'], sym: { gai_nhieu: 2, da_do: 3 }, urgency: 'soon',
    care: ['Giữ vùng da khô, sạch; đeo vòng chống liếm nếu bé liếm làm trầy da.', 'Không tắm bằng dầu gội của người.', 'Nhớ lại gần đây có đổi thức ăn, cát hay sữa tắm không.'],
    vet: 'Soi da hoặc cạo da để tìm nấm, ghẻ; có thể cho thuốc bôi, thuốc tắm chuyên dụng hoặc thuốc uống chống ngứa.' },
  { name: 'Ký sinh trùng ngoài da (ve, bọ chét, ghẻ)', sp: ['dog', 'cat'], sym: { ve_bo_chet: 3, gai_nhieu: 2, da_do: 1 }, urgency: 'soon',
    care: ['Giặt nệm, chăn của bé bằng nước nóng, hút bụi nhà.', 'Gỡ ve bằng nhíp chuyên dụng, kẹp sát chân ve rồi kéo thẳng, không bóp thân ve.'],
    vet: 'Bác sĩ chọn thuốc trị ve, bọ chét phù hợp với loài và cân nặng. Thuốc cho chó có thể gây ngộ độc nặng cho mèo.' },
  { name: 'Viêm tai', sp: ['dog', 'cat'], sym: { tai_mui: 3, gai_nhieu: 1 }, urgency: 'soon',
    care: ['Không dùng tăm bông ngoáy sâu vào tai bé.', 'Chỉ lau phần vành tai nhìn thấy được bằng bông khô.'],
    vet: 'Soi tai, lấy mẫu dịch tai để tìm nấm, vi khuẩn hoặc ve tai, rồi cho thuốc nhỏ tai phù hợp.' },
  { name: 'Viêm kết mạc / bệnh về mắt', sp: ['dog', 'cat'], sym: { mat_ghen: 3 }, urgency: 'soon',
    care: ['Lau ghèn bằng bông thấm nước muối sinh lý, mỗi mắt một miếng bông riêng.', 'Không tự nhỏ thuốc mắt của người.'],
    vet: 'Khám mắt, nhuộm giác mạc kiểm tra trầy xước, cho thuốc nhỏ mắt phù hợp.' },
  { name: 'Bệnh đường tiết niệu dưới ở mèo (viêm bàng quang, sỏi)', sp: ['cat'], sym: { tieu_kho: 3, khong_tieu: 3, li_bi: 1, an_kem: 1 }, urgency: 'soon',
    care: ['Cho bé uống nhiều nước, ưu tiên thức ăn ướt.', 'Nếu bé (nhất là mèo đực) rặn mà không ra nước tiểu: đây là cấp cứu, đi khám ngay.'],
    vet: 'Khám, xét nghiệm nước tiểu, siêu âm; nếu tắc niệu đạo bác sĩ sẽ thông tiểu và điều trị nội trú.' },
  { name: 'Viêm bàng quang / nhiễm trùng tiết niệu ở chó', sp: ['dog'], sym: { tieu_kho: 3, khong_tieu: 2, uong_nhieu: 1 }, urgency: 'soon',
    care: ['Cho bé ra ngoài đi vệ sinh thường xuyên hơn, đủ nước uống.'],
    vet: 'Xét nghiệm nước tiểu, có thể siêu âm tìm sỏi; cho kháng sinh nếu có nhiễm khuẩn.' },
  { name: 'Giun sán đường ruột', sp: ['dog', 'cat'], sym: { tieu_chay: 2, sut_can: 2, non: 1, an_kem: 1 }, urgency: 'monitor', young: 1.3,
    care: ['Dọn phân ngay, rửa tay sau khi dọn.', 'Ghi lại lần tẩy giun gần nhất để báo bác sĩ.'],
    vet: 'Xét nghiệm phân và cho thuốc tẩy giun theo đúng cân nặng, lặp lại theo lịch.' },
  { name: 'Bệnh răng miệng (cao răng, viêm lợi)', sp: ['dog', 'cat'], sym: { hoi_mieng: 3, an_kem: 1 }, urgency: 'soon',
    care: ['Cho ăn thức ăn mềm trong lúc chờ đi khám.', 'Tập đánh răng bằng kem đánh răng dành cho thú cưng (không dùng kem của người).'],
    vet: 'Khám răng, cạo vôi răng dưới gây mê, nhổ răng hỏng nếu cần.' },
  { name: 'Chấn thương, bong gân, đau khớp', sp: ['dog', 'cat'], sym: { di_khap: 3, chan_thuong: 2 }, urgency: 'soon',
    care: ['Hạn chế cho bé chạy nhảy, leo cầu thang.', 'Nếu có vết thương chảy máu: ép nhẹ bằng gạc sạch rồi đưa đi khám.'],
    vet: 'Khám, chụp X-quang nếu nghi gãy xương; cho thuốc giảm đau dành riêng cho thú cưng.' },
  { name: 'Xoắn dạ dày (GDV) – cấp cứu', sp: ['dog'], sym: { bung_chuong: 4, non: 1, li_bi: 1 }, urgency: 'emergency',
    care: ['Đây là cấp cứu tính bằng giờ, đưa bé đến phòng khám ngay, không cho ăn uống.'],
    vet: 'Chụp X-quang, giảm áp dạ dày, thường phải phẫu thuật khẩn cấp.' },
  { name: 'Ngộ độc', sp: ['dog', 'cat'], sym: { an_doc: 4, non: 1, co_giat: 2, li_bi: 1, tieu_chay: 1 }, urgency: 'emergency',
    care: ['Mang theo bao bì hoặc mẫu thứ bé đã ăn khi đi khám.', 'Không tự gây nôn cho bé nếu bác sĩ chưa hướng dẫn.'],
    vet: 'Bác sĩ có thể gây nôn có kiểm soát, cho than hoạt, truyền dịch, giải độc theo loại chất.' },
  { name: 'Bệnh thận, tiểu đường hoặc nội tiết (hay gặp ở bé lớn tuổi)', sp: ['dog', 'cat'], sym: { uong_nhieu: 3, sut_can: 2, an_kem: 1, non: 1 }, urgency: 'soon',
    care: ['Luôn để sẵn nước sạch, không hạn chế nước uống.', 'Ghi lại lượng nước bé uống và cân nặng để báo bác sĩ.'],
    vet: 'Xét nghiệm máu và nước tiểu để tìm nguyên nhân, sau đó điều trị bằng chế độ ăn, thuốc hoặc insulin tùy bệnh.' },
  { name: 'Bệnh tim, phổi hoặc hen suyễn', sp: ['dog', 'cat'], sym: { kho_tho: 4, ho: 2, li_bi: 1 }, urgency: 'emergency',
    care: ['Giữ bé yên tĩnh, mát mẻ, hạn chế vận động và đưa đi khám ngay. Mèo thở há miệng luôn là dấu hiệu nguy hiểm.'],
    vet: 'Nghe tim phổi, chụp X-quang, siêu âm tim; có thể cho thở oxy và thuốc theo bệnh.' },
  { name: 'Bệnh do ve truyền / thiếu máu', sp: ['dog', 'cat'], sym: { loi_nhot: 3, li_bi: 2, ve_bo_chet: 2, an_kem: 1 }, urgency: 'emergency',
    care: ['Đưa đi khám ngay, kể cho bác sĩ nếu gần đây thấy ve trên người bé.'],
    vet: 'Xét nghiệm máu, test nhanh ký sinh trùng máu, điều trị đặc hiệu và truyền máu nếu cần.' }
];

const URGENCY = {
  emergency: { label: 'Đi cấp cứu thú y ngay', cls: 'urg-emergency', icon: '🚨' },
  soon: { label: 'Nên đưa đi khám trong 24 giờ', cls: 'urg-soon', icon: '🩺' },
  monitor: { label: 'Theo dõi tại nhà 24–48 giờ', cls: 'urg-monitor', icon: '👀' }
};
const NEVER_DO = [
  'Không tự cho uống thuốc của người: paracetamol rất độc với mèo, ibuprofen có thể gây loét dạ dày và suy thận ở chó.',
  'Không dùng thuốc trị ve, bọ chét của chó cho mèo.',
  'Không tự ý dùng kháng sinh hay thuốc cũ còn thừa khi chưa có chỉ định của bác sĩ.'
];

let selectedSymptoms = new Set();
let healthPhoto = null;
let lastHealth = null;

function renderSymptoms() {
  $('#symptoms').innerHTML = SYMPTOM_GROUPS.map(([g, list]) => `
    <div class="sign-group"><b>${g}</b><div class="chips">
      ${list.map(([id, label]) => `<button type="button" class="chip${selectedSymptoms.has(id) ? ' on' : ''}${RED_FLAGS.includes(id) ? ' red' : ''}" data-s="${id}">${esc(label)}</button>`).join('')}
    </div></div>`).join('');
  $$('#symptoms .chip').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.s;
    selectedSymptoms.has(id) ? selectedSymptoms.delete(id) : selectedSymptoms.add(id);
    b.classList.toggle('on');
  }));
}

function assessOffline(p, syms, days) {
  const ranked = CONDITIONS.filter(c => c.sp.includes(p.species)).map(c => {
    const keys = Object.keys(c.sym);
    const total = keys.reduce((a, k) => a + c.sym[k], 0);
    const hit = keys.filter(k => syms.has(k)).reduce((a, k) => a + c.sym[k], 0);
    let score = hit / total;
    if (c.young && p.age === 'young') score *= c.young;
    return { c, score, hits: keys.filter(k => syms.has(k)) };
  }).filter(x => x.hits.length && x.score >= 0.2).sort((a, b) => b.score - a.score).slice(0, 3);

  const flags = [...syms].filter(s => RED_FLAGS.includes(s));
  let urgency = 'monitor';
  const sick = syms.has('li_bi') && (syms.has('an_kem') || syms.has('non') || syms.has('tieu_chay'));
  if (ranked.some(x => x.c.urgency === 'soon') || days >= 2 || sick || (syms.has('non') && syms.has('tieu_chay'))) urgency = 'soon';
  if (p.age === 'young' && (syms.has('non') || syms.has('tieu_chay'))) urgency = 'soon';
  if (flags.length || (ranked[0] && ranked[0].c.urgency === 'emergency' && ranked[0].score >= 0.45)) urgency = 'emergency';
  return { urgency, flags, ranked };
}

function urgencyHTML(u, extra = '') {
  const x = URGENCY[u];
  return `<div class="urg ${x.cls}">${x.icon} <b>${x.label}</b>${extra ? `<div class="small">${extra}</div>` : ''}</div>`;
}
const listHTML = items => `<ul class="tips">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;

function vetActions() {
  return `<div class="row wrap">
    <a class="secondary" href="https://www.google.com/maps/search/ph%C3%B2ng+kh%C3%A1m+th%C3%BA+y+g%E1%BA%A7n+%C4%91%C3%A2y" target="_blank" rel="noopener">📍 Tìm phòng khám thú y gần đây</a>
    <button type="button" class="secondary" data-act="report">📋 Phiếu gửi bác sĩ thú y</button>
  </div>`;
}
function bindVetActions(box) {
  $$('[data-act="report"]', box).forEach(b => b.addEventListener('click', openReport));
}

function showOfflineResult(p, syms, days, note) {
  const r = assessOffline(p, syms, days);
  const box = $('#healthResult');
  box.hidden = false;
  const flagText = r.flags.length ? 'Dấu hiệu nguy hiểm: ' + r.flags.map(f => SYMPTOM_LABEL[f]).join('; ') : '';
  box.innerHTML = `
    <h3>Kết quả kiểm tra cho ${esc(p.name)}</h3>
    ${urgencyHTML(r.urgency, flagText)}
    ${r.ranked.length ? `<h4>Có thể liên quan đến</h4>` + r.ranked.map(({ c, score }) => `
      <details class="cond"${score === r.ranked[0].score ? ' open' : ''}>
        <summary><b>${esc(c.name)}</b> <span class="muted small">· phù hợp ${Math.min(95, Math.round(score * 100))}%</span></summary>
        <p class="small"><b>Chăm sóc tại nhà:</b></p>${listHTML(c.care)}
        <p class="small"><b>Bác sĩ thú y thường xử lý:</b> ${esc(c.vet)}</p>
      </details>`).join('') : '<p class="muted">Chưa đủ dấu hiệu để gợi ý bệnh cụ thể. Hãy theo dõi thêm và đưa bé đi khám nếu không đỡ.</p>'}
    <h4>⛔ Tuyệt đối không</h4>${listHTML(NEVER_DO)}
    ${vetActions()}
    <p class="disclaimer">Đây là gợi ý tham khảo dựa trên triệu chứng bạn chọn, không phải chẩn đoán. Chỉ bác sĩ thú y khám trực tiếp mới chẩn đoán và kê thuốc được.</p>`;
  bindVetActions(box);
  const top = r.ranked[0];
  lastHealth = { t: Date.now(), urgency: r.urgency, symptoms: [...syms].map(s => SYMPTOM_LABEL[s]), days, note, conditions: r.ranked.map(x => x.c.name), source: 'offline' };
  saveHealth(lastHealth);
  addDiary({ kind: 'health', mood: null, text: `🩺 ${URGENCY[r.urgency].label}${top ? ' – có thể: ' + top.c.name : ''}` });
  box.scrollIntoView({ behavior: 'smooth' });
}

function healthLog() { return store.get('health', []); }
function saveHealth(rec) {
  const all = healthLog();
  all.unshift({ ...rec, petId: pet().id });
  store.set('health', all.slice(0, 200));
}

/* ================= Phiếu gửi bác sĩ thú y ================= */
function reportText() {
  const p = pet();
  const rec = healthLog().filter(h => h.petId === p.id).slice(0, 5);
  const week = diary().filter(e => e.petId === p.id && e.mood && Date.now() - e.t < 7 * 864e5);
  const moodCount = {};
  week.forEach(e => { moodCount[e.mood] = (moodCount[e.mood] || 0) + 1; });
  const lines = [
    'PHIẾU THÔNG TIN THÚ CƯNG – PetTalk AI',
    `Ngày lập: ${new Date().toLocaleString('vi-VN')}`,
    '',
    `Tên: ${p.name} | Loài: ${p.species === 'cat' ? 'Mèo' : 'Chó'} | ${p.age === 'young' ? 'Con non' : 'Trưởng thành'}${p.breed ? ' | Giống: ' + p.breed : ''}`,
    p.weight ? `Cân nặng: ${p.weight} kg` : '',
    '',
    'CÁC LẦN KIỂM TRA SỨC KHỎE GẦN ĐÂY'
  ];
  if (!rec.length) lines.push('(chưa có)');
  rec.forEach(h => {
    lines.push(`- ${new Date(h.t).toLocaleString('vi-VN')}: ${URGENCY[h.urgency].label}`);
    lines.push(`  Triệu chứng: ${h.symptoms.join('; ') || '(không chọn)'}${h.days ? ` – đã ${h.days} ngày` : ''}`);
    if (h.note) lines.push(`  Ghi chú của chủ: ${h.note}`);
    if (h.conditions && h.conditions.length) lines.push(`  App gợi ý có thể liên quan: ${h.conditions.join('; ')}`);
    if (h.photo) lines.push(`  Quan sát từ ảnh (AI): ${h.photo}`);
  });
  lines.push('', 'TÂM TRẠNG 7 NGÀY QUA (từ tiếng kêu/ảnh)');
  lines.push(week.length ? Object.entries(moodCount).map(([k, v]) => `${MOODS[k].label}: ${v} lần`).join(', ') : '(chưa có)');
  lines.push('', 'Lưu ý: thông tin do chủ nuôi ghi nhận và app gợi ý, chỉ để bác sĩ tham khảo thêm khi khám.');
  return lines.filter(l => l !== '').join('\n').replace(/\n(?=[A-ZĐ]{2,}[^\n]*\n)/g, '\n\n');
}

function openReport() {
  const text = reportText();
  const box = $('#reportBox');
  box.hidden = false;
  box.innerHTML = `
    <h3>📋 Phiếu gửi bác sĩ thú y</h3>
    <p class="muted small">Gửi phiếu này qua Zalo, Messenger hoặc in ra mang theo khi đi khám.</p>
    <pre class="report">${esc(text)}</pre>
    <div class="row wrap">
      <button type="button" class="secondary" id="repShare">📤 Gửi / chia sẻ</button>
      <button type="button" class="secondary" id="repCopy">📄 Sao chép</button>
      <button type="button" class="secondary" id="repPrint">🖨️ In / lưu PDF</button>
    </div>`;
  $('#repShare').addEventListener('click', async () => {
    if (navigator.share) { try { await navigator.share({ title: `Phiếu thú y – ${pet().name}`, text }); return; } catch { return; } }
    copyText(text);
  });
  $('#repCopy').addEventListener('click', () => copyText(text));
  $('#repPrint').addEventListener('click', () => {
    const w = window.open('', '_blank');
    if (!w) { toast('Trình duyệt chặn cửa sổ in, hãy dùng nút Sao chép'); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Phiếu thú y – ${esc(pet().name)}</title><pre style="font:14px/1.6 system-ui;white-space:pre-wrap">${esc(text)}</pre>`);
    w.document.close();
    w.print();
  });
  showTab('health');
  box.scrollIntoView({ behavior: 'smooth' });
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Đã sao chép phiếu'); } catch { toast('Không sao chép được, hãy chọn và copy thủ công'); }
}

/* ================= AI (Claude) ================= */
const AI_MODEL = 'claude-opus-5-5';
const SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.8.0/+esm';
let sdkPromise;
const aiKey = () => store.get('aiKey', '');
const aiReady = () => !!aiKey();

async function aiClient() {
  sdkPromise ||= import(SDK_URL);
  const { default: Anthropic } = await sdkPromise;
  // Khóa do chính người dùng nhập, chỉ lưu trên máy của họ, nên được phép gọi thẳng từ trình duyệt.
  return { Anthropic, client: new Anthropic({ apiKey: aiKey(), dangerouslyAllowBrowser: true }) };
}

function aiErrorText(e, Anthropic) {
  if (Anthropic) {
    if (e instanceof Anthropic.AuthenticationError) return 'Khóa API không đúng hoặc đã bị thu hồi. Kiểm tra lại ở mục Hồ sơ → Kết nối AI.';
    if (e instanceof Anthropic.PermissionDeniedError) return 'Khóa API không có quyền dùng mô hình này.';
    if (e instanceof Anthropic.RateLimitError) return 'AI đang quá tải hoặc hết hạn mức, thử lại sau ít phút.';
    if (e instanceof Anthropic.BadRequestError) return 'Yêu cầu không hợp lệ (ảnh có thể quá lớn hoặc tài khoản hết tín dụng).';
    if (e instanceof Anthropic.APIConnectionError) return 'Không kết nối được tới AI, kiểm tra mạng rồi thử lại.';
  }
  return 'AI gặp lỗi: ' + (e && e.message ? e.message : 'không rõ');
}

function imageToBase64(img, max = 1280) {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * s);
  c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

async function askClaude({ system, content, schema, effort }) {
  const { Anthropic, client } = await aiClient();
  try {
    const res = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort, format: { type: 'json_schema', schema } },
      system,
      messages: [{ role: 'user', content }]
    });
    if (res.stop_reason === 'refusal') throw new Error('AI từ chối xử lý yêu cầu này.');
    if (res.stop_reason === 'max_tokens') throw new Error('Câu trả lời của AI bị cắt ngang, hãy thử lại.');
    const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return JSON.parse(text);
  } catch (e) {
    throw new Error(aiErrorText(e, Anthropic));
  }
}

const str = { type: 'string' };
const strArr = { type: 'array', items: str };
const MOOD_KEYS = Object.keys(MOODS);

const MOOD_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['has_pet', 'species', 'moods', 'signs', 'phrase', 'tip', 'pain_score', 'pain_note'],
  properties: {
    has_pet: { type: 'boolean' },
    species: { type: 'string', enum: ['dog', 'cat', 'other'] },
    moods: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['mood', 'percent'], properties: { mood: { type: 'string', enum: MOOD_KEYS }, percent: { type: 'integer' } } } },
    signs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['area', 'observation'], properties: { area: str, observation: str } } },
    phrase: str,
    tip: str,
    pain_score: { type: 'integer' },
    pain_note: str
  }
};

async function aiReadMood() {
  if (!photoImg) return;
  const p = pet();
  const box = $('#photoResult');
  box.hidden = false;
  box.innerHTML = '<p class="loading">🤖 AI đang nhìn ảnh của bé…</p>';
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  try {
    const r = await askClaude({
      effort: 'low',
      schema: MOOD_SCHEMA,
      system: `You read the emotional state of pet dogs and cats from photos for a Vietnamese pet app.
Look at eyes, ears, mouth, tail, posture and fur, and only report what is actually visible.
Write every string in natural Vietnamese. "moods" lists the 1-3 most likely moods from the allowed keys with percents that sum to 100.
"signs" lists each visible body-language clue (area such as Mắt, Tai, Miệng, Đuôi, Dáng người, Lông, and what you see).
"phrase" is one short, cute line the pet might "say", in first person, matching the pet's personality; the pet calls its owner "${ownerWord(p)}".
"tip" is one practical suggestion for the owner. "pain_score" is 0-10: for cats, score the Feline Grimace Scale (ears, orbital tightening, muzzle tension, whiskers, head position, each 0-2); for dogs, estimate from visible pain signs (squinting, hunched posture, tucked tail, tense face). Use 0 when the face is not clearly visible. "pain_note" explains the score in one Vietnamese sentence.
If no dog or cat is visible, set has_pet to false.`,
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageToBase64(photoImg) } },
        { type: 'text', text: `Thú cưng: ${p.name}, ${p.species === 'cat' ? 'mèo' : 'chó'}, tính cách ${PERSONALITIES[p.personality]}. Bé đang có tâm trạng thế nào?` }
      ]
    });
    if (!r.has_pet || !r.moods.length) {
      box.innerHTML = '<h3>🤔 AI không thấy chó hoặc mèo trong ảnh</h3><p class="muted">Hãy chụp rõ mặt và dáng người của bé rồi thử lại.</p>';
      return;
    }
    const list = r.moods.map(m => [m.mood, m.percent]).sort((a, b) => b[1] - a[1]);
    const [mood, pct] = list[0];
    drawPhoto(r.phrase);
    box.innerHTML = `
      <h3>${MOODS[mood].emoji} ${esc(p.name)} có vẻ: ${MOODS[mood].label} ${Math.round(pct)}% <span class="badge">AI</span></h3>
      ${barsHTML(list)}
      <h4>AI nhìn thấy</h4>
      <ul class="tips">${r.signs.map(s => `<li><b>${esc(s.area)}:</b> ${esc(s.observation)}</li>`).join('')}</ul>
      <p class="tip">💡 ${esc(r.tip)}</p>
      <p class="${r.pain_score >= 4 ? 'warn' : 'tip'} small">🤕 <b>Chỉ số đau: ${r.pain_score}/10.</b> ${esc(r.pain_note)}${r.pain_score >= 4 ? ' Nên đưa bé đi khám thú y.' : ''}</p>
      <div class="row"><button type="button" class="secondary" id="sharePhotoAi">📤 Chia sẻ / Lưu ảnh</button></div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    $('#sharePhotoAi').addEventListener('click', sharePhoto);
    addDiary({ kind: 'photo', mood, pct: Math.round(pct), text: r.phrase + ' (AI)' });
  } catch (e) {
    box.innerHTML = `<p class="warn">${esc(e.message)}</p><p class="muted small">Bạn vẫn có thể chọn dấu hiệu bằng tay bên trên.</p>`;
  }
}

const HEALTH_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['urgency', 'summary', 'photo_findings', 'conditions', 'home_care', 'avoid', 'vet_treatment', 'go_now_if', 'questions_for_vet'],
  properties: {
    urgency: { type: 'string', enum: ['emergency', 'soon', 'monitor'] },
    summary: str,
    photo_findings: str,
    conditions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'likelihood', 'reason'], properties: { name: str, likelihood: { type: 'string', enum: ['cao', 'trung bình', 'thấp'] }, reason: str } } },
    home_care: strArr,
    avoid: strArr,
    vet_treatment: strArr,
    go_now_if: strArr,
    questions_for_vet: strArr
  }
};

async function aiHealth(p, syms, days, note) {
  const box = $('#healthResult');
  box.hidden = false;
  box.innerHTML = '<p class="loading">🤖 AI đang xem triệu chứng của bé…</p>';
  box.scrollIntoView({ behavior: 'smooth' });
  const symText = [...syms].map(s => SYMPTOM_LABEL[s]).join('; ') || '(không chọn)';
  const content = [];
  if (healthPhoto) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageToBase64(healthPhoto) } });
  content.push({ type: 'text', text:
`Thú cưng: ${p.name}, ${p.species === 'cat' ? 'mèo' : 'chó'}, ${p.age === 'young' ? 'con non' : 'trưởng thành'}${p.breed ? ', giống ' + p.breed : ''}${p.weight ? ', nặng ' + p.weight + ' kg' : ''}.
Triệu chứng chủ nuôi chọn: ${symText}.
Đã kéo dài: ${days ? days + ' ngày' : 'dưới 1 ngày'}.
Chủ nuôi mô tả thêm: ${note || '(không có)'}.
${healthPhoto ? 'Có kèm ảnh vùng bất thường.' : 'Không có ảnh.'}` });
  try {
    const r = await askClaude({
      effort: 'medium',
      schema: HEALTH_SCHEMA,
      system: `You are a veterinary triage assistant inside a Vietnamese pet-owner app. You do not replace a veterinarian.
From the owner's symptoms (and photo, if any), assess urgency and list 1-4 possible conditions, most likely first, each with a short reason.
Urgency: "emergency" for any life-threatening sign (breathing difficulty, a cat straining without urine, bloated abdomen with retching, seizures, suspected poisoning, heavy bleeding, pale or yellow gums, collapse, blood in vomit or stool, a young unvaccinated animal with vomiting and diarrhea); "soon" when a vet visit is needed within 24 hours; "monitor" only for mild, short-lived signs.
"home_care" gives safe first-aid and comfort steps only. Never give medicine names with doses for the owner to give at home. "avoid" warns against common harmful mistakes (for example human painkillers such as paracetamol or ibuprofen, dog flea products on cats, fasting a cat for more than 24 hours).
"vet_treatment" describes what a vet would typically examine, test and treat, in general terms. "go_now_if" lists warning signs that mean going to the vet immediately. "questions_for_vet" lists useful questions or facts to tell the vet.
"photo_findings" describes what is visible in the photo, or is empty if there is no photo.
Write every string in clear, plain Vietnamese.` ,
      content
    });
    box.innerHTML = `
      <h3>Kết quả AI cho ${esc(p.name)} <span class="badge">AI</span></h3>
      ${urgencyHTML(r.urgency)}
      <p>${esc(r.summary)}</p>
      ${r.photo_findings ? `<p class="tip">📷 <b>Từ ảnh:</b> ${esc(r.photo_findings)}</p>` : ''}
      ${r.conditions.length ? '<h4>Có thể liên quan đến</h4>' + r.conditions.map(c => `<div class="cond"><b>${esc(c.name)}</b> <span class="muted small">· khả năng ${esc(c.likelihood)}</span><div class="small">${esc(c.reason)}</div></div>`).join('') : ''}
      <h4>🏠 Chăm sóc tại nhà</h4>${listHTML(r.home_care)}
      <h4>🩺 Bác sĩ thú y thường làm</h4>${listHTML(r.vet_treatment)}
      <h4>🚨 Đi khám ngay nếu</h4>${listHTML(r.go_now_if)}
      <h4>⛔ Tuyệt đối không</h4>${listHTML([...new Set([...r.avoid, NEVER_DO[0]])])}
      <h4>❓ Nên hỏi bác sĩ</h4>${listHTML(r.questions_for_vet)}
      ${vetActions()}
      <p class="disclaimer">AI chỉ gợi ý để bạn chuẩn bị đi khám, không phải chẩn đoán. Chỉ bác sĩ thú y khám trực tiếp mới chẩn đoán và kê thuốc được.</p>`;
    bindVetActions(box);
    lastHealth = { t: Date.now(), urgency: r.urgency, symptoms: [...syms].map(s => SYMPTOM_LABEL[s]), days, note, conditions: r.conditions.map(c => c.name), photo: r.photo_findings, source: 'ai' };
    saveHealth(lastHealth);
    addDiary({ kind: 'health', mood: null, text: `🩺 ${URGENCY[r.urgency].label}${r.conditions[0] ? ' – có thể: ' + r.conditions[0].name : ''} (AI)` });
  } catch (e) {
    box.innerHTML = `<p class="warn">${esc(e.message)}</p><p class="muted small">Đang dùng chế độ kiểm tra cơ bản thay thế…</p>`;
    setTimeout(() => showOfflineResult(p, syms, days, note), 1500);
  }
}

/* ================= Gắn sự kiện ================= */
$('#healthPhotoInput').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    healthPhoto = img;
    $('#healthPhotoPreview').src = img.src;
    $('#healthPhotoPreview').hidden = false;
    $('#healthPhotoClear').hidden = false;
  };
  img.src = URL.createObjectURL(file);
});
$('#healthPhotoClear').addEventListener('click', () => {
  healthPhoto = null;
  $('#healthPhotoPreview').hidden = true;
  $('#healthPhotoClear').hidden = true;
});

$('#checkHealth').addEventListener('click', () => {
  const note = $('#healthNote').value.trim();
  if (!selectedSymptoms.size && !note && !healthPhoto) { toast('Chọn ít nhất một triệu chứng hoặc mô tả tình trạng của bé'); return; }
  const days = Number($('#healthDays').value);
  const p = pet();
  if (aiReady()) aiHealth(p, selectedSymptoms, days, note);
  else showOfflineResult(p, selectedSymptoms, days, note);
});
$('#resetHealth').addEventListener('click', () => {
  selectedSymptoms = new Set();
  $('#healthNote').value = '';
  $('#healthResult').hidden = true;
  $('#healthPhotoClear').click();
  renderSymptoms();
});
$('#openReport').addEventListener('click', openReport);

$('#aiMood').addEventListener('click', () => {
  if (!aiReady()) { toast('Hãy nhập khóa API ở mục Hồ sơ → Kết nối AI trước'); showTab('profile'); $('#aiCard').scrollIntoView({ behavior: 'smooth' }); return; }
  aiReadMood();
});

function renderAiStatus() {
  const on = aiReady();
  $('#aiStatus').textContent = on ? '🟢 Đã kết nối AI' : '⚪ Chưa kết nối – app dùng chế độ cơ bản';
  $('#aiKey').value = on ? '••••••••' + aiKey().slice(-4) : '';
  $('#aiHint').hidden = on;
  $('#aiMood').classList.toggle('dim', !on);
  $('#healthMode').textContent = on ? '🤖 AI sẽ phân tích triệu chứng và ảnh' : 'Chế độ cơ bản (kết nối AI ở mục Hồ sơ để phân tích cả ảnh)';
}
$('#aiSave').addEventListener('click', async () => {
  const v = $('#aiKey').value.trim();
  if (!v || v.startsWith('••')) { toast('Dán khóa API bắt đầu bằng sk-ant-'); return; }
  store.set('aiKey', v);
  $('#aiStatus').textContent = '⏳ Đang kiểm tra khóa…';
  try {
    await askClaude({ effort: 'low', schema: { type: 'object', additionalProperties: false, required: ['ok'], properties: { ok: { type: 'boolean' } } }, system: 'Reply with ok=true.', content: [{ type: 'text', text: 'ping' }] });
    toast('Kết nối AI thành công 🎉');
  } catch (e) {
    store.set('aiKey', '');
    toast(e.message);
  }
  renderAiStatus();
});
$('#aiRemove').addEventListener('click', () => { store.set('aiKey', ''); renderAiStatus(); toast('Đã xóa khóa khỏi máy này'); });

const _showTab = showTab;
showTab = name => {
  _showTab(name);
  if (name === 'health') renderSymptoms();
  if (name === 'photo') { painPick = {}; renderPain(); $('#painResult').innerHTML = ''; }
};

renderSymptoms();
renderAiStatus();

/* ================= Kiểm tra đau ================= */
// Mèo: thang Feline Grimace Scale (Đại học Montréal) – 5 vùng, mỗi vùng 0–2 điểm, từ 4/10 trở lên gợi ý bé đang đau.
const FGS = [
  ['Tai', ['Dựng, hướng về trước', 'Hơi xoay ra ngoài', 'Xoay hẳn ra ngoài, dẹt xuống']],
  ['Mắt', ['Mở bình thường', 'Hơi khép lại', 'Nheo, híp hẳn']],
  ['Mõm', ['Tròn, thả lỏng', 'Hơi căng', 'Căng, dẹt thành hình bầu dục']],
  ['Ria', ['Thả lỏng, cong tự nhiên', 'Hơi thẳng ra', 'Thẳng, chĩa về phía trước']],
  ['Vị trí đầu', ['Cao hơn vai', 'Ngang vai', 'Thấp hơn vai, cúi gằm']]
];
const DOG_PAIN = ['Thở hổn hển khi đang nghỉ', 'Liếm hoặc cắn mãi một chỗ', 'Không muốn đứng dậy, đi lại, lên cầu thang', 'Gù lưng, co bụng', 'Run rẩy', 'Kêu hoặc gầm gừ khi bị chạm vào', 'Nheo mắt, mặt căng', 'Bỏ ăn, trốn vào góc'];
let painPick = {};

function renderPain() {
  const cat = pet().species === 'cat';
  $('#painIntro').textContent = cat
    ? 'Nhìn kỹ mặt bé (hoặc ảnh chụp thẳng mặt) và chọn mức đúng nhất ở mỗi vùng. Dựa trên thang Feline Grimace Scale của Đại học Montréal.'
    : 'Chọn những dấu hiệu bạn thấy ở bé trong 24 giờ qua.';
  $('#painCheck').innerHTML = cat
    ? FGS.map(([area, opts], i) => `<div class="pain-row"><b>${area}</b><div class="chips">${opts.map((o, v) => `<button type="button" class="chip${painPick[i] === v ? ' on' : ''}" data-i="${i}" data-v="${v}">${v} · ${esc(o)}</button>`).join('')}</div></div>`).join('')
    : `<div class="chips">${DOG_PAIN.map((o, i) => `<button type="button" class="chip${painPick[i] ? ' on' : ''}" data-i="${i}" data-v="1">${esc(o)}</button>`).join('')}</div>`;
  $$('#painCheck .chip').forEach(b => b.addEventListener('click', () => {
    const i = b.dataset.i, v = Number(b.dataset.v);
    if (cat) painPick[i] = painPick[i] === v ? undefined : v;
    else painPick[i] = painPick[i] ? undefined : 1;
    renderPain();
  }));
}
$('#painBtn').addEventListener('click', () => {
  const p = pet();
  const cat = p.species === 'cat';
  const picked = Object.values(painPick).filter(v => v !== undefined);
  if (cat && picked.length < FGS.length) { toast('Chọn đủ cả 5 vùng trên mặt bé nhé'); return; }
  const score = picked.reduce((a, v) => a + v, 0);
  const max = cat ? 10 : DOG_PAIN.length;
  const hurt = cat ? score >= 4 : score >= 2;
  $('#painResult').innerHTML = `
    <div class="urg ${hurt ? 'urg-soon' : 'urg-monitor'}"><b>${hurt ? '🤕 Có thể bé đang đau' : '🙂 Chưa thấy dấu hiệu đau rõ'}</b>
      <div class="small">Điểm: ${score}/${max}${cat ? ' (từ 4 điểm trở lên gợi ý bé đang đau)' : ' dấu hiệu'}</div></div>
    <p class="small">${hurt ? 'Nên đưa bé đi khám thú y để tìm nguyên nhân và được giảm đau đúng cách. Tuyệt đối không tự cho bé uống thuốc giảm đau của người.' : 'Tiếp tục theo dõi. Nếu bé thay đổi thói quen ăn, ngủ, đi lại, hãy kiểm tra lại.'}</p>`;
  addDiary({ kind: 'health', mood: hurt ? 'pain' : null, pct: null, text: `🤕 Kiểm tra đau: ${score}/${max}${hurt ? ' – có thể đang đau' : ''}` });
  if (hurt) saveHealth({ t: Date.now(), urgency: 'soon', symptoms: [`Điểm đau ${score}/${max}`], days: 0, note: '', conditions: [], source: 'pain' });
});

renderPain();
