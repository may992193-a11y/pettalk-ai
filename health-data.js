'use strict';
/* Dữ liệu tham khảo về bệnh thường gặp ở chó mèo.
   Chỉ để gợi ý, không thay thế chẩn đoán của bác sĩ thú y. */

// red: dấu hiệu nguy hiểm, cần đi cấp cứu; sp: chỉ áp dụng cho một loài
const SYMPTOM_GROUPS = [
  { label: '🍽️ Tiêu hóa', items: [
    ['vomit', 'Nôn'],
    ['diarrhea', 'Tiêu chảy'],
    ['blood_stool', 'Phân có máu / phân đen', { red: true }],
    ['anorexia', 'Bỏ ăn / ăn ít'],
    ['constipation', 'Táo bón, rặn khó'],
    ['worms_seen', 'Thấy giun trong phân hoặc chất nôn'],
    ['bloated', 'Bụng chướng căng đột ngột', { red: true }],
    ['dry_heave', 'Nôn khan (muốn nôn mà không ra)'],
    ['hairball', 'Nôn ra búi lông', { sp: 'cat' }],
    ['scoot', 'Lê mông xuống đất']
  ] },
  { label: '👄 Miệng', items: [
    ['drool', 'Chảy nhiều nước dãi'],
    ['bad_breath', 'Hôi miệng'],
    ['chew_pain', 'Khó nhai, rơi thức ăn'],
    ['mouth_ulcer', 'Loét miệng, lưỡi', { sp: 'cat' }]
  ] },
  { label: '🫁 Hô hấp', items: [
    ['cough', 'Ho'],
    ['sneeze', 'Hắt hơi'],
    ['nasal', 'Chảy nước mũi'],
    ['breath_hard', 'Khó thở, thở bằng miệng (mèo)', { red: true }],
    ['pant_heavy', 'Thở hổn hển dữ dội']
  ] },
  { label: '👁️ Mắt & tai', items: [
    ['eye_discharge', 'Ghèn mắt, chảy nước mắt'],
    ['ear_scratch', 'Gãi tai, lắc đầu'],
    ['ear_smell', 'Tai hôi, ráy tai đen/nâu']
  ] },
  { label: '🧶 Da & lông', items: [
    ['itch', 'Ngứa, gãi nhiều'],
    ['hair_loss', 'Rụng lông từng mảng'],
    ['red_skin', 'Da đỏ, nổi mẩn, có vảy'],
    ['parasites_seen', 'Thấy ve / bọ chét trên lông']
  ] },
  { label: '💧 Tiểu tiện', items: [
    ['pee_often', 'Đi tiểu nhiều lần, mỗi lần ít'],
    ['pee_blood', 'Nước tiểu có máu'],
    ['pee_strain', 'Rặn tiểu mà không ra / chỉ nhỏ giọt', { red: true }],
    ['drink_more', 'Uống nước nhiều bất thường'],
    ['lick_genital', 'Liếm vùng kín nhiều'],
    ['pee_outside', 'Tiểu bậy ngoài khay cát', { sp: 'cat' }]
  ] },
  { label: '🦴 Vận động & thần kinh', items: [
    ['limp', 'Đi khập khiễng'],
    ['pain_touch', 'Đau, kêu khi bị chạm vào'],
    ['stiff', 'Khó đứng dậy, cứng khớp'],
    ['wobble', 'Đi loạng choạng'],
    ['tremor', 'Run rẩy'],
    ['seizure', 'Co giật', { red: true }]
  ] },
  { label: '🌡️ Toàn thân', items: [
    ['fever', 'Sốt (người nóng hầm hập)'],
    ['lethargy', 'Li bì, mệt, nằm nhiều'],
    ['weight_loss', 'Sụt cân, gầy đi'],
    ['big_belly', 'Bụng to dần lên'],
    ['pale_gums', 'Nướu nhợt trắng hoặc vàng', { red: true }],
    ['restless', 'Bồn chồn, đi lại không yên'],
    ['hide', 'Trốn tránh, kêu rên']
  ] },
  { label: '⚠️ Tình huống', items: [
    ['hot_env', 'Vừa ở nơi nóng, phơi nắng, trong xe kín'],
    ['ate_toxic', 'Nghi ăn phải thứ độc (thuốc, bả chuột, sô-cô-la, hoa ly…)', { red: true }],
    ['aggressive', 'Đổi tính đột ngột, cắn bậy, sợ nước', { red: true }]
  ] }
];

// need: phải có ít nhất một dấu hiệu này thì mới xét bệnh
// boost: hệ số theo hồ sơ (young, senior, vacc, unvacc, small, large, male, female)
const CONDITIONS = [
  {
    id: 'parvo', sp: ['dog'], name: 'Parvovirus (Parvo)', urgency: 'emergency',
    sym: { vomit: 3, diarrhea: 3, blood_stool: 3, anorexia: 2, lethargy: 2, fever: 1 },
    need: ['vomit', 'diarrhea', 'blood_stool'],
    boost: { young: 1.4, unvacc: 1.5, vacc: 0.4 },
    about: 'Virus đường ruột rất dễ lây, nguy hiểm nhất với chó con dưới 6 tháng chưa tiêm đủ vaccine. Bé mất nước rất nhanh.',
    home: ['Đưa bé đi thú y ngay, phát hiện càng sớm tỉ lệ sống càng cao', 'Cách ly bé với chó khác, giữ ấm', 'Không ép ăn uống khi bé đang nôn liên tục', 'Khử trùng sàn, bát ăn bằng nước tẩy javel pha loãng'],
    vet: ['Truyền dịch bù nước và điện giải', 'Thuốc chống nôn, bảo vệ niêm mạc ruột', 'Kháng sinh phòng nhiễm khuẩn kế phát', 'Theo dõi, nuôi dưỡng tại phòng khám nhiều ngày'],
    prevent: ['Tiêm vaccine đủ mũi từ 6–8 tuần tuổi và nhắc lại hằng năm', 'Chưa tiêm đủ thì hạn chế cho ra nơi đông chó']
  },
  {
    id: 'distemper', sp: ['dog'], name: 'Bệnh Care (Sài sốt, Distemper)', urgency: 'soon',
    sym: { fever: 2, nasal: 2, eye_discharge: 3, cough: 2, diarrhea: 1, vomit: 1, anorexia: 1, lethargy: 1, seizure: 2, tremor: 2 },
    need: ['eye_discharge', 'nasal', 'cough', 'tremor', 'seizure'],
    boost: { young: 1.3, unvacc: 1.5, vacc: 0.4 },
    about: 'Virus lây qua đường hô hấp, tấn công hô hấp, tiêu hóa rồi thần kinh. Giai đoạn muộn bé có thể co giật, giật cơ.',
    home: ['Đưa bé đi khám sớm, cách ly với chó khác', 'Lau ghèn mắt, mũi bằng bông sạch và nước muối sinh lý', 'Giữ ấm, cho uống đủ nước'],
    vet: ['Chưa có thuốc diệt virus; bác sĩ điều trị hỗ trợ: truyền dịch, hạ sốt bằng thuốc thú y', 'Kháng sinh chống bội nhiễm đường hô hấp', 'Thuốc kiểm soát co giật nếu có biểu hiện thần kinh'],
    prevent: ['Tiêm vaccine 5 hoặc 7 bệnh (có phòng Care) đủ mũi']
  },
  {
    id: 'panleuk', sp: ['cat'], name: 'Giảm bạch cầu ở mèo (Panleukopenia)', urgency: 'emergency',
    sym: { vomit: 3, diarrhea: 3, anorexia: 2, lethargy: 2.5, fever: 1.5, blood_stool: 1.5 },
    need: ['vomit', 'diarrhea', 'blood_stool'],
    boost: { young: 1.4, unvacc: 1.5, vacc: 0.4 },
    about: 'Virus cực kỳ dễ lây và tồn tại lâu ngoài môi trường; nguy hiểm nhất với mèo con chưa tiêm phòng.',
    home: ['Đưa bé đi thú y ngay', 'Cách ly với mèo khác; khử trùng khay cát, bát ăn bằng nước tẩy javel pha loãng', 'Giữ ấm cho bé'],
    vet: ['Truyền dịch, chống nôn', 'Kháng sinh phòng bội nhiễm', 'Chăm sóc hỗ trợ tích cực tại phòng khám'],
    prevent: ['Tiêm vaccine 3 hoặc 4 bệnh cho mèo từ 8 tuần tuổi, nhắc lại hằng năm']
  },
  {
    id: 'gastro', sp: ['dog', 'cat'], name: 'Rối loạn tiêu hóa / viêm dạ dày ruột', urgency: 'routine',
    sym: { vomit: 2, diarrhea: 2, anorexia: 1, lethargy: 0.5 },
    need: ['vomit', 'diarrhea'],
    about: 'Hay gặp khi bé ăn bậy, đổi thức ăn đột ngột hoặc ăn đồ nhiều dầu mỡ. Thường đỡ trong 1–2 ngày nếu bé vẫn tỉnh táo.',
    home: ['Cho bé nghỉ ăn vài giờ, vẫn cho uống nước từng ít một (chó mèo con không được nhịn ăn lâu)', 'Sau đó cho ăn nhạt, dễ tiêu (cơm trắng + thịt gà luộc bỏ da) chia nhiều bữa nhỏ', 'Chuyển dần về thức ăn cũ trong 3–5 ngày', 'Đi khám nếu nôn hoặc tiêu chảy quá 24 giờ, có máu, hoặc bé li bì'],
    vet: ['Khám, có thể xét nghiệm phân', 'Thuốc chống nôn, men tiêu hóa, bù nước nếu cần'],
    prevent: ['Đổi thức ăn từ từ trong khoảng 7 ngày', 'Không cho ăn xương nhỏ, đồ chiên, đồ thừa nhiều gia vị', 'Để thùng rác có nắp']
  },
  {
    id: 'worms', sp: ['dog', 'cat'], name: 'Giun sán đường ruột', urgency: 'routine',
    sym: { worms_seen: 4, scoot: 2, diarrhea: 1.5, weight_loss: 1.5, big_belly: 1.5, vomit: 0.5 },
    need: ['worms_seen', 'scoot', 'big_belly', 'weight_loss', 'diarrhea'],
    boost: { young: 1.3 },
    about: 'Rất phổ biến, nhất là ở chó mèo con. Bé có thể gầy, bụng ỏng, lông xơ; một số loại giun lây sang người.',
    home: ['Dọn phân sạch sẽ hằng ngày', 'Rửa tay sau khi dọn phân, nhắc trẻ nhỏ rửa tay sau khi chơi với bé', 'Trị bọ chét cùng lúc vì bọ chét truyền sán dây'],
    vet: ['Thuốc tẩy giun đúng loài, liều theo cân nặng', 'Có thể cần nhắc lại sau 2–3 tuần'],
    prevent: ['Con non tẩy giun định kỳ theo lịch bác sĩ; trưởng thành khoảng 3 tháng/lần']
  },
  {
    id: 'kennel', sp: ['dog'], name: 'Ho cũi chó (viêm khí phế quản truyền nhiễm)', urgency: 'soon',
    sym: { cough: 4, nasal: 1.5, sneeze: 1, fever: 0.5 },
    need: ['cough'],
    about: 'Ho khan từng tràng như bị hóc xương, hay gặp sau khi gửi trọ, đi spa, tiếp xúc nhiều chó. Đa số nhẹ nhưng có thể chuyển thành viêm phổi.',
    home: ['Cho bé nghỉ ngơi, tránh vận động mạnh', 'Dùng yếm thay vòng cổ để không đè vào cổ họng', 'Giữ không khí sạch, tránh khói thuốc', 'Đi khám ngay nếu bé sốt, bỏ ăn hoặc khó thở'],
    vet: ['Thuốc giảm ho; kháng sinh nếu có nhiễm khuẩn', 'Chụp X-quang nếu nghi viêm phổi'],
    prevent: ['Vaccine phòng ho cũi chó nếu bé hay tiếp xúc chó khác']
  },
  {
    id: 'uri', sp: ['cat'], name: 'Viêm đường hô hấp trên ("cúm mèo")', urgency: 'soon',
    sym: { sneeze: 3, nasal: 3, eye_discharge: 2.5, mouth_ulcer: 2, fever: 1, anorexia: 1, drool: 0.5 },
    need: ['sneeze', 'nasal', 'eye_discharge', 'mouth_ulcer'],
    boost: { young: 1.2, unvacc: 1.3 },
    about: 'Do herpesvirus, calicivirus hoặc vi khuẩn. Mèo nghẹt mũi không ngửi thấy mùi nên rất dễ bỏ ăn.',
    home: ['Lau mũi, mắt bằng bông và nước muối sinh lý', 'Hâm ấm thức ăn ướt cho thơm để bé chịu ăn', 'Cho bé ngồi trong phòng tắm có hơi nước ấm vài phút để dễ thở', 'Đi khám ngay nếu bé bỏ ăn quá 24 giờ hoặc thở bằng miệng'],
    vet: ['Kháng sinh nếu có nhiễm khuẩn, thuốc nhỏ mắt', 'Truyền dịch, thuốc kích thích ăn nếu bé bỏ ăn'],
    prevent: ['Tiêm vaccine 3 bệnh', 'Cách ly mèo mới về 1–2 tuần, giảm stress']
  },
  {
    id: 'skin', sp: ['dog', 'cat'], name: 'Viêm da, dị ứng hoặc nấm da', urgency: 'routine',
    sym: { itch: 3, hair_loss: 2, red_skin: 3 },
    need: ['itch', 'hair_loss', 'red_skin'],
    about: 'Có thể do dị ứng thức ăn, môi trường, nấm hoặc vi khuẩn. Nấm da có thể lây sang người, nhất là trẻ nhỏ.',
    home: ['Giữ da lông khô thoáng, vệ sinh chỗ nằm', 'Đeo vòng chống liếm nếu bé gãi đến trầy da', 'Không tự bôi thuốc của người (nhiều loại độc khi bé liếm)', 'Rửa tay sau khi chạm vùng da bệnh'],
    vet: ['Cạo da, soi nấm để tìm đúng nguyên nhân', 'Thuốc bôi hoặc sữa tắm trị nấm/kháng khuẩn, thuốc chống ngứa thú y', 'Thử chế độ ăn loại trừ nếu nghi dị ứng thức ăn'],
    prevent: ['Tắm vừa phải bằng sữa tắm cho thú cưng', 'Chải lông thường xuyên']
  },
  {
    id: 'parasites', sp: ['dog', 'cat'], name: 'Ve, bọ chét, ghẻ', urgency: 'routine',
    sym: { parasites_seen: 4, itch: 2.5, hair_loss: 1, red_skin: 1, pale_gums: 1 },
    need: ['parasites_seen', 'itch'],
    about: 'Ký sinh trùng ngoài da gây ngứa, rụng lông. Ve có thể truyền bệnh máu (sốt, li bì, nướu nhợt), khi đó phải đi khám ngay.',
    home: ['Gỡ ve bằng nhíp sát chân ve, kéo thẳng ra, không bóp thân ve', 'Giặt đệm, chăn của bé bằng nước nóng, hút bụi nhà', 'Trị cho tất cả thú cưng trong nhà cùng lúc', 'Với mèo: tuyệt đối không dùng thuốc trị ve của chó (có thể chứa permethrin rất độc với mèo)'],
    vet: ['Thuốc nhỏ gáy, viên nhai hoặc vòng cổ trị ve bọ chét đúng loài và cân nặng', 'Xét nghiệm máu nếu nghi bệnh do ve truyền'],
    prevent: ['Phòng ve bọ chét định kỳ hằng tháng', 'Kiểm tra lông sau khi đi dạo bãi cỏ']
  },
  {
    id: 'ear', sp: ['dog', 'cat'], name: 'Viêm tai / ve tai', urgency: 'routine',
    sym: { ear_scratch: 3, ear_smell: 3, pain_touch: 0.5 },
    need: ['ear_scratch', 'ear_smell'],
    about: 'Do nấm, vi khuẩn hoặc ve tai (rất hay gặp ở mèo: ráy đen như bã cà phê).',
    home: ['Không ngoáy sâu bằng tăm bông', 'Không tự nhỏ thuốc khi chưa biết màng nhĩ còn nguyên', 'Đi khám sớm nếu bé nghiêng đầu, mất thăng bằng'],
    vet: ['Soi tai, soi ráy tai tìm nấm hoặc ve', 'Dung dịch vệ sinh tai và thuốc nhỏ tai phù hợp'],
    prevent: ['Vệ sinh tai 1–2 tuần/lần bằng dung dịch chuyên dùng', 'Lau khô tai sau khi tắm']
  },
  {
    id: 'poison', sp: ['dog', 'cat'], name: 'Ngộ độc', urgency: 'emergency',
    sym: { ate_toxic: 5, drool: 2, tremor: 2, seizure: 2, vomit: 1.5, wobble: 1.5, diarrhea: 1, breath_hard: 1 },
    need: ['ate_toxic', 'tremor', 'seizure', 'drool'],
    about: 'Hay gặp: sô-cô-la, nho/nho khô, hành tỏi, kẹo có xylitol, bả chuột, thuốc của người; với mèo thêm hoa ly và thuốc trị ve của chó.',
    home: ['Đưa bé đi cấp cứu ngay, mang theo bao bì hoặc mẫu thứ bé đã ăn', 'Không tự gây nôn, không cho uống sữa hay dầu khi chưa có hướng dẫn của bác sĩ', 'Nếu chất độc dính trên lông: rửa bằng nước ấm và nước rửa chén loại dịu, tránh để bé liếm'],
    vet: ['Gây nôn hoặc rửa dạ dày đúng thời điểm, than hoạt tính', 'Thuốc giải độc đặc hiệu nếu có (ví dụ vitamin K1 với bả chuột chống đông)', 'Truyền dịch, theo dõi gan thận'],
    prevent: ['Cất thuốc, hóa chất, đồ ngọt xa tầm với', 'Không trồng hoa ly trong nhà có mèo']
  },
  {
    id: 'gdv', sp: ['dog'], name: 'Xoắn dạ dày (GDV)', urgency: 'emergency',
    sym: { bloated: 4, dry_heave: 4, restless: 2, drool: 1.5, breath_hard: 1, pain_touch: 1 },
    need: ['bloated', 'dry_heave'],
    boost: { large: 1.5, small: 0.4 },
    about: 'Dạ dày giãn căng rồi xoắn lại, hay gặp ở chó lớn ngực sâu, thường sau bữa ăn no rồi vận động mạnh. Có thể tử vong trong vài giờ.',
    home: ['Đi cấp cứu ngay lập tức, gọi trước cho phòng khám', 'Không cho ăn uống thêm', 'Không chờ xem có tự khỏi không'],
    vet: ['Giảm áp dạ dày, chống sốc, truyền dịch', 'Phẫu thuật tháo xoắn và cố định dạ dày'],
    prevent: ['Chia nhỏ bữa ăn, dùng bát ăn chậm', 'Không cho chạy nhảy khoảng 1 giờ trước và sau khi ăn']
  },
  {
    id: 'heat', sp: ['dog', 'cat'], name: 'Say nắng, sốc nhiệt', urgency: 'emergency',
    sym: { hot_env: 4, pant_heavy: 4, drool: 1.5, wobble: 1.5, lethargy: 1, vomit: 1, breath_hard: 1 },
    need: ['hot_env', 'pant_heavy'],
    about: 'Thân nhiệt tăng quá cao khi ở nơi nóng; chó mặt ngắn (Pug, Bulldog) và bé béo dễ bị hơn.',
    home: ['Đưa bé vào chỗ mát, quạt gió', 'Làm ướt người bé bằng nước mát (không dùng nước đá lạnh buốt), chú ý bụng, nách, bàn chân', 'Cho uống từng ít nước nếu bé còn tỉnh', 'Vẫn đi khám ngay dù bé đỡ, vì tổn thương nội tạng có thể xuất hiện muộn'],
    vet: ['Hạ nhiệt có kiểm soát, truyền dịch', 'Theo dõi đông máu, chức năng gan thận'],
    prevent: ['Không để bé trong xe đóng kín', 'Tránh dắt đi dạo buổi trưa nắng, luôn có nước sạch']
  },
  {
    id: 'joint', sp: ['dog', 'cat'], name: 'Viêm khớp hoặc chấn thương chân', urgency: 'routine',
    sym: { limp: 3, stiff: 3, pain_touch: 2 },
    need: ['limp', 'stiff', 'pain_touch'],
    boost: { senior: 1.3, large: 1.2 },
    about: 'Bé lớn tuổi hay bị thoái hóa khớp; bé trẻ hay bị bong gân, trật khớp sau khi chạy nhảy.',
    home: ['Hạn chế chạy nhảy, leo cầu thang', 'Cho nằm đệm êm, trải thảm chống trơn', 'Không tự cho uống thuốc giảm đau của người', 'Đi khám ngay nếu chân biến dạng, sưng to hoặc bé không chịu chạm chân xuống đất'],
    vet: ['Khám, chụp X-quang', 'Thuốc giảm đau, kháng viêm dành cho thú y; bổ sung khớp; vật lý trị liệu'],
    prevent: ['Giữ cân nặng hợp lý', 'Vận động đều đặn, vừa sức']
  },
  {
    id: 'dental', sp: ['dog', 'cat'], name: 'Bệnh răng miệng', urgency: 'routine',
    sym: { bad_breath: 3, chew_pain: 3, drool: 1.5, mouth_ulcer: 1 },
    need: ['bad_breath', 'chew_pain'],
    boost: { senior: 1.2 },
    about: 'Cao răng, viêm nướu, răng lung lay gây đau và hôi miệng; vi khuẩn có thể ảnh hưởng tim, thận.',
    home: ['Cho ăn mềm tạm thời nếu bé đau khi nhai', 'Tập chải răng bằng kem đánh răng cho thú cưng (không dùng kem của người)'],
    vet: ['Cạo vôi răng, xử lý răng hư dưới gây mê', 'Kháng sinh, giảm đau nếu viêm nặng'],
    prevent: ['Chải răng 2–3 lần/tuần', 'Đồ chơi, xương gặm dành cho thú cưng']
  },
  {
    id: 'uti', sp: ['dog'], name: 'Viêm đường tiết niệu / sỏi', urgency: 'soon',
    sym: { pee_often: 3, pee_blood: 3, lick_genital: 2, pee_strain: 2, drink_more: 1 },
    need: ['pee_often', 'pee_blood', 'pee_strain', 'lick_genital'],
    about: 'Vi khuẩn hoặc sỏi gây viêm bàng quang, khiến bé tiểu rắt, tiểu ra máu.',
    home: ['Cho uống nhiều nước, dắt đi tiểu thường xuyên', 'Đi cấp cứu nếu bé rặn mà không tiểu được'],
    vet: ['Xét nghiệm nước tiểu, siêu âm tìm sỏi', 'Kháng sinh theo đơn; thức ăn hòa tan sỏi nếu phù hợp'],
    prevent: ['Luôn có nước sạch', 'Không để bé nhịn tiểu lâu']
  },
  {
    id: 'ufo', sp: ['cat'], name: 'Tắc nghẽn niệu đạo', urgency: 'emergency',
    sym: { pee_strain: 5, lick_genital: 2, pee_often: 1.5, hide: 1.5, vomit: 1, pee_blood: 1 },
    need: ['pee_strain'],
    boost: { male: 1.6, female: 0.5 },
    about: 'Hay gặp ở mèo đực. Mèo không tiểu được quá 24–48 giờ có thể tử vong vì suy thận cấp.',
    home: ['Đi cấp cứu ngay, không chờ đến hôm sau', 'Không ấn bóp bụng bé'],
    vet: ['Thông tiểu giải phóng tắc nghẽn (dưới gây mê)', 'Truyền dịch, giảm đau, thức ăn chuyên cho tiết niệu'],
    prevent: ['Cho ăn thêm pate, thức ăn ướt; khuyến khích uống nước (bát rộng, máy nước)', 'Giữ khay cát sạch, giảm stress']
  },
  {
    id: 'flutd', sp: ['cat'], name: 'Viêm bàng quang ở mèo', urgency: 'soon',
    sym: { pee_often: 3, pee_blood: 3, pee_outside: 2.5, lick_genital: 1.5, pee_strain: 1 },
    need: ['pee_often', 'pee_blood', 'pee_outside'],
    about: 'Hay liên quan đến stress, uống ít nước, sỏi hoặc tinh thể trong nước tiểu.',
    home: ['Tăng lượng nước: thức ăn ướt, đặt bát nước ở nhiều chỗ', 'Giữ khay cát sạch, đặt nơi yên tĩnh', 'Theo dõi sát: nếu bé rặn mà không ra nước tiểu thì đi cấp cứu'],
    vet: ['Xét nghiệm nước tiểu, siêu âm', 'Giảm đau, thức ăn tiết niệu; kháng sinh chỉ khi có nhiễm khuẩn'],
    prevent: ['Cho uống nhiều nước, giảm stress', 'Đủ khay cát: số mèo + 1']
  },
  {
    id: 'hairball', sp: ['cat'], name: 'Búi lông', urgency: 'routine',
    sym: { hairball: 4, vomit: 1.5, dry_heave: 1.5, constipation: 1.5, anorexia: 0.5, cough: 0.5 },
    need: ['hairball', 'dry_heave', 'constipation'],
    about: 'Mèo nuốt lông khi liếm, lông vón lại trong dạ dày ruột. Thỉnh thoảng nôn búi lông là bình thường, nôn liên tục thì không.',
    home: ['Chải lông hằng ngày, nhất là mèo lông dài', 'Bổ sung gel tiêu búi lông hoặc cỏ mèo', 'Đi khám nếu bé nôn liên tục, bỏ ăn hoặc không đi ngoài quá 2 ngày (nguy cơ tắc ruột)'],
    vet: ['Thuốc nhuận tràng thú y', 'Chụp X-quang/siêu âm nếu nghi tắc ruột'],
    prevent: ['Chải lông thường xuyên', 'Thức ăn hỗ trợ tiêu búi lông']
  },
  {
    id: 'kidney', sp: ['dog', 'cat'], name: 'Bệnh thận mạn', urgency: 'soon',
    sym: { drink_more: 3, weight_loss: 2, pee_often: 1.5, vomit: 1, bad_breath: 1, anorexia: 1, lethargy: 1 },
    need: ['drink_more', 'weight_loss'],
    boost: { senior: 1.6, young: 0.4 },
    about: 'Hay gặp ở mèo và chó lớn tuổi. Phát hiện sớm qua xét nghiệm máu giúp bé sống khỏe thêm nhiều năm.',
    home: ['Luôn có nước sạch, có thể cho thêm thức ăn ướt', 'Theo dõi cân nặng hằng tuần'],
    vet: ['Xét nghiệm máu, nước tiểu, đo huyết áp', 'Thức ăn chuyên cho thận, truyền dịch, thuốc kiểm soát biến chứng'],
    prevent: ['Khám sức khỏe mỗi năm; bé trên 7 tuổi nên khám 6 tháng/lần']
  },
  {
    id: 'fip', sp: ['cat'], name: 'Viêm phúc mạc truyền nhiễm (FIP)', urgency: 'soon',
    sym: { fever: 2.5, big_belly: 3, weight_loss: 2, lethargy: 2, anorexia: 1.5, pale_gums: 1, breath_hard: 1 },
    need: ['big_belly', 'fever', 'weight_loss'],
    boost: { young: 1.3 },
    about: 'Do biến chủng coronavirus ở mèo, hay gặp ở mèo dưới 2 tuổi: sốt kéo dài không giảm, bụng to do tích dịch, gầy dần. Hiện đã có thuốc kháng virus điều trị hiệu quả theo phác đồ thú y.',
    home: ['Đi khám sớm vì bệnh tiến triển nhanh', 'Ghi lại nhiệt độ, cân nặng, lượng ăn mỗi ngày để báo bác sĩ'],
    vet: ['Siêu âm, chọc dịch, xét nghiệm máu', 'Thuốc kháng virus theo phác đồ (thường kéo dài nhiều tuần) và chăm sóc hỗ trợ'],
    prevent: ['Giữ khay cát sạch, không nuôi quá đông mèo, giảm stress']
  },
  {
    id: 'anorexia_cat', sp: ['cat'], name: 'Mèo bỏ ăn kéo dài (nguy cơ gan nhiễm mỡ)', urgency: 'soon',
    sym: { anorexia: 4, weight_loss: 1.5, lethargy: 1.5, pale_gums: 1.5, vomit: 1, hide: 1 },
    need: ['anorexia'],
    about: 'Mèo nhịn ăn hơn 2–3 ngày, nhất là mèo béo, có thể bị gan nhiễm mỡ rất nguy hiểm. Mèo bỏ ăn luôn cần được coi trọng.',
    home: ['Thử thức ăn ướt thơm, hâm ấm', 'Không nhét mạnh thức ăn vào miệng bé', 'Đi khám nếu bé bỏ ăn quá 24 giờ'],
    vet: ['Xét nghiệm máu, siêu âm gan', 'Truyền dịch, thuốc kích thích ăn, đặt ống cho ăn nếu cần'],
    prevent: ['Đổi thức ăn từ từ', 'Giữ cân nặng hợp lý']
  },
  {
    id: 'rabies', sp: ['dog', 'cat'], name: 'Nghi bệnh dại', urgency: 'emergency',
    sym: { aggressive: 5, drool: 1.5, wobble: 1, seizure: 1 },
    need: ['aggressive'],
    boost: { unvacc: 1.3, vacc: 0.5 },
    about: 'Bệnh dại lây sang người và gần như luôn gây tử vong khi đã phát bệnh. Dấu hiệu: đổi tính đột ngột, cắn bậy, sợ nước, chảy dãi, liệt hàm.',
    home: ['Không chạm tay trực tiếp, nhốt bé riêng ở nơi an toàn', 'Người bị cắn hoặc cào: rửa vết thương bằng xà phòng dưới vòi nước chảy khoảng 15 phút và đi tiêm phòng dại NGAY', 'Báo cho cơ quan thú y hoặc trạm y tế địa phương'],
    vet: ['Cách ly theo dõi theo quy định', 'Không có thuốc chữa khi đã phát bệnh'],
    prevent: ['Tiêm phòng dại cho chó mèo hằng năm']
  }
];

const URGENCY = {
  emergency: { rank: 3, label: '🚨 Cấp cứu ngay', cls: 'u-emer', text: 'Đưa bé đến thú y ngay bây giờ. Gọi trước cho phòng khám để họ chuẩn bị.' },
  soon: { rank: 2, label: '⏰ Đi khám trong 24 giờ', cls: 'u-soon', text: 'Bé cần được bác sĩ thú y khám trong hôm nay hoặc ngày mai.' },
  routine: { rank: 1, label: '🏠 Theo dõi tại nhà', cls: 'u-home', text: 'Chăm sóc tại nhà và theo dõi. Đi khám nếu không đỡ sau 2–3 ngày hoặc bé nặng hơn.' }
};

const FIRST_AID = [
  'Giữ bình tĩnh, nói nhỏ nhẹ; bé đau có thể cắn, hãy dùng khăn quấn nhẹ khi bế',
  'Cho bé vào lồng hoặc hộp có lót khăn khi di chuyển, giữ ấm (trừ khi say nắng)',
  'Co giật: không cho tay vào miệng bé, dẹp đồ cứng xung quanh, bấm giờ cơn giật',
  'Chảy máu: ép chặt bằng gạc hoặc khăn sạch lên vết thương',
  'Mang theo sổ tiêm, bao bì thứ nghi gây độc (nếu có) đến phòng khám'
];

const DRUG_WARNINGS = [
  'Paracetamol (Panadol, Efferalgan, Hapacol…) có thể gây chết mèo dù chỉ một viên, và gây hại gan ở chó',
  'Ibuprofen, aspirin, diclofenac gây loét dạ dày, suy thận ở chó mèo',
  'Thuốc trị ve bọ chét dành cho chó (có permethrin) rất độc với mèo',
  'Không dùng kem đánh răng, dầu gió, tinh dầu của người cho chó mèo',
  'Kháng sinh và thuốc thú y phải đúng loại, liều theo cân nặng, do bác sĩ chỉ định'
];

const TOXIC_FOODS = [
  ['🍫', 'Sô-cô-la, cà phê, trà'],
  ['🍇', 'Nho, nho khô (gây suy thận ở chó)'],
  ['🧅', 'Hành, tỏi, hẹ (phá hủy hồng cầu)'],
  ['🍬', 'Kẹo, bánh có xylitol (đường ăn kiêng)'],
  ['🥑', 'Bơ, hạt mắc ca'],
  ['🍺', 'Rượu bia, đồ ăn có cồn'],
  ['🦴', 'Xương gà, xương cá nấu chín (dễ hóc, thủng ruột)'],
  ['🌷', 'Hoa ly, hoa loa kèn (cực độc với mèo, kể cả phấn hoa)']
];
