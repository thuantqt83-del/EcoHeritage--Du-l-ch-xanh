/* Nút «Mã QR» góc trái dưới: hiện mã QR có logo dẫn tới trang Heritage Go trên mạng (GitHub Pages) để khách quét bằng điện thoại. */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'qr-nut'; b.innerHTML = '📱 <span>Mã QR</span>'; b.setAttribute('aria-label', 'Hiện mã QR mở trang Heritage Go');
    const hop = document.createElement('div');
    hop.className = 'qr-hop'; hop.hidden = true; hop.setAttribute('role', 'dialog'); hop.setAttribute('aria-label', 'Mã QR trang Heritage Go');
    hop.innerHTML = '<div class="qr-the"><button type="button" class="qr-dong" aria-label="Đóng">×</button>' +
      '<img src="assets/qr/trang-web.png" alt="Mã QR mở trang Heritage Go" width="240" height="240">' +
      '<b>Quét để mở Heritage Go</b></div>';
    document.body.appendChild(b); document.body.appendChild(hop);

    // mỗi trang một mã riêng (khối cuối trang và hộp «Mã QR»); trang quản lí, trang người bán không hiện khối
    const khoi = document.getElementById('qr-trang');
    function theoTrang(id) {
      const rieng = id === 'du-lieu' || id === 'nguoi-ban';
      const chu = id === 'trang-chu' || rieng;
      const src = chu ? 'assets/qr/trang-web.png' : 'assets/qr/trang-' + id + '.png';
      const link = document.querySelector('.nav-links a[href="#' + id + '"]');
      const ten = chu || !link ? 'Quét để mở Heritage Go' : 'Quét để mở trang «' + link.textContent.trim() + '»';
      hop.querySelector('img').src = src; hop.querySelector('.qr-the b').textContent = ten;
      if (!khoi) return;
      khoi.hidden = rieng;
      khoi.querySelector('img').src = src; document.getElementById('qr-trang-ten').textContent = ten;
    }
    document.addEventListener('eco:page', (e) => theoTrang(e.detail));
    if (window.EcoPages && window.EcoPages.current()) theoTrang(window.EcoPages.current());
    b.addEventListener('click', (e) => { e.stopPropagation(); hop.hidden = false; });
    hop.addEventListener('click', (e) => { if (e.target === hop || e.target.closest('.qr-dong')) hop.hidden = true; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hop.hidden = true; });
  });
})();
