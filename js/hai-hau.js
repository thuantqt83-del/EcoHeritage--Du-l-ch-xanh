/* Hai tour trải nghiệm ở Hải Hậu và Eco host Trực Thắng (nạp 12/12/2026, trước tours.js).
 *
 * 22/12/2026 (sếp dặn): GIỮ tour một ngày làng nghề Hải Hậu; BỎ hai tour «Nem nắm và hát chèo» (nhóm 5 khách, đoàn 15 khách; bản cũ nằm ở commit 275fdaf trên GitHub);
 * THÊM tour 2 ngày 1 đêm «48 giờ sống chậm và chạm di sản» có video thật (assets/video/tour-2n1d-truc-thang.mp4, 90,7 giây, đội dựng từ cảnh quay thực địa):
 * Eco host Trực Thắng → nhà thờ Hưng Nghĩa → làng kèn đồng Phạm Pháo → nhà thờ đổ Hải Lý. Chữ trong tour lấy theo lời đọc của chính video.
 * Giá chỉ có TIỀN NGỦ là giá thật (phiếu 06/12/2026); vé, ăn, đi lại là giá minh họa. Tọa độ ba điểm mới ước chừng cho quãng Trực Thắng – Hưng Nghĩa khoảng 7 km như video nói.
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
    { id: 'hh-truc-thang', name: TT + ' (Xóm 4, thôn Quyết Thắng, xã Minh Thái)', short: TT, region: 'nam-dinh', themes: ['thien-nhien'],
      lat: 20.27, lng: 106.29, gps: false, cost: 0, img: 'assets/bia-video/truc-thang.webp', imgLabel: 'Khung hình video của đội',
      blurb: 'Homestay đối tác của Heritage Go: khu nhà gạch đỏ, vườn cây và ao cá yên bình, khách ở lại một đêm để nạp năng lượng. Đã ký thư xác nhận hợp tác ngày 06/12/2026.',
      scene: { sky: 'day', terrain: 'flat', ground: 'paddy', seed: 31, landmarks: [
        { kind: 'house', x: 0.5, s: 1.1, label: 'Nhà chủ cơ sở', text: 'Nơi khách nhận phòng, ăn cơm cùng gia đình.' },
        { kind: 'tree', x: 0.2, s: 0.9, label: 'Sân vườn', text: 'Sân vườn thôn quê giữa vườn cây và ao cá.' }] } },
    { id: 'hh-nha-tho-hung-nghia', name: 'Nhà thờ Hưng Nghĩa (xã Hải Hưng, Hải Hậu)', short: 'Nhà thờ Hưng Nghĩa', region: 'nam-dinh', themes: ['tam-linh'],
      lat: 20.23, lng: 106.27, gps: false, cost: 0, img: 'assets/bia-video/nha-tho-hung-nghia.webp', imgLabel: 'Khung hình video của đội',
      blurb: 'Nhà thờ kiến trúc cổ kính nổi bật giữa miền quê Hải Hậu, Nam Định, cách Eco host Trực Thắng khoảng 7 km.',
      scene: { sky: 'day', terrain: 'flat', ground: 'land', seed: 45, landmarks: [{ kind: 'hall', x: 0.5, s: 1.1, label: 'Nhà thờ', text: 'Kiến trúc cổ kính giữa miền quê.' }] } },
    { id: 'hh-ken-dong', name: 'Làng kèn đồng Phạm Pháo (Hải Minh, Hải Hậu)', short: 'Kèn đồng Phạm Pháo', region: 'nam-dinh', themes: ['lang-nghe'],
      lat: 20.085, lng: 106.285, gps: false, cost: 60000, img: 'assets/bia-video/ken-dong.webp', imgLabel: 'Khung hình video học sinh quay',
      blurb: 'Những tấm đồng thô được gò tay tỉ mỉ thành chiếc kèn, chuẩn từng nốt nhạc; khách vào tận xưởng nghe chuyện cùng nghệ nhân, xem quy trình chế tác và tự thổi một nốt nhạc.',
      scene: { sky: 'day', terrain: 'flat', ground: 'land', seed: 46, landmarks: [{ kind: 'house', x: 0.5, s: 1, label: 'Xưởng kèn', text: 'Kèn đồng gò tay từng chiếc.' }] } },
    { id: 'hh-nha-tho-do', name: 'Nhà thờ đổ Hải Lý (xã Hải Lý, Hải Hậu)', short: 'Nhà thờ đổ Hải Lý', region: 'nam-dinh', themes: ['tam-linh'],
      lat: 20.0, lng: 106.34, gps: false, cost: 0, img: 'assets/bia-video/nha-tho-do-hai-ly.webp', imgLabel: 'Khung hình video của đội',
      blurb: 'Công trình cổ kính nhuốm màu thời gian bên bờ biển, níu giữ câu chuyện về cuộc sống và sức mạnh bền bỉ của người dân vùng biển trước sóng gió.',
      scene: { sky: 'day', terrain: 'flat', ground: 'land', seed: 47, landmarks: [{ kind: 'hall', x: 0.5, s: 1.1, label: 'Tháp nhà thờ', text: 'Tháp nhà thờ đứng bên bờ biển.' }] } },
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

  /* Dòng giá mỗi người. src: 'that' = giá thật của cơ sở; 'minh-hoa' = giá giả định của đội, chưa có phiếu giá. Tour 2N1Đ chỉ có tiền ngủ là giá thật. */
  const GIA_NGU = [
    { key: 'lodging', label: 'Ngủ 1 đêm tại ' + TT + ' (phòng đôi, 2 người)', per: 400000, src: 'that', nguon: NGUON_TT }
  ];

  global.HH_TOURS = [
    { id: 'hh-48-gio', name: '48 giờ sống chậm và chạm di sản', days: 2, nights: 1, dur: '2 ngày 1 đêm', region: 'nam-dinh', themes: ['lang-nghe', 'tam-linh'],
      stops: ['hh-truc-thang', 'hh-nha-tho-hung-nghia', 'hh-ken-dong', 'hh-nha-tho-do'], noTrain: true, accessKm: 110,
      tags: ['homestay', 'truc-thang', 'vung-hai-hau', 'ken-dong', 'nha-tho', 'nong-thon', 'trai-nghiem'],
      tagline: 'Hai ngày một đêm ở Hải Hậu: ở Eco host Trực Thắng, nhà thờ Hưng Nghĩa, làng kèn đồng Phạm Pháo, nhà thờ đổ Hải Lý',
      highlights: ['Ở lại Eco host Trực Thắng một đêm: nhà gạch đỏ, vườn cây, ao cá yên bình', 'Nhà thờ Hưng Nghĩa, kiến trúc cổ kính giữa miền quê Hải Hậu (cách Trực Thắng khoảng 7 km)', 'Vào xưởng làng kèn đồng Phạm Pháo, nghe nghệ nhân kể chuyện, xem chế tác và tự thổi một nốt nhạc', 'Dừng chân ở nhà thờ đổ Hải Lý bên bờ biển'],
      daChay: 'Video giới thiệu tour (khoảng 1 phút 30 giây) dựng từ cảnh quay thực địa của đội. Tour chưa chạy thử với khách: chỉ tiền ngủ là giá thật theo phiếu 06/12/2026; vé, ăn, đi lại là giá minh họa; tọa độ điểm dừng là ước chừng.',
      video: { src: 'assets/video/tour-2n1d-truc-thang.mp4', poster: 'assets/video/tour-2n1d-truc-thang.webp', dur: 90.7 },
      program: [
        { t: 'Ngày 1', x: 'Đến Eco host Trực Thắng, nhận phòng, thư giãn giữa nhà gạch đỏ, vườn cây và ao cá', loai: 'de-xuat' },
        { t: 'Ngày 1', x: 'Đi khoảng 7 km tới nhà thờ Hưng Nghĩa, ngắm kiến trúc cổ kính giữa miền quê Hải Hậu', loai: 'de-xuat' },
        { t: 'Ngày 1 · tối', x: 'Về nghỉ đêm tại Eco host Trực Thắng', loai: 'de-xuat' },
        { t: 'Ngày 2 · sáng', x: 'Làng kèn đồng Phạm Pháo: vào xưởng, nghe nghệ nhân kể chuyện, xem chế tác, tự thổi một nốt nhạc', loai: 'de-xuat' },
        { t: 'Ngày 2 · chiều', x: 'Điểm cuối: nhà thờ đổ Hải Lý bên bờ biển', loai: 'de-xuat' }],
      real: { noGroupDisc: true, partial: true, lines: GIA_NGU, nguon: NGUON_TT } },   // partial: chỉ tiền ngủ là giá thật, giao diện ghi rõ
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
