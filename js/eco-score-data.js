/* Eco Score: 5 tiêu chí xanh của mỗi tour, mỗi tiêu chí phải có MINH CHỨNG mới được tính là đạt.
 *
 * Cách dùng cho đội thi:
 *  - thietKe: true nếu tour đã được thiết kế để có hoạt động đó (dựa trên nội dung tour); ghi: một câu mô tả hoạt động.
 *  - minhChung: để {} khi chưa có. Khi có minh chứng thật, điền cho đúng tiêu chí và đúng tour, ví dụ
 *      minhChung: { dan: { ghi: 'Biên bản làm việc với hộ dệt lụa A, ngày 12/12/2026', nguoi: 'Nguyễn Văn A (đại diện hộ)', ngay: '2026-12-12' } }
 *    Chỉ ghi khi có giấy tờ, ảnh có ngày hoặc phiếu xác nhận. Không điền thay cho đối tác.
 *  - Tour chỉ được gọi là «Đạt Eco Score» khi cả 5 tiêu chí có minh chứng. Mọi tour hiện CHƯA có minh chứng nào.
 */
(function (global) {
  'use strict';

  global.ECO_SCORE = {
    tieuChi: [
      { id: 'nhua', ten: 'Hạn chế rác thải nhựa', can: 'Quy định hạn chế đồ nhựa dùng một lần trong thỏa thuận với đối tác; ảnh chụp hoạt động nhặt rác hoặc chai, túi dùng lại.' },
      { id: 'dan', ten: 'Người dân địa phương tham gia', can: 'Thư xác nhận hợp tác của hộ, nghệ nhân hoặc hướng dẫn viên địa phương; danh sách người tham gia phục vụ tour.' },
      { id: 'ban-dia', ten: 'Dùng sản phẩm, dịch vụ bản địa', can: 'Hóa đơn hoặc bảng giá của cơ sở địa phương (ăn, nghỉ, vé, đặc sản); khoản tiền chuyển về cơ sở.' },
      { id: 'di-san', ten: 'Tìm hiểu, gìn giữ di sản', can: 'Nội dung thuyết minh đã được người am hiểu hoặc cơ quan quản lí điểm đến kiểm tra; ảnh hoạt động tìm hiểu di sản.' },
      { id: 'thien-nhien', ten: 'Hạn chế tác động đến thiên nhiên', can: 'Phương án đi lại ít phát thải (tàu, xe đạp, xe điện); quy tắc ứng xử tại điểm đến; ảnh thực tế.' }
    ],
    tour: {
      'ha-nam-lua-trong': {
        dan: 'Xem dệt lụa ở Nha Xá, công đoạn căng mặt trống ở Đọi Tam',
        'ban-dia': 'Ăn, mua sản phẩm tại làng nghề',
        'di-san': 'Tìm hiểu nghề dệt lụa và nghề làm trống',
        'thien-nhien': 'Có phương án tàu hỏa kết hợp xe đạp'
      },
      'tam-coc-bich-dong': {
        dan: 'Thêu thử ở làng thêu ren Văn Lâm',
        'ban-dia': 'Dịch vụ thuyền và làng thêu ren tại địa phương',
        'di-san': 'Chùa Bích Động, nghề thêu ren',
        'thien-nhien': 'Thuyền chèo tay, đạp xe giữa các điểm'
      },
      'nam-dinh-mau-dong-moc': {
        dan: 'Xem đổ khuôn đồng, vẽ thử sơn mài ở Ý Yên',
        'ban-dia': 'Cơ sở làng nghề Ý Yên',
        'di-san': 'Đền Trần, Phủ Dầy, chùa Phổ Minh',
        'thien-nhien': 'Có phương án tàu hỏa và xe điện'
      },
      'ninh-binh-nui-nuoc-ren': {
        dan: 'Thêu thử một mẫu ren ở Văn Lâm',
        'ban-dia': 'Dịch vụ thuyền và làng thêu ren tại địa phương',
        'di-san': 'Cố đô Hoa Lư, Tràng An',
        'thien-nhien': 'Thuyền chèo tay; có phương án tàu hỏa'
      },
      'bien-chim-muoi': {
        dan: 'Ghé làng muối Bạch Long',
        'ban-dia': 'Làng muối và dịch vụ tại địa phương',
        'di-san': 'Nhà thờ đá Phát Diệm, rừng ngập mặn Xuân Thủy'
      },
      'ba-vung-xanh': {
        dan: 'Mỗi ngày một làng nghề: lụa, trống, ren',
        'ban-dia': 'Cơ sở làng nghề cả ba vùng',
        'di-san': 'Ba vùng di sản, hộ chiếu di sản',
        'thien-nhien': 'Tàu hỏa nối ba vùng; thuyền chèo tay ở Tràng An'
      },
      'hanh-huong-xanh': {
        'ban-dia': 'Dịch vụ ăn, nghỉ quanh các điểm hành hương',
        'di-san': 'Tam Chúc, Bái Đính, Hoa Lư, Phủ Dầy, Đền Trần'
      }
    },
    /* minh chứng thật theo từng tour: tour id → { tiêu chí id → { ghi, nguoi, ngay } }. Hiện để trống. */
    minhChung: {}
  };
})(window);
