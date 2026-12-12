/* Ba tour trải nghiệm ở Hải Hậu và Eco host Trực Thắng (nạp 12/12/2026, trước tours.js).
 *
 * NGUỒN SỐ LIỆU THẬT: bộ «Thư hợp tác.pdf» (thư xác nhận 03, phiếu thông tin 02, phiếu ghi giá thật 09, biên bản buổi thử M1/M2) của đội,
 * ký ngày 06/12/2026 và 08/12/2026. Giá Eco host Trực Thắng đọc từ Phiếu ghi giá thật ngày 06/12/2026 (người báo giá: chủ cơ sở):
 *   ăn sáng 80.000; ăn trưa 250.000; ăn tối 250.000; xe đạp 50.000; làm nem nắm 70.000; nghe hát chèo, hát văn 100.000;
 *   ngủ phòng đôi 2 người 400.000 đ/người/đêm; tổng trọn gói 1.200.000 đ/người/ngày (cộng đủ khớp).
 * Hai buổi thử thật: 06/12/2026 18h–21h, 5 khách; 08/12/2026 8h–9h, 15 khách (cả hai đặt qua ứng dụng, cơ sở thu giá thử nghiệm giảm).
 *
 * CHƯA ĐO: tọa độ (lat, lng) của các điểm dưới đây là ƯỚC CHỪNG quanh tâm huyện Hải Hậu cũ (Wikipedia: 20,123 B; 106,272 Đ), có gps:false.
 * Đội phải đo bằng GPS khi đến nơi; Heri ghi «ước chừng» ở mọi quãng đường tính từ các điểm này. Không dùng làm số đo chính thức.
 * Giá các làng nghề (cost) là GIÁ MINH HỌA vì chưa có phiếu giá của từng làng; chỉ Eco host Trực Thắng có giá thật.
 * Sức chứa (group) là ĐỀ XUẤT của đội, chưa có xác nhận của cơ sở (phiếu thông tin để trống ô «số khách tối đa mỗi lần»).
 */
(function (global) {
  'use strict';

  const TT = 'Eco host Trực Thắng';
  const NGUON_TT = 'Phiếu ghi giá thật tại cơ sở, ngày 06/12/2026 (' + TT + ')';

  global.HERITAGE_HH = [
    { id: 'hh-truc-thang', name: TT + ' (Xóm 4, thôn Quyết Thắng, xã Minh Thái)', short: TT, region: 'nam-dinh', themes: ['lang-nghe'],
      lat: 20.27, lng: 106.29, gps: false, cost: 170000,
      blurb: 'Homestay đối tác của EcoHeritage: khách ở lại một đêm, làm nem nắm, nghe hát chèo và hát văn, đạp xe quanh làng. Đã ký thư xác nhận hợp tác ngày 06/12/2026.',
      scene: { sky: 'day', terrain: 'flat', ground: 'paddy', seed: 31, landmarks: [
        { kind: 'house', x: 0.5, s: 1.1, label: 'Nhà chủ cơ sở', text: 'Nơi khách nhận phòng, ăn cơm cùng gia đình và học làm nem nắm.' },
        { kind: 'tree', x: 0.2, s: 0.9, label: 'Sân vườn', text: 'Sân vườn thôn quê, nơi diễn ra buổi nghe hát chèo, hát văn buổi tối.' }] } },
    { id: 'hh-dong-cuong', name: 'Làng bánh nhãn Đông Cường (Hải Hậu)', short: 'Bánh nhãn Đông Cường', region: 'nam-dinh', themes: ['lang-nghe'],
      lat: 20.105, lng: 106.25, gps: false, cost: 100000, img: 'assets/bia-video/banh-nhan.webp', imgLabel: 'Khung hình video học sinh quay',
      blurb: 'Xem bột nếp trộn trứng, viên tròn, chiên và áo đường thành bánh nhãn, món quà quê của Hải Hậu.',
      scene: { sky: 'day', terrain: 'flat', ground: 'land', seed: 41, landmarks: [{ kind: 'house', x: 0.5, s: 1, label: 'Nhà làm bánh', text: 'Bánh nhãn làm thủ công từng viên.' }] } },
    { id: 'hh-giap-nam', name: 'Nghề xe đay Giáp Nam (Hải Hậu)', short: 'Xe đay Giáp Nam', region: 'nam-dinh', themes: ['lang-nghe'],
      lat: 20.12, lng: 106.265, gps: false, cost: 50000, img: 'assets/bia-video/xe-day.webp', imgLabel: 'Khung hình video học sinh quay',
      blurb: 'Sợi đay được ngâm, phơi, tuốt vỏ rồi xe thành dây, nguyên liệu cho chiếu cói và đồ thủ công.',
      scene: { sky: 'day', terrain: 'flat', ground: 'land', seed: 42, landmarks: [{ kind: 'house', x: 0.5, s: 1, label: 'Sân phơi đay', text: 'Sợi đay phơi khô rồi xe thành dây.' }] } },
    { id: 'hh-an-dao', name: 'Làng dệt chiếu cói An Đạo (Hải Hậu)', short: 'Dệt chiếu An Đạo', region: 'nam-dinh', themes: ['lang-nghe'],
      lat: 20.15, lng: 106.29, gps: false, cost: 60000, img: 'assets/bia-video/det-chieu.webp', imgLabel: 'Khung hình video học sinh quay',
      blurb: 'Chiếu cói dệt tay từ sợi cói tròn, săn và sợi đay xe nhỏ của Giáp Nam; mỗi người một ngày dệt được 1,5–2 lá chiếu.',
      scene: { sky: 'day', terrain: 'flat', ground: 'paddy', seed: 43, landmarks: [{ kind: 'loom', x: 0.5, s: 1, label: 'Khung dệt chiếu', text: 'Dệt chiếu bằng tay trên khung.' }] } },
    { id: 'hh-hai-dong', name: 'Ruộng muối Hải Đông (Hải Hậu)', short: 'Làm muối Hải Đông', region: 'nam-dinh', themes: ['lang-nghe', 'thien-nhien'],
      lat: 20.075, lng: 106.305, gps: false, cost: 50000, img: 'assets/bia-video/lam-muoi.webp', imgLabel: 'Khung hình video học sinh quay',
      blurb: 'Muối làm thủ công nhờ nắng và gió biển: nước biển dẫn vào ruộng cát, bốc hơi một đến hai ngày thành hạt muối trắng (đẹp nhất vào mùa nắng).',
      scene: { sky: 'day', terrain: 'flat', ground: 'salt', seed: 44, landmarks: [{ kind: 'house', x: 0.5, s: 1, label: 'Chòi muối', text: 'Muối gom vào kho khô thoáng.' }] } }
  ];

  /* Dòng giá mỗi người. src: 'that' = giá thật của cơ sở; 'minh-hoa' = giá giả định của đội, chưa có phiếu giá */
  const GIA_TT = [
    { key: 'site', label: 'Trải nghiệm (làm nem nắm 70.000, nghe hát chèo và hát văn 100.000)', per: 170000, src: 'that', nguon: NGUON_TT },
    { key: 'meal', label: 'Ăn uống (sáng 80.000, trưa 250.000, tối 250.000)', per: 580000, src: 'that', nguon: NGUON_TT },
    { key: 'lodging', label: 'Ngủ 1 đêm (phòng đôi, 2 người)', per: 400000, src: 'that', nguon: NGUON_TT },
    { key: 'bike', label: 'Thuê xe đạp', per: 50000, src: 'that', nguon: NGUON_TT }
  ];
  const COMMON = { days: 1, nights: 1, dur: '1 ngày 1 đêm', region: 'nam-dinh', themes: ['lang-nghe'], stops: ['hh-truc-thang'], noTrain: true, accessKm: 110,
    tags: ['hat-cheo', 'nem-nam', 'homestay', 'am-thuc', 'nong-thon', 'trai-nghiem', 'truc-thang', 'vung-hai-hau'] };

  global.HH_TOURS = [
    Object.assign({}, COMMON, {
      id: 'hh-truc-thang-5', name: 'Nem nắm và hát chèo, nhóm nhỏ 5 khách', group: { min: 2, max: 8, typical: 5 },
      tagline: 'Một ngày một đêm ở ' + TT + ': ăn cơm cùng chủ nhà, tự tay làm nem nắm, nghe hát chèo và hát văn',
      highlights: ['Ở lại homestay một đêm, ăn ba bữa với chủ nhà', 'Tự tay làm nem nắm, gói và nếm tại chỗ', 'Nghe hát chèo, hát văn ngay trong sân nhà', 'Đạp xe quanh thôn Quyết Thắng'],
      daChay: 'Đã chạy thử thật ngày 06/12/2026 với 5 khách (18h–21h), cả 5 khách đặt chỗ qua ứng dụng.',
      program: [
        { t: '16:30', x: 'Đón khách, nhận phòng, uống trà làm quen chủ nhà', loai: 'de-xuat' },
        { t: '17:15', x: 'Đạp xe quanh thôn (xe đạp thuê trong giá)', loai: 'de-xuat' },
        { t: '18:00', x: 'Ăn tối cùng gia đình', loai: 'de-xuat' },
        { t: '19:00', x: 'Làm nem nắm cùng chủ nhà', loai: 'da-chay' },
        { t: '20:00', x: 'Nghe hát chèo, hát văn đến khoảng 21:00', loai: 'da-chay' },
        { t: 'Hôm sau', x: 'Ăn sáng, trả phòng; trưa ăn cơm nếu ở lại thêm', loai: 'de-xuat' }],
      real: { noGroupDisc: true, lines: GIA_TT, nguon: NGUON_TT } }),
    Object.assign({}, COMMON, {
      id: 'hh-truc-thang-15', name: 'Đoàn 15 khách, ba trạm luân phiên', group: { min: 10, max: 20, typical: 15 },
      tagline: 'Đoàn đông ở ' + TT + ': chia ba nhóm, luân phiên làm nem nắm, nghe hát chèo, nghe hát văn',
      highlights: ['Chia đoàn thành ba nhóm nhỏ, luân phiên ba trạm trải nghiệm', 'Mỗi nhóm làm nem nắm cùng một người hướng dẫn của cơ sở', 'Hợp đoàn bạn bè, câu lạc bộ, lớp học, hội ảnh', 'Ăn ba bữa và ngủ lại một đêm tại cơ sở'],
      daChay: 'Đã chạy thử thật ngày 08/12/2026 với 15 khách (8h–9h, một đoàn hội nhiếp ảnh ở Hà Nội), cả 15 khách đặt chỗ qua ứng dụng.',
      program: [
        { t: '07:30', x: 'Đón đoàn, ăn sáng', loai: 'de-xuat' },
        { t: '08:00', x: 'Chia 3 nhóm (khoảng 5 người): làm nem nắm, nghe hát chèo, nghe hát văn', loai: 'da-chay' },
        { t: '08:30', x: 'Đổi trạm lần một (đề xuất mỗi trạm 25–30 phút; buổi thật chỉ chạy trong 1 giờ)', loai: 'de-xuat' },
        { t: '09:30', x: 'Đổi trạm lần hai, rồi chụp ảnh, đạp xe quanh thôn', loai: 'de-xuat' },
        { t: '12:00', x: 'Ăn trưa cả đoàn', loai: 'de-xuat' },
        { t: 'Tối', x: 'Ăn tối, ngủ lại (xếp phòng đôi); sáng hôm sau ăn sáng, trả phòng', loai: 'de-xuat' }],
      real: { noGroupDisc: true, lines: GIA_TT, nguon: NGUON_TT } }),
    { id: 'hh-lang-nghe-hai-hau', name: 'Một ngày làng nghề Hải Hậu', days: 1, nights: 0, dur: '1 ngày', region: 'nam-dinh', themes: ['lang-nghe'],
      stops: ['hh-dong-cuong', 'hh-giap-nam', 'hh-an-dao', 'hh-hai-dong'], noTrain: true, accessKm: 125, group: { min: 2, max: 20, typical: 8 },
      tags: ['hai-hau', 'vung-hai-hau', 'ban-nhan', 'chieu-coi', 'muoi', 'nong-thon', 'trai-nghiem'],
      tagline: 'Bốn làng nghề Hải Hậu trong một ngày: bánh nhãn, xe đay, dệt chiếu cói, ruộng muối',
      highlights: ['Xem làm bánh nhãn ở Đông Cường, mua quà tại cơ sở bán bánh nhãn, kẹo lạc', 'Xem xe đay ở Giáp Nam, dệt chiếu cói ở An Đạo', 'Ra ruộng muối Hải Đông (đẹp nhất vào mùa nắng)', 'Video do học sinh quay ở từng làng có trong mục Làng nghề'],
      daChay: 'Các làng đội đã đến quay video thực địa. Chưa có phiếu giá của từng làng nên giá tour này là giá minh họa; tọa độ điểm dừng là ước chừng.',
      program: [
        { t: 'Sáng', x: 'Đông Cường: xem làm bánh nhãn, kẹo lạc', loai: 'de-xuat' },
        { t: 'Gần trưa', x: 'Giáp Nam: xem xe đay; An Đạo: xem dệt chiếu cói', loai: 'de-xuat' },
        { t: 'Chiều', x: 'Hải Đông: thăm ruộng muối, xem thu muối nếu gặp nắng', loai: 'de-xuat' }],
      nguonGia: 'Chưa có phiếu giá của các làng nghề: toàn bộ giá là giá minh họa' }
  ];
})(window);
