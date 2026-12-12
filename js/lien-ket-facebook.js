/* Nơi ở, ăn uống và tour tham khảo ở Ninh Bình có báo giá qua Facebook (12/12/2026).
 * Nguồn: danh sách liên kết do đội gửi (tệp https.docx). Mỗi dòng là liên kết chia sẻ bài đăng hoặc video công khai của cơ sở.
 *
 * ĐÂY KHÔNG PHẢI ĐỐI TÁC: các cơ sở này chưa ký thư xác nhận hợp tác với EcoHeritage và không nằm trong Eco Score hay báo giá của tour.
 * Giá do cơ sở tự đăng, có thể đổi theo mùa và ngày lễ, nên app chỉ dẫn đường tới bài đăng để khách tra cứu, không chép giá vào app.
 *
 * Việc đọc nội dung bài đăng ngày 12/12/2026 chỉ thành công với: King Kong Homestay (video, ven bến thuyền Tam Cốc), Tràng An Ecorest Resort & Spa
 * và Nhà hàng Mộc Lan (chỉ tiêu đề). Các liên kết còn lại không mở được khi chưa đăng nhập Facebook nên tên cơ sở lấy theo danh sách của đội;
 * chỗ nào ghi vị trí (dia) là vị trí đã đọc được, chỗ nào để trống là chưa kiểm.
 *
 * tours: các tour hiện khối này. Ninh Bình có bốn tour: Tam Cốc – Bích Động, Núi – Nước – Ren, Ba vùng – Một hành trình xanh, Hành hương xanh.
 * Thêm liên kết mới: thêm một dòng vào muc[] (url phải dạng https://www.facebook.com/share/...). */
(function (global) {
  'use strict';

  const NB = ['tam-coc-bich-dong', 'ninh-binh-nui-nuoc-ren', 'ba-vung-xanh', 'hanh-huong-xanh'];   // mọi tour có điểm ở Ninh Bình

  global.FB_BAO_GIA = {
    ngay: '2026-12-12',
    nhom: {
      'luu-tru': 'Nơi ở (homestay, resort)',
      'an-uong': 'Ăn uống',
      'tour': 'Tour tham khảo'
    },
    ghiChu: 'Các cơ sở này nằm ngoài mạng lưới đối tác của EcoHeritage (chưa có thư xác nhận hợp tác) và chưa tính vào báo giá hay Eco Score của tour. Giá do cơ sở tự đăng trên Facebook, có thể đổi theo mùa và ngày lễ: bạn xem bài đăng và hỏi trực tiếp cơ sở trước khi đặt.',
    muc: [
      { id: 'king-kong', ten: 'King Kong Homestay', loai: 'luu-tru', url: 'https://www.facebook.com/share/v/1EZtSmmdbj/', dia: 'Ven bến thuyền Tam Cốc',
        tours: ['tam-coc-bich-dong', 'ninh-binh-nui-nuoc-ren', 'ba-vung-xanh'] },
      { id: 'trang-an-ecorest', ten: 'Tràng An Ecorest Resort & Spa', loai: 'luu-tru', url: 'https://www.facebook.com/share/p/1EUjtDXMhQ/',
        tours: ['ninh-binh-nui-nuoc-ren', 'ba-vung-xanh', 'tam-coc-bich-dong'] },
      { id: 'bai-dinh-riverside', ten: 'Bái Đính Riverside Resort', loai: 'luu-tru', url: 'https://www.facebook.com/share/r/1T6tYq1wsx/',
        tours: ['hanh-huong-xanh'] },
      { id: 'wyndham-vedana', ten: 'Wyndham Grand Vedana Ninh Bình Resort', loai: 'luu-tru', url: 'https://www.facebook.com/share/v/1A94mpWAQ2/', tours: NB },
      { id: 'lagom', ten: 'Lagom Ninh Bình Homestay', loai: 'luu-tru', url: 'https://www.facebook.com/share/r/1FAhokiMGr/', tours: NB },
      { id: 'cuc-phuong-mineral', ten: 'Cúc Phương Mineral Retreat', loai: 'luu-tru', url: 'https://www.facebook.com/share/v/1ERU1Dcc2S/', tours: NB },
      { id: 'green-do-day', ten: 'Green Đó Đây', loai: 'luu-tru', url: 'https://www.facebook.com/share/r/1EAXqgE9oi/', tours: NB },
      { id: 'moc-lan', ten: 'Nhà hàng Mộc Lan, Ninh Bình', loai: 'an-uong', url: 'https://www.facebook.com/share/p/1AGj165Mdg/', tours: NB },
      { id: 'charm-ninh-binh', ten: 'Charm Ninh Bình Travel', loai: 'tour', url: 'https://www.facebook.com/share/r/1JzocCHYhM/', tours: NB },
      { id: 'canh-dong-vang', ten: 'Tour trẻ em «Cánh đồng vàng»', loai: 'tour', url: 'https://www.facebook.com/share/r/1F24eaUBTj/', tours: NB }
    ]
  };

  const OK = /^https:\/\/www\.facebook\.com\/share\/[a-z]\/[A-Za-z0-9_-]{6,40}\/?$/;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kind = (u) => (/\/share\/p\//.test(u) ? 'bài đăng' : 'video');

  /* các mục dành cho một tour, theo thứ tự nhóm */
  const forTour = (tourId) => {
    const D = global.FB_BAO_GIA;
    return Object.keys(D.nhom).map((k) => ({ key: k, ten: D.nhom[k], list: D.muc.filter((m) => m.loai === k && m.tours.indexOf(tourId) >= 0 && OK.test(m.url)) })).filter((g) => g.list.length);
  };

  /* khối HTML cho trang tour; rỗng khi tour không ở Ninh Bình */
  global.FbLinks = {
    forTour,
    count: (tourId) => forTour(tourId).reduce((s, g) => s + g.list.length, 0),
    html(tourId) {
      const gs = forTour(tourId), n = gs.reduce((s, g) => s + g.list.length, 0);
      if (!n) return '';
      return '<details class="tv-fb-box"><summary>Tra cứu báo giá qua Facebook <small>(' + n + ' nơi ở, ăn uống, tour tham khảo ở Ninh Bình)</small></summary>' +
        gs.map((g) => '<h5>' + esc(g.ten) + '</h5><ul>' + g.list.map((m) => '<li><a href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(m.ten) + '</a> <small>' +
          kind(m.url) + ' Facebook' + (m.dia ? ' · ' + esc(m.dia) : '') + '</small></li>').join('') + '</ul>').join('') +
        '<p class="note">' + esc(global.FB_BAO_GIA.ghiChu) + '</p></details>';
    }
  };
})(window);
