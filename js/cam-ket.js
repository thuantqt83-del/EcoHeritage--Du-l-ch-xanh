/* Trang «Đối tác và cam kết»: hồ sơ đối tác (từ cho-xanh-data.js và trang NguoiBan của bảng tính), phí nền tảng, form đánh giá sau trải nghiệm.
 * Đánh giá: có ECO_CONFIG.apiUrl thì gửi lên bảng tính của người quản lí (trang DanhGia); chưa có thì lưu ở trình duyệt (khoá eco_reviews).
 * Trạng thái đối tác và hồ sơ sửa ở cho-xanh-data.js (trangThai, hoSo), không sửa ở đây.
 */
(function () {
  'use strict';

  const D = window.CHO_XANH, Eco = window.Eco, REGIONS = window.REGIONS || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const API = () => ((window.ECO_CONFIG || {}).apiUrl || '').trim();

  const TT = {
    'mau': { ten: 'Mẫu, chưa liên hệ', cls: 'mau' },
    'da-lien-he': { ten: 'Đã liên hệ', cls: 'lh' },
    'da-xac-nhan': { ten: 'Đã xác nhận hợp tác', cls: 'xn' }
  };
  const HO_SO = [['thongTin', 'Phiếu thông tin'], ['xacNhan', 'Thư xác nhận hợp tác'], ['anh', 'Ảnh cơ sở'], ['bangGia', 'Bảng giá thật']];

  /* ---------- A2: hồ sơ đối tác ---------- */
  const st = { tt: 'all' };
  const ttOf = (b) => (TT[b.trangThai] ? b.trangThai : 'mau');

  function partners() {
    if (!D) return [];
    return D.ban.map((b) => {
      const sp = D.sp.filter((p) => p.ban === b.id);
      const nhom = Array.from(new Set(sp.map((p) => (D.nhom[p.nhom] || {}).ten).filter(Boolean)));
      const hs = b.hoSo || {};
      return { b, sp, nhom, tt: ttOf(b), hs, soHoSo: HO_SO.filter(([k]) => hs[k]).length };
    });
  }

  function renderPartners() {
    const box = $('#ck-list');
    if (!box) return;
    const all = partners();
    const n = (k) => all.filter((p) => p.tt === k).length;
    $('#ck-kpi').innerHTML = [
      ['Cơ sở trong danh sách', all.length], ['Đã xác nhận hợp tác', n('da-xac-nhan')], ['Đã liên hệ', n('da-lien-he')], ['Còn là dữ liệu mẫu', n('mau')]
    ].map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>').join('');
    $('#ck-tt').innerHTML = [['all', 'Tất cả']].concat(Object.entries(TT).map(([k, v]) => [k, v.ten]))
      .map(([k, l]) => '<button type="button" class="chip' + (st.tt === k ? ' on' : '') + '" data-tt="' + k + '" aria-pressed="' + (st.tt === k) + '">' + esc(l) + '</button>').join('');
    const list = all.filter((p) => st.tt === 'all' || p.tt === st.tt);
    const card = (p) =>
      '<article class="ck-card ' + TT[p.tt].cls + '"><span class="ck-badge ' + TT[p.tt].cls + '">' + esc(TT[p.tt].ten) + '</span>' +
      '<h4>' + esc(p.b.ten) + '</h4><p class="ck-loc">' + esc(p.b.dia) + ' · ' + esc(REGIONS[p.b.vung] || '') + '</p>' +
      '<p class="ck-what">' + esc(p.nhom.join(', ') || 'Chưa có sản phẩm') + ' · ' + p.sp.length + ' sản phẩm trong Chợ xanh</p>' +
      '<ul class="ck-doc">' + HO_SO.map(([k, l]) => '<li class="' + (p.hs[k] ? 'y' : 'n') + '">' + (p.hs[k] ? '✓ ' : '○ ') + esc(l) + '</li>').join('') + '</ul>' +
      '<small>' + p.soHoSo + '/4 hồ sơ' + (p.b.ngayXacNhan ? ' · xác nhận ngày ' + esc(p.b.ngayXacNhan) : '') + '</small></article>';
    const that = list.filter((p) => p.tt !== 'mau'), mau = list.filter((p) => p.tt === 'mau');
    box.innerHTML = that.map(card).join('') +
      (mau.length ? '<details class="ck-moi"' + (st.tt === 'mau' ? ' open' : '') + '><summary>Đang mời tham gia (' + mau.length + ' cơ sở, dữ liệu mẫu, chưa liên hệ)</summary><div class="ck-grid">' + mau.map(card).join('') + '</div></details>' : '') ||
      '<p class="cx-empty">Chưa có cơ sở nào ở trạng thái này.</p>';
  }

  /* ---------- A4: phí nền tảng lấy từ cùng nguồn với báo giá ---------- */
  function fee() {
    const A = Eco && Eco.ASSUMPTIONS;
    if (!A) return;
    const el = $('#ck-fee'), sv = $('#ck-svc');
    if (el) el.textContent = Math.round(A.COMMISSION * 100) + '%';   // hoa hồng thu từ đối tác
    if (sv) sv.textContent = Math.round(A.FEE * 100) + '%';          // phí dịch vụ: nay do đối tác trả (chốt 07/12/2026), không cộng vào giá khách
    const tt = $('#ck-total');
    if (tt) tt.textContent = Math.round((A.COMMISSION + A.FEE) * 100) + '%';
  }

  /* ---------- A3: đánh giá sau trải nghiệm ---------- */
  const QS = [['giaDung', 'Giá đúng như báo giá'], ['nguoiDan', 'Người dân đón tiếp thân thiện'], ['xanh', 'Hoạt động xanh (ít rác, tôn trọng thiên nhiên)']];
  const form = { sao: 0 };

  function stars(id, name, label) {
    return Array.from({ length: 5 }, (_, i) => {
      const v = 5 - i;
      return '<label class="ck-star"><input type="radio" name="' + name + '" value="' + v + '"><span aria-hidden="true">★</span><span class="sr">' + v + ' sao</span></label>';
    }).join('');
  }

  function initReview() {
    const f = $('#ck-form');
    if (!f) return;
    const tours = (Eco && (Eco.ALL_TOURS || Eco.TOURS)) || [];
    $('#ck-tour').innerHTML = tours.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>').join('') + '<option value="cho-xanh">Mua hàng ở Chợ xanh</option>';
    $('#ck-sao').innerHTML = stars('ck-sao', 'sao');
    $('#ck-q').innerHTML = QS.map(([k, l]) => '<div class="ck-qrow"><span>' + esc(l) + '</span><div class="ck-stars-s" data-q="' + k + '">' +
      stars(k, 'q-' + k) + '</div></div>').join('');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#ck-err'), ok = $('#ck-ok');
      err.hidden = true; ok.hidden = true;
      const pick = (name) => Number(($('input[name="' + name + '"]:checked', f) || {}).value || 0);
      const sao = pick('sao');
      if (!sao) { err.textContent = 'Bạn chọn số sao hài lòng chung giúp mình nhé.'; err.hidden = false; return; }
      const tourId = $('#ck-tour').value, tour = tours.find((t) => t.id === tourId);
      const rec = {
        id: Date.now().toString(36), at: new Date().toISOString(), tourId, tourName: tour ? tour.name : 'Chợ xanh',
        thatSu: $('#ck-that').value, sao, giaDung: pick('q-giaDung'), nguoiDan: pick('q-nguoiDan'), xanh: pick('q-xanh'),
        nhanXet: $('#ck-note').value.trim(), ten: $('#ck-ten').value.trim(), website: $('#ck-web').value
      };
      const btn = $('button[type=submit]', f);
      btn.disabled = true;
      let sent = true;
      if (API()) {
        try {
          const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: 'danhgia' }, rec)) });
          sent = !!(await r.json()).ok;
        } catch (x) { sent = false; }
      } else {
        try {
          const list = JSON.parse(localStorage.getItem('eco_reviews') || '[]');
          list.push(rec); localStorage.setItem('eco_reviews', JSON.stringify(list.slice(-500)));
        } catch (x) { sent = false; }
      }
      btn.disabled = false;
      if (!sent) { err.textContent = 'Chưa gửi được, bạn thử lại sau ít phút.'; err.hidden = false; return; }
      document.dispatchEvent(new CustomEvent('eco:review'));
      ok.hidden = false;
      ok.textContent = 'Cảm ơn bạn. Đã ' + (API() ? 'gửi đánh giá đến đội thi.' : 'ghi nhận đánh giá (bản demo, lưu trên máy này).');
      f.reset();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderPartners(); fee(); initReview();
    document.addEventListener('eco:catalog', renderPartners);   // danh mục cơ sở và hàng cập nhật từ bảng tính
    const tt = $('#ck-tt');
    if (tt) tt.addEventListener('click', (e) => { const b = e.target.closest('[data-tt]'); if (b) { st.tt = b.dataset.tt; renderPartners(); } });
  });
})();
