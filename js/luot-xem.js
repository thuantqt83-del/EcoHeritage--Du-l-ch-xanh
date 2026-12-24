/* Đếm và hiện số lượt xem ở chân trang.
 *  - Mỗi lần mở app (một phiên của trình duyệt) gửi MỘT lượt «xem» kèm mã ngẫu nhiên lưu trên máy (khoá eco_kh, bắt đầu bằng chữ k).
 *    Máy chủ chỉ ghi: ngày, số lượt, mã ẩn danh. KHÔNG ghi tên, số điện thoại, địa chỉ IP. Một máy tối đa 1 lượt/30 phút.
 *  - Các lần chuyển mục trong cùng phiên chỉ đọc số («dem»), không đếm thêm.
 *  - Không đếm khi mở trên máy của người làm (127.0.0.1, localhost, tệp .html mở trực tiếp) hoặc máy đã bấm tắt đếm bằng ?khongdem=1
 *    (bỏ tắt bằng ?khongdem=0). Muốn tự loại lượt của mình khỏi số liệu thì mở app một lần với đuôi ?khongdem=1.
 *  - Chưa nối máy chủ (ECO_CONFIG.apiUrl trống): chỉ đếm số lần mở trên máy này, hiện rõ là bản demo.
 */
(function () {
  'use strict';

  const API = () => ((window.ECO_CONFIG || {}).apiUrl || '').trim();
  const KEY_ID = 'eco_kh', KEY_TAT = 'eco_khong_dem', KEY_MAY = 'eco_luot_may', KEY_PHIEN = 'eco_da_dem';
  const so = (n) => (Number(n) || 0).toLocaleString('vi-VN');
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { s.setItem(k, v); return true; } catch (e) { return false; } };

  const laMayLamViec = () => /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || /\.localhost$/.test(location.hostname);

  function maMay() {
    let v = get(localStorage, KEY_ID);
    if (!/^k[a-z0-9]{9,31}$/.test(v || '')) {
      const b = new Uint8Array(10);
      (window.crypto || { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); } }).getRandomValues(b);
      v = 'k' + Array.from(b).map((x) => (x % 36).toString(36)).join('');
      set(localStorage, KEY_ID, v);
    }
    return v;
  }

  function veSo(c, demo) {
    ['ft-views', 'trang-views'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    el.innerHTML = demo
      ? '<span class="ft-eye" aria-hidden="true">👁</span> Bản demo: app đã mở <b>' + so(c.tong) + '</b> lần trên máy này'
      : '<span class="ft-eye" aria-hidden="true">👁</span> <b>' + so(c.tong) + '</b> lượt xem · <b>' + so(c.nguoi) + '</b> người xem' + (c.homNay ? ' · hôm nay <b>' + so(c.homNay) + '</b>' : '') + ' <small class="ft-note">· đếm ẩn danh, không ghi thông tin cá nhân</small>';
    });
  }

  async function goi(body) {
    try {
      const res = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      return await res.json();
    } catch (e) { return { ok: false }; }
  }

  async function chay() {
    const q = /[?&]khongdem=(\d)/.exec(location.search);
    if (q) set(localStorage, KEY_TAT, q[1] === '1' ? '1' : '0');
    const tat = get(localStorage, KEY_TAT) === '1';

    if (!API()) {   // bản demo: đếm trên máy này
      const da = get(sessionStorage, KEY_PHIEN) === '1';
      let n = Number(get(localStorage, KEY_MAY)) || 0;
      if (!da && !tat) { n++; set(localStorage, KEY_MAY, String(n)); set(sessionStorage, KEY_PHIEN, '1'); }
      veSo({ tong: n }, true);
      return;
    }
    let cu = null; try { cu = JSON.parse(get(localStorage, 'eco_luot_cuoi') || 'null'); } catch (e) { cu = null; }
    if (cu) veSo(cu, false);                        // máy chủ trả lời chậm: hiện ngay số của lần trước
    const dem = !tat && !laMayLamViec() && get(sessionStorage, KEY_PHIEN) !== '1';
    const j = await goi(dem ? { action: 'xem', kh: maMay() } : { action: 'dem' });
    if (!j || !j.ok || typeof j.tong !== 'number') return;   // máy chủ cũ chưa có chức năng này: không hiện gì
    if (dem) set(sessionStorage, KEY_PHIEN, '1');
    set(localStorage, 'eco_luot_cuoi', JSON.stringify({ tong: j.tong, nguoi: j.nguoi, homNay: j.homNay }));
    veSo(j, false);
  }

  document.addEventListener('DOMContentLoaded', chay);
  window.EcoLuotXem = { chay };
})();
