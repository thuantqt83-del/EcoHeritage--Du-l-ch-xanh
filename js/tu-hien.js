/* Hiệu ứng tự hiện (24/12/2026): tiêu đề, khối và thẻ hiện dần từ dưới lên khi cuộn tới hoặc khi chuyển trang.
 * Như lật trang và video, cố ý không theo «giảm chuyển động» của máy. Không có IntersectionObserver thì nội dung hiện ngay. */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  const CHON = 'main .container > *, main .cx-card, main .ln-card, main .ds-card, main .hs-card, main .card, main .tour-cards > *, main .ck-grid > *, main .ck-kpi > *';
  const BO = '.map-sec, .leaflet-container, .tv, .cx-bar, #viewer, dialog, .reveal, [aria-live]';   // vùng phát video, bản đồ, chat: để nguyên
  let daXet = new WeakSet();

  const io = new IntersectionObserver((es) => {
    let n = 0;   // các khối vào màn hình cùng lúc hiện lệch nhau một nhịp ngắn
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      el.style.animationDelay = Math.min(n++, 6) * 90 + 'ms';
      el.classList.replace('th-cho', 'th-in');
    });
  }, { rootMargin: '0px 0px -40px 0px' });

  function quet() {
    document.querySelectorAll(CHON).forEach((el) => {
      if (daXet.has(el) || el.closest(BO) || el.querySelector(CHON.replace(/main /g, ':scope '))) return;   // khối chứa thẻ: để từng thẻ hiện
      daXet.add(el);
      el.classList.remove('th-in');
      el.classList.add('th-cho');
      io.observe(el);
    });
  }

  document.addEventListener('animationend', (e) => {
    if (e.animationName !== 'tu-hien') return;
    e.target.classList.remove('th-in');
    e.target.style.animationDelay = '';
  });
  document.addEventListener('eco:page', () => { daXet = new WeakSet(); quet(); });   // vào trang nào thì trang đó hiện lại
  document.addEventListener('DOMContentLoaded', () => {
    let hen = 0;
    const main = document.querySelector('main');
    if (main) new MutationObserver(() => { if (!hen) hen = requestAnimationFrame(() => { hen = 0; quet(); }); }).observe(main, { childList: true, subtree: true });
    quet();
  });
})();
