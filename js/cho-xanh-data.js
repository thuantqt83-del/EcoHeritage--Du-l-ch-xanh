/* Dữ liệu «Chợ xanh»: người bán và sản phẩm. SỬA Ở ĐÂY khi có danh sách thật.
 * 12/12/2026: đã nhập DỮ LIỆU THẬT của 8 cơ sở (24/12 thêm cơ sở thứ 9: kèn đồng ông Nguyễn Văn Hiện) (nhóm «THẬT» ở đầu danh sách ban[]), lấy từ bộ «Thư hợp tác.pdf» (thư xác nhận 03, phiếu thông tin 02,
 * phiếu ghi giá thật 09, ký 06/12 và 08/12/2026). Chỉ nhập giá đọc rõ; giá chưa chắc (yến sào tiệt trùng, yến tinh chế, nước mắm và mắm của Hữu Thịnh: chưa rõ đơn vị) CHƯA nhập CHƯA nhập.
 * Các cơ sở còn lại và hàng còn lại vẫn là DỮ LIỆU MẪU (có chữ «mẫu» trong tên): giá chỉ để minh hoạ.
 * Giá có khoảng (ví dụ bánh nhãn 80.000–120.000 đ): gia là mức thấp nhất, tu:true để thẻ hàng ghi «từ», gia_toi là mức cao nhất; giá chốt khi cơ sở xác nhận đơn.
 *
 * ban[]  : id, ten (tên cơ sở), dia (địa danh), vung ('ha-nam' | 'nam-dinh' | 'ninh-binh'), zalo (số Zalo, để '' nếu chưa có)
 *          trangThai (tuỳ chọn): 'mau' (mặc định, chưa liên hệ) | 'da-lien-he' | 'da-xac-nhan' (chỉ khi có thư xác nhận của chính cơ sở)
 *          hoSo (tuỳ chọn): { thongTin, xacNhan, anh, bangGia } đặt true khi đã có đủ giấy tờ tương ứng; ngayXacNhan: 'YYYY-MM-DD'
 * sp[]   : id, ten, nhom ('dac-san' | 'thu-cong' | 'trai-nghiem'), ban (id người bán), gia (đ), dv (đơn vị bán), mo_ta,
 *          anh (đường dẫn ảnh, bỏ trống thì hiện biểu tượng), bieu_tuong (emoji khi chưa có ảnh), anh_that (true nếu là ảnh chụp thật),
 * nguon_gia ('phieu-gia' = giá thật từ phiếu ghi giá của cơ sở | 'phieu-thong-tin' = cơ sở báo trong phiếu thông tin, chờ phiếu giá; bỏ trống = giá mẫu), ngay_gia
 *          anh_sau (true: ảnh thật đang cập nhật), video (đường dẫn https của video; hiện nút «Xem video» khi có)
 *          giao (cách nhận: 'tan-noi' | 'chuyen-phat' | 'tai-co-so' | 'tai-diem'), mua (ghi chú mùa vụ, tuỳ chọn)
 * Trải nghiệm có thể đặt gia: 'diem:<mã điểm>' để lấy giá vé từ bảng giá tour (js/tours.js).
 */
(function (global) {
  'use strict';

  const GIAO_HANG = ['tan-noi', 'chuyen-phat', 'tai-co-so'];

  global.CHO_XANH = {
    nhom: {
      'dac-san': { ten: 'Nông sản & đặc sản', mau: '#d98a1f' },
      'thu-cong': { ten: 'Thủ công làng nghề', mau: '#1f8f9b' },
      'trai-nghiem': { ten: 'Trải nghiệm du lịch', mau: '#579744' }
    },
    giao: {
      'tan-noi': 'Người bán giao tận nơi (phí giao do người bán báo)',
      'chuyen-phat': 'Gửi chuyển phát (khách trả phí vận chuyển)',
      'tai-co-so': 'Tự đến lấy tại cơ sở',
      'tai-diem': 'Gặp tại điểm trải nghiệm'
    },
    thanhToan: {
      'khi-nhan': 'Trả tiền mặt khi nhận hàng / khi đến trải nghiệm',
      'chuyen-khoan': 'Chuyển khoản trực tiếp cho người bán (người bán nhắn số tài khoản qua số điện thoại bạn để lại)'
    },

    ban: [
      /* ----- THẬT (12/12/2026): có thư xác nhận hợp tác của chính cơ sở ----- */
      { id: 'truc-thang', ten: 'Eco host Trực Thắng', dia: 'Xóm 4, thôn Quyết Thắng, xã Minh Thái', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'minh-phuong', ten: 'Minh Phương (bánh nhãn, kẹo lạc, sấu quẩy)', dia: 'thôn Đông Biên, xã Hải Hậu', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'am-thuc-nb', ten: 'Ẩm thực Ninh Bình (chả mỡ, nem nắm, giò)', dia: 'xã Giao Thủy', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'tan-binh-chung', ten: 'Cơ sở bà Loan (bánh chưng, bánh gai)', dia: 'thôn Đông Cường, xã Hải Hậu', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      /* ----- THẬT: thư ký 06/12/2026, đã đối chiếu lại bản quét ngày 24/12/2026 ----- */
      { id: 'yen-sao-mung', ten: 'Yến sào Nguyễn Mùng', dia: 'xóm 10, xã Hải Thịnh', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'hai-san-huu-thinh', ten: 'Công ty TNHH Hải sản Hải Thịnh', dia: 'thôn 6, xã Hải Thịnh', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'nem-nam-hong-gam', ten: 'Nem nắm Xuân Gấm', dia: 'xóm 9, xã Hải Hưng (cũ)', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: true, bangGia: true } },
      { id: 'truong-an', ten: 'Công ty TNHH Thương mại và Dịch vụ Du lịch Trường An', dia: 'số 18A khu Liên Cơ, Lê Hồng Phong, phường Nam Định', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: false, bangGia: false } },
      { id: 'nguyen-van-hien', ten: 'Cơ sở làm kèn đồng ông Nguyễn Văn Hiện', dia: 'xóm 4, xã Hải Anh', vung: 'nam-dinh', zalo: '', trangThai: 'da-xac-nhan', ngayXacNhan: '2026-12-06',
        hoSo: { thongTin: true, xacNhan: true, anh: false, bangGia: false } },
      /* ----- MẪU ----- */
      { id: 'hh-banh-nhan', ten: 'Hộ làm bánh nhãn, kẹo lạc (mẫu)', dia: 'Đông Cường, Hải Hậu', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-muoi', ten: 'Hộ làm muối (mẫu)', dia: 'Hải Đông, Hải Quang', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-cau', ten: 'Hộ làm cau khô (mẫu)', dia: 'Hải Đường, Hải Anh', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-chieu', ten: 'Hộ dệt chiếu cói (mẫu)', dia: 'An Đạo, Hải An', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-day', ten: 'Hộ xe đay (mẫu)', dia: 'Giáp Nam, Hải Hậu', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-luoi', ten: 'Hộ đan lưới (mẫu)', dia: 'Hải Triều, Hải Xuân', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-ken', ten: 'Cơ sở làm kèn đồng (mẫu)', dia: 'Phạm Pháo, Hải Anh', vung: 'nam-dinh', zalo: '' },
      { id: 'hh-gao', ten: 'Hợp tác xã gạo Hải Hậu (mẫu)', dia: 'Hải Hậu', vung: 'nam-dinh', zalo: '' },
      { id: 'nha-xa', ten: 'Làng lụa Nha Xá (mẫu)', dia: 'Nha Xá', vung: 'ha-nam', zalo: '' },
      { id: 'doi-tam', ten: 'Làng trống Đọi Tam (mẫu)', dia: 'Đọi Tam', vung: 'ha-nam', zalo: '' },
      { id: 'dai-hoang', ten: 'Vườn chuối ngự (mẫu)', dia: 'Đại Hoàng', vung: 'ha-nam', zalo: '' },
      { id: 'van-lam', ten: 'Làng thêu ren Văn Lâm (mẫu)', dia: 'Văn Lâm', vung: 'ninh-binh', zalo: '' },
      { id: 'y-yen', ten: 'Cụm nghề Ý Yên (mẫu)', dia: 'Ý Yên', vung: 'nam-dinh', zalo: '' },
      { id: 'nb-an', ten: 'Cơ sở đặc sản Ninh Bình (mẫu)', dia: 'Ninh Bình', vung: 'ninh-binh', zalo: '' },
      { id: 'gia-vien', ten: 'Hộ làm mắm tép (mẫu)', dia: 'Gia Viễn', vung: 'ninh-binh', zalo: '' },
      { id: 'tc-trang-an', ten: 'Hợp tác xã thuyền Tràng An (mẫu)', dia: 'Tràng An', vung: 'ninh-binh', zalo: '' },
      { id: 'tc-bach-long', ten: 'Làng muối Bạch Long (mẫu)', dia: 'Bạch Long', vung: 'nam-dinh', zalo: '' }
    ],

    sp: [
      /* ----- Nông sản và đặc sản ----- */
      /* ----- hàng THẬT (giá theo phiếu ghi giá thật của cơ sở) ----- */
      { id: 'banh-nhan', ten: 'Bánh nhãn Hải Hậu', nhom: 'dac-san', ban: 'minh-phuong', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 80000, gia_toi: 120000, tu: true, dv: 'gói', loai: [{ ten: '500 g', gia: 80000 }, { ten: '1 kg', gia: 120000 }], giao: GIAO_HANG,
        mo_ta: 'Bánh nhãn của cơ sở Minh Phương, ăn kèm trà.', anh: 'assets/cho-xanh/banh-nhan.webp' },
      { id: 'keo-lac', ten: 'Kẹo lạc', nhom: 'dac-san', ban: 'minh-phuong', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 60000, gia_toi: 120000, tu: true, dv: 'gói', loai: [{ ten: '500 g', gia: 60000 }, { ten: '1 kg', gia: 120000 }], giao: GIAO_HANG,
        mo_ta: 'Kẹo lạc của cơ sở Minh Phương, giòn và thơm mùi lạc rang.', anh: 'assets/cho-xanh/keo-lac.webp', bieu_tuong: '🥜' },
      { id: 'sau-quay', ten: 'Sấu quẩy', nhom: 'dac-san', ban: 'minh-phuong', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 35000, gia_toi: 50000, tu: true, dv: 'gói', loai: [{ ten: '500 g', gia: 35000 }, { ten: '1 kg', gia: 50000 }], giao: GIAO_HANG,
        mo_ta: 'Sấu quẩy của cơ sở Minh Phương.', anh: 'assets/cho-xanh/sau-quay.webp', bieu_tuong: '🍑' },
      { id: 'keo-doi', ten: 'Kẹo dồi', nhom: 'dac-san', ban: 'minh-phuong', gia: 20000, dv: '300 g', giao: GIAO_HANG,
        mo_ta: 'Kẹo dồi của cơ sở Minh Phương.', anh: 'assets/cho-xanh/keo-doi.webp', bieu_tuong: '🍬' },
      { id: 'cha-mo', ten: 'Chả mỡ', nhom: 'dac-san', ban: 'am-thuc-nb', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 60000, dv: '500 g', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Chả mỡ của cơ sở Ẩm thực Ninh Bình (xã Giao Thủy). Hàng tươi nên chỉ giao gần hoặc tự đến lấy.', anh: 'assets/cho-xanh/cha-mo.webp', bieu_tuong: '🥓', mua: 'Giá đổi theo mùa' },
      { id: 'nem-nam', ten: 'Nem nắm', nhom: 'dac-san', ban: 'am-thuc-nb', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 50000, dv: 'nắm', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Nem nắm của cơ sở Ẩm thực Ninh Bình (xã Giao Thủy). Hàng tươi nên chỉ giao gần hoặc tự đến lấy.', anh: 'assets/cho-xanh/nem-nam.webp', bieu_tuong: '🍃' },
      { id: 'gio-nac', ten: 'Giò nạc', nhom: 'dac-san', ban: 'am-thuc-nb', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 160000, dv: 'kg', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Giò nạc của cơ sở Ẩm thực Ninh Bình (xã Giao Thủy). Hàng tươi nên chỉ giao gần hoặc tự đến lấy.', anh: 'assets/cho-xanh/gio-nac.webp', bieu_tuong: '🍖' },
      { id: 'banh-chung-nho', ten: 'Bánh chưng nhỏ', nhom: 'dac-san', ban: 'tan-binh-chung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 15000, dv: 'cái', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Bánh chưng nhỏ của cơ sở bà Loan.', anh: 'assets/cho-xanh/banh-chung-nho.webp', anh_that: true, bieu_tuong: '🟩' },
      { id: 'banh-chung-to', ten: 'Bánh chưng to', nhom: 'dac-san', ban: 'tan-binh-chung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 60000, dv: 'cái', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Bánh chưng to của cơ sở bà Loan.', anh: 'assets/cho-xanh/banh-chung-to.webp', anh_that: true, bieu_tuong: '🟩' },
      { id: 'banh-gai', ten: 'Bánh gai', nhom: 'dac-san', ban: 'tan-binh-chung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 15000, dv: 'cái', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Bánh gai của cơ sở bà Loan.', anh: 'assets/cho-xanh/banh-gai.webp', anh_that: true, bieu_tuong: '🍡' },
      /* ----- hàng thật mới thêm 12/12/2026: đã có giá từ giấy tờ; ảnh thật và video sẽ cập nhật sau (điền anh / video khi có) ----- */
      { id: 'yen-tho-100g', ten: 'Yến thô còn lông', nhom: 'dac-san', ban: 'yen-sao-mung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 1400000, gia_toi: 2200000, tu: true, dv: '100 g', giao: ['tan-noi', 'tai-co-so', 'chuyen-phat'], anh_sau: true,
        mo_ta: 'Yến sào thô còn lông của cơ sở Yến sào Nguyễn Mùng.', anh: 'assets/cho-xanh/yen-sao.webp', anh_that: true, bieu_tuong: '🪺' },
      { id: 'yen-tiet-trung', ten: 'Yến sào tiệt trùng', nhom: 'dac-san', ban: 'yen-sao-mung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 50000, dv: 'hộp', giao: ['tan-noi', 'tai-co-so', 'chuyen-phat'], anh_sau: true, bieu_tuong: '🪺',
        mo_ta: 'Yến sào tiệt trùng của cơ sở Yến sào Nguyễn Mùng.' },
      { id: 'yen-tinh-che-100g', ten: 'Yến tinh chế', nhom: 'dac-san', ban: 'yen-sao-mung', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 3000000, dv: '100 g', giao: ['tan-noi', 'tai-co-so', 'chuyen-phat'], anh_sau: true, bieu_tuong: '🪺',
        mo_ta: 'Yến tinh chế của cơ sở Yến sào Nguyễn Mùng.' },
      { id: 'nem-nam-hong-gam', ten: 'Nem nắm Xuân Gấm', nhom: 'dac-san', ban: 'nem-nam-hong-gam', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 50000, dv: 'nắm', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Nem nắm của cơ sở Nem nắm Xuân Gấm. Hàng tươi nên chỉ giao gần hoặc tự đến lấy.', anh: 'assets/cho-xanh/nem-nam-xuan-gam.webp', bieu_tuong: '🍃' },
      { id: 'nuoc-mam-tan-phu', ten: 'Nước mắm Tân Phú', nhom: 'dac-san', ban: 'hai-san-huu-thinh', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 75000, gia_toi: 150000, tu: true, dv: 'chai', loai: [{ ten: '0,5 lít', gia: 75000 }, { ten: '1 lít', gia: 150000 }], giao: GIAO_HANG,
        mo_ta: 'Nước mắm truyền thống Tân Phú.', anh: 'assets/cho-xanh/nuoc-mam-tan-phu.webp', anh_that: true },
      { id: 'muoi-hai-dong', ten: 'Muối Hải Đông', nhom: 'dac-san', ban: 'hh-muoi', gia: 20000, dv: '1 kg', giao: GIAO_HANG,
        mo_ta: 'Muối phơi trên ruộng muối Hải Đông, hạt sạch, dùng nấu ăn và muối dưa.', anh: 'assets/bia-video/lam-muoi.webp', anh_that: true, mua: 'Hàng nhiều nhất vào mùa nắng' },
      { id: 'cau-kho', ten: 'Cau khô Hải Đường', nhom: 'dac-san', ban: 'hh-cau', gia: 90000, dv: '500 g', giao: GIAO_HANG,
        mo_ta: 'Cau sấy khô theo nghề truyền thống của Hải Đường.', anh: 'assets/bia-video/say-cau.webp', anh_that: true },
      { id: 'gao-tam', ten: 'Gạo tám Hải Hậu', nhom: 'dac-san', ban: 'hh-gao', gia: 130000, dv: '5 kg', giao: GIAO_HANG,
        mo_ta: 'Gạo tám thơm của vùng Hải Hậu, cơm dẻo, mùi thơm nhẹ.', anh: 'assets/cho-xanh/gao-tam.webp', bieu_tuong: '🌾' },
      { id: 'chuoi-ngu', ten: 'Chuối ngự Đại Hoàng', nhom: 'dac-san', ban: 'dai-hoang', gia: 70000, dv: 'kg', giao: ['tan-noi', 'tai-co-so'],
        mo_ta: 'Chuối ngự nhỏ, thơm, vỏ mỏng, đặc sản Hà Nam. Hàng tươi nên chỉ giao gần hoặc tự đến lấy.', anh: 'assets/cho-xanh/chuoi-ngu.webp', bieu_tuong: '🍌', mua: 'Theo mùa vụ' },
      { id: 'com-chay', ten: 'Cơm cháy Ninh Bình', nhom: 'dac-san', ban: 'nb-an', gia: 90000, dv: '500 g', giao: GIAO_HANG,
        mo_ta: 'Cơm cháy giòn, ăn kèm ruốc hoặc chà bông, đặc sản làm quà của Ninh Bình.', anh: 'assets/cho-xanh/com-chay.webp', bieu_tuong: '🍘' },
      { id: 'mam-tep', ten: 'Mắm tép Gia Viễn', nhom: 'dac-san', ban: 'gia-vien', gia: 60000, dv: '400 g', giao: GIAO_HANG,
        mo_ta: 'Mắm tép Gia Viễn, ăn với thịt luộc hoặc bún chả.', anh: 'assets/cho-xanh/mam-tep.webp', bieu_tuong: '🫙' },

      /* ----- Thủ công làng nghề ----- */
      { id: 'chieu-coi', ten: 'Chiếu cói An Đạo', nhom: 'thu-cong', ban: 'hh-chieu', gia: 180000, dv: 'chiếc', giao: ['tan-noi', 'tai-co-so', 'chuyen-phat'],
        mo_ta: 'Chiếu cói dệt thủ công ở An Đạo, mát và bền.', anh: 'assets/bia-video/det-chieu.webp', anh_that: true },
      { id: 'day-day', ten: 'Dây đay xe thủ công Giáp Nam', nhom: 'thu-cong', ban: 'hh-day', gia: 60000, dv: 'cuộn', giao: GIAO_HANG,
        mo_ta: 'Dây đay xe tay từ nghề xe đay Giáp Nam, dùng buộc, đan túi, làm đồ trang trí.', anh: 'assets/bia-video/xe-day.webp', anh_that: true },
      { id: 'tui-luoi', ten: 'Túi lưới đan thủ công Hải Triều', nhom: 'thu-cong', ban: 'hh-luoi', gia: 90000, dv: 'chiếc', giao: GIAO_HANG,
        mo_ta: 'Túi đan từ nghề đan lưới Hải Triều, hợp đi chợ, đi biển.', anh: 'assets/bia-video/dan-luoi.webp', anh_that: true },
      { id: 'ken-dong-mini', ten: 'Kèn đồng lưu niệm Phạm Pháo', nhom: 'thu-cong', ban: 'hh-ken', gia: 150000, dv: 'chiếc', giao: GIAO_HANG,
        mo_ta: 'Kèn đồng nhỏ làm lưu niệm từ nghề làm và sửa kèn đồng ở Phạm Pháo.', anh: 'assets/bia-video/ken-dong.webp', anh_that: true },
      { id: 'khan-lua', ten: 'Khăn lụa Nha Xá', nhom: 'thu-cong', ban: 'nha-xa', gia: 250000, dv: 'chiếc', giao: GIAO_HANG,
        mo_ta: 'Khăn lụa tơ tằm dệt ở làng lụa Nha Xá.', anh: 'assets/anh-ai/nha-xa.webp', bieu_tuong: '🧣' },
      { id: 'trong-mini', ten: 'Trống mini Đọi Tam', nhom: 'thu-cong', ban: 'doi-tam', gia: 180000, dv: 'chiếc', giao: GIAO_HANG,
        mo_ta: 'Trống nhỏ làm lưu niệm từ làng trống Đọi Tam.', anh: 'assets/anh-ai/doi-tam.webp', bieu_tuong: '🥁' },
      { id: 'khan-ren', ten: 'Khăn thêu ren Văn Lâm', nhom: 'thu-cong', ban: 'van-lam', gia: 120000, dv: 'chiếc', giao: GIAO_HANG,
        mo_ta: 'Khăn thêu ren tay của làng Văn Lâm.', anh: 'assets/anh-ai/van-lam.webp', bieu_tuong: '🧵' },
      { id: 'tranh-son-mai', ten: 'Tranh sơn mài mini Ý Yên', nhom: 'thu-cong', ban: 'y-yen', gia: 220000, dv: 'bức', giao: GIAO_HANG,
        mo_ta: 'Tranh sơn mài khổ nhỏ từ cụm làng nghề Ý Yên.', anh: 'assets/anh-ai/y-yen.webp', bieu_tuong: '🖼️' },

      /* ----- Trải nghiệm du lịch (giá lấy từ bảng giá tour; bán theo người) ----- */
      { id: 'tn-truc-thang-nem', ten: 'Làm nem nắm ở Eco host Trực Thắng', nhom: 'trai-nghiem', ban: 'truc-thang', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 70000, dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Tự tay làm nem nắm cùng chủ nhà. Muốn ở lại một đêm: xem tour «48 giờ sống chậm và chạm di sản» ở mục Eco Score tour.', anh: 'assets/cho-xanh/lam-nem.webp', anh_that: true, bieu_tuong: '🍃' },
      { id: 'tn-truc-thang-hat', ten: 'Nghe hát chèo, hát văn ở Eco host Trực Thắng', nhom: 'trai-nghiem', ban: 'truc-thang', nguon_gia: 'phieu-gia', ngay_gia: '2026-12-06', gia: 100000, dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Nghe hát chèo và hát văn ngay tại sân nhà chủ cơ sở.', anh: 'assets/cho-xanh/hat-van.webp', anh_that: true, bieu_tuong: '🎶' },
      { id: 'tn-lam-gio', ten: 'Trải nghiệm làm giò', nhom: 'trai-nghiem', ban: 'am-thuc-nb', nguon_gia: 'phieu-thong-tin', ngay_gia: '2026-12-06', gia: 50000, dv: 'khách', giao: ['tai-diem'], anh_sau: true, bieu_tuong: '🍖',
        mo_ta: 'Làm giò cùng cơ sở Ẩm thực Ninh Bình.' },
      { id: 'tn-ken-dong', ten: 'Trải nghiệm làm kèn đồng cùng nghệ nhân', nhom: 'trai-nghiem', ban: 'nguyen-van-hien', nguon_gia: 'phieu-thong-tin', ngay_gia: '2026-12-06', gia: 50000, dv: 'người', giao: ['tai-diem'], anh_sau: true, bieu_tuong: '🎺',
        mo_ta: 'Làm kèn đồng cùng ông Nguyễn Văn Hiện.' },
      { id: 'ta-phong-doi', ten: 'Phòng đôi', nhom: 'trai-nghiem', ban: 'truong-an', nguon_gia: 'phieu-thong-tin', ngay_gia: '2026-12-06', gia: 600000, dv: 'phòng', giao: ['tai-diem'], gia_toi: 1200000, tu: true, anh_sau: true, bieu_tuong: '🛏️',
        mo_ta: 'Đặt phòng nghỉ qua Công ty Du lịch Trường An.' },
      { id: 'ta-phong-nhom', ten: 'Phòng 4–10 người', nhom: 'trai-nghiem', ban: 'truong-an', nguon_gia: 'phieu-thong-tin', ngay_gia: '2026-12-06', gia: 1800000, dv: 'phòng', giao: ['tai-diem'], gia_toi: 2500000, tu: true, anh_sau: true, bieu_tuong: '🏨',
        mo_ta: 'Đặt phòng nghỉ cho nhóm qua Công ty Du lịch Trường An.' },
      { id: 'ta-tour-trang-an', ten: 'Tour 1 ngày Tràng An – Bái Đính (đi từ Nam Định)', nhom: 'trai-nghiem', ban: 'truong-an', nguon_gia: 'phieu-thong-tin', ngay_gia: '2026-12-06', gia: 790000, dv: 'người', giao: ['tai-diem'], gia_toi: 1250000, tu: true, anh_sau: true, bieu_tuong: '🚌',
        mo_ta: 'Tour do Công ty Du lịch Trường An tổ chức, xuất phát từ Nam Định.' },
      { id: 'tn-trang-an', ten: 'Thuyền chèo Tràng An', nhom: 'trai-nghiem', ban: 'tc-trang-an', gia: 'diem:trang-an', dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Ngồi thuyền chèo tay qua hang động và thung nước của Tràng An.', anh: 'assets/anh-ai/trang-an.webp', bieu_tuong: '🛶' },
      { id: 'tn-van-lam', ten: 'Thêu thử ren ở Văn Lâm', nhom: 'trai-nghiem', ban: 'van-lam', gia: 'diem:van-lam', dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Xem và thử thêu một mẫu ren cùng người làng nghề.', anh: 'assets/anh-ai/van-lam.webp', bieu_tuong: '🧵' },
      { id: 'tn-nha-xa', ten: 'Xem dệt lụa ở Nha Xá', nhom: 'trai-nghiem', ban: 'nha-xa', gia: 'diem:nha-xa', dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Xem dệt lụa trên khung cửi và hỏi chuyện nghề.', anh: 'assets/anh-ai/nha-xa.webp', bieu_tuong: '🧣' },
      { id: 'tn-doi-tam', ten: 'Xem làm trống ở Đọi Tam', nhom: 'trai-nghiem', ban: 'doi-tam', gia: 'diem:doi-tam', dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Xem công đoạn căng mặt trống tại làng trống Đọi Tam.', anh: 'assets/anh-ai/doi-tam.webp', bieu_tuong: '🥁' },
      { id: 'tn-bach-long', ten: 'Làng muối Bạch Long', nhom: 'trai-nghiem', ban: 'tc-bach-long', gia: 'diem:bach-long', dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Đi thăm ruộng muối và xem thu muối (đẹp nhất vào mùa nắng).', anh: 'assets/anh-ai/bach-long.webp', bieu_tuong: '🧂' },
      { id: 'tn-banh-nhan', ten: 'Xem làm bánh nhãn ở Đông Cường', nhom: 'trai-nghiem', ban: 'hh-banh-nhan', gia: 100000, dv: 'người', giao: ['tai-diem'],
        mo_ta: 'Xem các công đoạn làm bánh nhãn, kẹo lạc và nếm thử tại nhà người làm nghề.', anh: 'assets/bia-video/banh-nhan.webp', anh_that: true }
    ]
  };
})(window);
