/* Eco Score HỢP NHẤT (nâng cấp N2): một bộ 5 tiêu chí cho cả 7 tour, thay cho hai hệ điểm cũ.
 * Tệp này chỉ chứa DỮ LIỆU (tên tiêu chí, trọng số, minh chứng). Công thức ở eco-score.js.
 * CÁCH TÍNH, nguồn và giả định được viết ở tệp riêng: tai-lieu/Cach-tinh-Eco-Score.docx (không hiện trong ứng dụng).
 *
 * Cách dùng cho đội thi:
 *  - tieuChi[].trongSo: trọng số do đội đề xuất (tổng 100).
 *  - mucTinCay: mỗi tiêu chí của mỗi tour luôn mang một trong ba mức: «Có minh chứng» / «Theo thiết kế» / «Ước tính».
 *      Có minh chứng: có mục trong minhChung (đủ ghi, nguoi, ngay). Chỉ ghi khi có giấy tờ, ảnh có ngày hoặc phiếu xác nhận thật.
 *  - heSoNguon: tên tài liệu + năm + ô số cho từng hệ số phát thải (giá trị hệ số nằm ở tours.js). Để trống thì tiêu chí «Phương tiện» ở mức «Ước tính».
 *      Chỉ điền khi đã mở tài liệu và đối chiếu đúng con số. Hiện đã điền theo DESNZ (Anh) 2026.
 *      Quyết định của đội thi ngày 05/12/2026: tài liệu gốc của hệ số (heSoTaiLieu + heSoNguon đủ cho mọi phương tiện tour dùng) được tính là minh chứng
 *      cho tiêu chí «Phương tiện» → mức «Có minh chứng». Minh chứng này chỉ chứng minh HỆ SỐ; giấy tờ về chuyến đi thật (vé, xác nhận của nhà xe)
 *      vẫn nên ghi thêm ở minhChung khi có. Xóa nguồn trong heSoNguon thì «Phương tiện» quay về «Ước tính».
 *  - minhChung: tour id → tiêu chí id → { ghi, nguoi, ngay, tiLe?, soTien? }. Ví dụ:
 *      minhChung: { 'ha-nam-lua-trong': { 'lang-nghe': { ghi: 'Thư xác nhận hộ dệt lụa A kèm bảng giá', nguoi: 'Nguyễn Văn A, chủ hộ', ngay: '2026-12-12', soTien: 140000 } } }
 *    tiLe (0–1, tiêu chí luu-tru và an-uong): phần chi về cơ sở địa phương đã được xác nhận.
 *    soTien (đ/người, tiêu chí lang-nghe): số tiền chi tại làng nghề đã được xác nhận.
 *  - Hai mức «đạt» (quyết định của đội thi ngày 05/12/2026):
 *      «Đạt Eco Score khi đi theo tour gợi ý»: tour có tên trong goiY.tour, đi đúng phương án gợi ý goiY.plan (Xanh nhất). Đạt THEO THIẾT KẾ, chưa nói đủ minh chứng thực địa;
 *        phần minh chứng luôn hiện riêng («Đã có minh chứng»). Muốn bỏ một tour khỏi diện đạt thì xóa id của tour khỏi goiY.tour.
 *      «Đạt Eco Score» (không kèm điều kiện): mọi tiêu chí áp dụng đều có minh chứng. Tour 1 ngày không có lưu trú nên chỉ xét 4 tiêu chí.
 *  - Không dùng chữ «đã giảm phát thải»: CO₂ trong ứng dụng là số ước tính, chưa đo thực tế.
 */
(function (global) {
  'use strict';

  global.ECO_SCORE = {
    phienBan: '2.1',
    ngayCapNhat: '2026-12-05',

    tieuChi: [
      { id: 'phuong-tien', ten: 'Phương tiện', trongSo: 30 },
      { id: 'luu-tru', ten: 'Lưu trú địa phương', trongSo: 20 },
      { id: 'an-uong', ten: 'Ăn uống địa phương', trongSo: 15 },
      { id: 'di-san', ten: 'Trải nghiệm bảo tồn di sản', trongSo: 15 },
      { id: 'lang-nghe', ten: 'Chi tại làng nghề', trongSo: 20 }
    ],

    /* tour gợi ý: phương án và danh sách tour được ghi «Đạt Eco Score khi đi theo tour gợi ý» (cả 7 tour, đội thi chốt 05/12/2026) */
    goiY: {
      plan: 'xanh-nhat',
      tour: ['ha-nam-lua-trong', 'tam-coc-bich-dong', 'nam-dinh-mau-dong-moc', 'ninh-binh-nui-nuoc-ren', 'bien-chim-muoi', 'ba-vung-xanh', 'hanh-huong-xanh'],
      nhan: 'Đạt Eco Score khi đi theo tour gợi ý'
    },

    mucTinCay: {
      'co-minh-chung': { ten: 'Có nguồn số liệu' },   // tên hiện trong ứng dụng; mã bên trong giữ nguyên
      'theo-thiet-ke': { ten: 'Theo thiết kế' },
      'uoc-tinh': { ten: 'Ước tính' }
    },

    /* tài liệu gốc của các hệ số phát thải (giá trị nằm ở tours.js, đã đối chiếu từng ô trong tệp Excel ngày 05/12/2026) */
    heSoTaiLieu: {
      ten: 'UK Government GHG Conversion Factors for Company Reporting 2026, bản đầy đủ (DESNZ, Anh)',
      ngan: 'DESNZ (Anh) 2026',
      tep: 'ghg-conversion-factors-2026-full-set.xlsx',
      dangNgay: '2026-06-11',
      capNhatTrang: '2026-07-31',
      doiChieu: '2026-12-05',
      url: 'https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026',
      phamVi: 'Phát thải trực tiếp (kg CO₂e), chưa cộng khâu khai thác và vận chuyển nhiên liệu (WTT)'
    },

    /* nguồn của từng hệ số phát thải (kg CO₂e/người/km, giá trị nằm ở tours.js). Để '' khi chưa có. */
    heSoNguon: {
      car: 'DESNZ 2026, trang «Business travel- land», ô X53: ô tô trung bình, nhiên liệu không rõ, 0,16591 kg/xe-km, chia 2 khách/xe (giả định dự án)',
      minibus: 'DESNZ 2026, trang «Business travel- land», ô X53: ô tô trung bình, 0,16591 kg/xe-km, chia 4 khách/xe (giả định dự án: xe ghép đủ khách)',
      bus: 'DESNZ 2026, trang «Business travel- land», ô D82: Coach (xe khách), 0,03948 kg/khách-km',
      train: 'DESNZ 2026, trang «Business travel- land», ô D87: National rail (đường sắt quốc gia), 0,03092 kg/khách-km',
      ecart: 'DESNZ 2026, trang «Business travel- land», ô AF53: ô tô trung bình chạy điện, 0,02951 kg/xe-km theo lưới điện Anh, chia 2 khách/xe (giả định dự án)',
      bike: 'Không có dòng riêng trong DESNZ; coi bằng 0 vì không dùng nhiên liệu'
    },

    /* ghi chú thiết kế của từng tour (lấy từ nội dung tour đã có) */
    ghiChuTour: {
      'ha-nam-lua-trong': { 'di-san': 'Tìm hiểu nghề dệt lụa và nghề làm trống', 'lang-nghe': 'Xem dệt lụa ở Nha Xá, công đoạn căng mặt trống ở Đọi Tam' },
      'tam-coc-bich-dong': { 'di-san': 'Chùa Bích Động, nghề thêu ren', 'lang-nghe': 'Thêu thử ở làng thêu ren Văn Lâm' },
      'nam-dinh-mau-dong-moc': { 'di-san': 'Đền Trần, Phủ Dầy, chùa Phổ Minh', 'lang-nghe': 'Xem đổ khuôn đồng, vẽ thử sơn mài ở Ý Yên' },
      'ninh-binh-nui-nuoc-ren': { 'di-san': 'Cố đô Hoa Lư, Tràng An', 'lang-nghe': 'Thêu thử một mẫu ren ở Văn Lâm' },
      'bien-chim-muoi': { 'di-san': 'Nhà thờ đá Phát Diệm, rừng ngập mặn Xuân Thủy', 'lang-nghe': 'Ghé làng muối Bạch Long' },
      'ba-vung-xanh': { 'di-san': 'Ba vùng di sản, hộ chiếu di sản', 'lang-nghe': 'Mỗi ngày một làng nghề: lụa, trống, ren' },
      'hanh-huong-xanh': { 'di-san': 'Tam Chúc, Bái Đính, Hoa Lư, Phủ Dầy, Đền Trần' },
      'hh-truc-thang-5': { 'di-san': 'Hát chèo, hát văn', 'lang-nghe': 'Làm nem nắm, nghe hát chèo và hát văn ở Eco host Trực Thắng' },
      'hh-truc-thang-15': { 'di-san': 'Hát chèo, hát văn', 'lang-nghe': 'Ba trạm luân phiên: nem nắm, hát chèo, hát văn' },
      'hh-lang-nghe-hai-hau': { 'di-san': 'Nghề truyền thống Hải Hậu', 'lang-nghe': 'Bánh nhãn Đông Cường, xe đay Giáp Nam, dệt chiếu An Đạo, ruộng muối Hải Đông' }
    },

    /* minh chứng thật: tour id → tiêu chí id → { ghi, nguoi, ngay, tiLe?, soTien? }.
     * 12/12/2026: hai tour ở Eco host Trực Thắng có giấy tờ thật (thư xác nhận hợp tác ký 06/12/2026, phiếu ghi giá thật 06/12/2026,
     * biên bản buổi trải nghiệm thử M1 06/12/2026 có 5 khách và M2 08/12/2026 có 15 khách, có chữ ký chủ cơ sở, học sinh, giáo viên chứng kiến).
     * tiLe 0,91 = phần tiền khách trả trực tiếp cho cơ sở, trừ 9% nền tảng giữ lại (hoa hồng 6% + phí dịch vụ 3%, đối tác trả).
     * Không ghi tên cá nhân vào ứng dụng: người xác nhận ghi là «chủ cơ sở». Muốn thận trọng hơn thì xóa khối này, hai tour về mức «Ước tính». */
    minhChung: (function () {
      const CS = 'Chủ Eco host Trực Thắng';
      const thu = 'Thư xác nhận hợp tác thử nghiệm ký 06/12/2026 và Phiếu ghi giá thật 06/12/2026';
      const mk = (bien, ngayBB, khach) => ({
        'luu-tru': { ghi: thu + ': ngủ 400.000 đ/người/đêm; khách trả trực tiếp cho cơ sở', nguoi: CS, ngay: '2026-12-06', tiLe: 0.91 },
        'an-uong': { ghi: thu + ': ăn sáng 80.000, trưa 250.000, tối 250.000 đ/người; khách trả trực tiếp cho cơ sở', nguoi: CS, ngay: '2026-12-06', tiLe: 0.91 },
        'di-san': { ghi: bien + ': ' + khach + ' khách làm nem nắm, nghe hát chèo, nghe hát văn; có chữ ký chủ cơ sở, học sinh và giáo viên chứng kiến', nguoi: CS + ', giáo viên chứng kiến', ngay: ngayBB },
        'lang-nghe': { ghi: 'Phiếu ghi giá thật 06/12/2026: làm nem nắm 70.000 + nghe hát chèo, hát văn 100.000 đ/người', nguoi: CS, ngay: '2026-12-06', soTien: 170000 }
      });
      return {
        'hh-truc-thang-5': mk('Biên bản buổi trải nghiệm thử M1 ngày 06/12/2026', '2026-12-06', 5),
        'hh-truc-thang-15': mk('Biên bản buổi trải nghiệm thử M2 ngày 08/12/2026', '2026-12-08', 15)
      };
    })()
  };
})(window);
