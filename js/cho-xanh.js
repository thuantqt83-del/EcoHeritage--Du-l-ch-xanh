/* Chợ xanh: xem sản phẩm, bỏ vào giỏ, khách chọn cách nhận hàng và cách thanh toán, gửi đơn tới người bán.
 * Dữ liệu sản phẩm: mẫu ở js/cho-xanh-data.js; hàng thật nằm ở trang «SanPham» của bảng tính (xem Code.gs), thêm hàng không phải sửa mã. App KHÔNG thu tiền: khách trả trực tiếp cho người bán (tiền mặt khi nhận hoặc chuyển khoản).
 * Đơn gửi theo từng người bán (một giỏ nhiều người bán thì tách nhiều đơn). Có ECO_CONFIG.apiUrl thì ghi vào trang «DonHang»
 * của bảng tính Google; chưa có thì lưu ở trình duyệt (khoá eco_orders, bản demo).
 * Người bán nhận và xác nhận đơn ngay trong app, khách theo dõi đơn: xem js/don-hang.js. Khách phải tick đồng ý chia sẻ liên hệ cho cơ sở.
 */
(function () {
  'use strict';

  const D = window.CHO_XANH;
  if (!D) return;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => Math.round(n).toLocaleString('vi-VN') + ' đ';
  const API = () => ((window.ECO_CONFIG || {}).apiUrl || '').trim();
  const KEY_CART = 'eco_cart', KEY_ORD = 'eco_orders';

  const costs = () => (window.Eco && window.Eco.SITE_COST) || {};
  const D0 = { ban: D.ban.slice(), sp: D.sp.slice() };   // danh mục mẫu có sẵn trong app (js/cho-xanh-data.js)
  let banBy = {}, spBy = {};
  function lapChiMuc() {   // dựng lại bảng tra theo D.ban, D.sp hiện tại; giá «diem:<mã>» đổi thành giá vé trong bảng giá tour
    D.sp.forEach((p) => { if (typeof p.gia === 'string') p.gia = costs()[p.gia.replace('diem:', '')] || 0; });
    banBy = Object.fromEntries(D.ban.map((b) => [b.id, b]));
    spBy = Object.fromEntries(D.sp.map((p) => [p.id, p]));
  }
  lapChiMuc();

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let lastOrder = null;
  const state = { nhom: 'all', vung: 'all', q: '', cart: load(KEY_CART, []) };
  const regions = () => window.REGIONS || { 'ha-nam': 'Hà Nam', 'nam-dinh': 'Nam Định', 'ninh-binh': 'Ninh Bình' };

  /* ---------- danh mục hàng từ máy chủ (trang «SanPham» trong bảng tính): thêm hàng không phải sửa mã ----------
   * Hàng mẫu ở cho-xanh-data.js vẫn hiện (trừ khi máy chủ báo bỏ hoặc ẩn từng mã); hàng ở bảng tính được thêm vào, trùng mã thì bản ở bảng tính thắng.
   * Mọi dữ liệu từ máy chủ đều được làm sạch ở đây trước khi hiện. Lưu bản gần nhất ở trình duyệt để mất mạng vẫn xem được. */
  const KEY_CAT = 'eco_cat';
  const cat = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);
  const maOk = (v) => /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/.test(String(v || ''));
  const anhOk = (u) => /^https:\/\/[^\s"'<>\\]{4,500}$/.test(u) || (/^assets\/[A-Za-z0-9_\-\/.]{3,120}$/.test(u) && u.indexOf('..') < 0);

  function sachSp(p) {
    if (!p || !maOk(p.id) || !maOk(p.ban) || !cat(p.ten, 80) || !D.nhom[p.nhom]) return null;
    let gia = p.gia;
    if (!(typeof gia === 'string' && /^diem:[a-z0-9-]+$/.test(gia))) { gia = Number(gia); if (!isFinite(gia) || gia < 0 || gia > 1e9) return null; }
    const giao = (Array.isArray(p.giao) ? p.giao : []).filter((k) => D.giao[k]);
    const anh = cat(p.anh, 500);
    const o = { id: p.id, ten: cat(p.ten, 80), nhom: p.nhom, ban: p.ban, gia, dv: cat(p.dv, 30) || 'phần', mo_ta: cat(p.mo_ta, 400),
      giao: giao.length ? giao : [p.nhom === 'trai-nghiem' ? 'tai-diem' : 'tai-co-so'] };
    if (anh && anhOk(anh)) { o.anh = anh; if (p.anh_that === true) o.anh_that = true; }
    if (cat(p.bieu_tuong, 8)) o.bieu_tuong = cat(p.bieu_tuong, 8);
    if (cat(p.mua, 80)) o.mua = cat(p.mua, 80);
    return o;
  }

  function sachBan(b) {
    if (!b || !maOk(b.id)) return null;
    const o = { id: b.id };
    if (cat(b.ten, 80)) o.ten = cat(b.ten, 80);
    if (cat(b.dia, 80)) o.dia = cat(b.dia, 80);
    if (regions()[b.vung]) o.vung = b.vung;
    if (['mau', 'da-lien-he', 'da-xac-nhan'].indexOf(b.trangThai) >= 0) o.trangThai = b.trangThai;
    if (/^\d{4}-\d{2}-\d{2}$/.test(b.ngayXacNhan || '')) o.ngayXacNhan = b.ngayXacNhan;
    return o;
  }

  function hopNhat(srv) {
    const bo = srv.hangMau === 'bo';
    const ban = new Map((bo ? [] : D0.ban).map((b) => [b.id, Object.assign({}, b)]));
    (Array.isArray(srv.ban) ? srv.ban : []).map(sachBan).filter(Boolean).forEach((b) => ban.set(b.id, Object.assign({}, ban.get(b.id) || {}, b)));
    const sp = new Map((bo ? [] : D0.sp).map((p) => [p.id, Object.assign({}, p)]));
    (Array.isArray(srv.an) ? srv.an : []).forEach((id) => sp.delete(id));
    (Array.isArray(srv.sp) ? srv.sp : []).map(sachSp).filter(Boolean).forEach((p) => sp.set(p.id, p));
    sp.forEach((p) => { if (!ban.has(p.ban)) ban.set(p.ban, { id: p.ban }); });
    ban.forEach((b, id) => { b.ten = b.ten || 'Cơ sở ' + id; b.dia = b.dia || ''; b.vung = b.vung || ''; });
    D.ban = Array.from(ban.values());
    D.sp = Array.from(sp.values());
    D.dangNhap = (Array.isArray(srv.dangNhap) ? srv.dangNhap : []).filter((x) => x && maOk(x.id) && cat(x.ten, 80)).map((x) => ({ id: x.id, ten: cat(x.ten, 80) }));
  }

  function apDungDanhMuc(srv) {
    hopNhat(srv);
    lapChiMuc();
    state.cart = state.cart.filter(conBan);
    persist();
    if ($('#cx-list')) { renderList(); if ($('#cx-dialog') && $('#cx-dialog').open) renderCart(); }
    document.dispatchEvent(new CustomEvent('eco:catalog'));
  }

  async function taiDanhMuc() {
    const luu = load(KEY_CAT, null);
    if (luu && luu.srv) apDungDanhMuc(luu.srv);
    if (!API()) return;
    try {
      const res = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sanpham' }) });
      const j = await res.json();
      if (j && j.ok && Array.isArray(j.sp)) { save(KEY_CAT, { t: Date.now(), srv: j }); apDungDanhMuc(j); }
    } catch (e) { /* mất mạng hoặc máy chủ cũ: giữ danh mục đang có */ }
  }

  /* ---------- danh sách sản phẩm ---------- */
  function renderFilters() {
    const nh = [['all', 'Tất cả']].concat(Object.entries(D.nhom).map(([k, v]) => [k, v.ten]));
    $('#cx-nhom').innerHTML = nh.map(([k, t]) => '<button type="button" class="fchip" data-nhom="' + k + '" aria-pressed="' + (state.nhom === k) + '">' + esc(t) + '</button>').join('');
    const vg = [['all', 'Cả ba tỉnh']].concat(Object.entries(regions()));
    $('#cx-vung').innerHTML = vg.map(([k, t]) => '<button type="button" class="fchip" data-vung="' + k + '" aria-pressed="' + (state.vung === k) + '">' + esc(t) + '</button>').join('');
  }

  function media(p) {
    const nh = D.nhom[p.nhom];
    const tag = p.anh && !p.anh_that ? '<em class="cx-ill">Ảnh minh hoạ</em>' : '';
    if (p.anh) return '<div class="cx-media"><img src="' + esc(p.anh) + '" alt="' + esc(p.ten) + (p.anh_that ? '' : ' (ảnh minh hoạ)') + '" loading="lazy" width="480" height="270">' + tag + '</div>';
    return '<div class="cx-media cx-tile" style="--c:' + nh.mau + '"><span aria-hidden="true">' + (p.bieu_tuong || '🌿') + '</span>' + (p.anh_sau ? '<em class="cx-ill">Ảnh thật đang cập nhật</em>' : '') + '</div>';
  }

  /* nhãn nguồn giá: «Giá thật» chỉ khi có phiếu ghi giá của cơ sở; hàng mẫu ghi rõ «Giá mẫu» */
  function nguonGia(p) {
    if (p.nguon_gia === 'phieu-gia') return '<span class="cx-gia cx-gia-that">Giá thật</span>';
    if (p.nguon_gia === 'phieu-thong-tin') return '';
    return '<span class="cx-gia cx-gia-mau" title="Giá minh hoạ">Giá mẫu</span>';
  }
  const videoLink = (p) => (p.video && anhOk(p.video) ? '<a class="cx-video" href="' + esc(p.video) + '" target="_blank" rel="noopener noreferrer">Xem video</a>' : '');

  // giá ghi theo gói: «35.000 đ/500 g»; hàng chia loại ghi giá của từng gói; hàng có khoảng mà không chia loại ghi «từ a – b đ»
  const giaThe = (p) => (p.loai ? p.loai.map((l) => '<span class="cx-goi">' + vnd(l.gia) + '<small>/' + esc(l.ten) + '</small></span>').join('')
    : (p.tu && p.gia_toi ? 'từ ' + Number(p.gia).toLocaleString('vi-VN') + ' – ' + vnd(p.gia_toi) : vnd(p.gia)) + '<small>/' + esc(p.dv) + '</small>');

  function renderList() {
    const q = state.q.trim().toLowerCase();
    const list = D.sp.filter((p) => {
      const b = banBy[p.ban];
      return (state.nhom === 'all' || p.nhom === state.nhom) && (state.vung === 'all' || b.vung === state.vung) &&
        (!q || (p.ten + ' ' + p.mo_ta + ' ' + b.ten + ' ' + b.dia).toLowerCase().includes(q));
    });
    $('#cx-count').textContent = list.length + ' sản phẩm';
    const laMau = (p) => (banBy[p.ban].trangThai || 'mau') === 'mau';   // hàng cơ sở thật lên trước, hàng minh hoạ xuống cuối
    list.sort((a, b) => Number(laMau(a)) - Number(laMau(b)));
    const dauMau = list.findIndex(laMau);
    $('#cx-list').innerHTML = list.map((p, i) => {
      const b = banBy[p.ban], nh = D.nhom[p.nhom], exp = p.nhom === 'trai-nghiem';
      return (i === dauMau ? '<h3 class="cx-vach">Hàng minh họa của cơ sở đang mời tham gia (dữ liệu mẫu)</h3>' : '') +
        '<article class="cx-card">' + media(p) +
        '<div class="cx-body"><span class="cx-cat" style="--c:' + nh.mau + '">' + esc(nh.ten) + '</span>' +
        '<h3>' + esc(p.ten) + '</h3>' +
        '<p class="cx-desc">' + esc(p.mo_ta) + '</p>' +
        '<p class="cx-ban">' + esc(b.ten) + ' · ' + esc(b.dia) + ', ' + esc(regions()[b.vung] || '') + '</p>' +
        (p.mua ? '<p class="cx-mua">' + esc(p.mua) + '</p>' : '') +
        '<p class="cx-nguon">' + nguonGia(p) + videoLink(p) + '</p>' +
        '<div class="cx-foot"><b>' + giaThe(p) + '</b>' +
        '<div class="cx-chon">' + (p.loai ? '<select class="cx-loai" aria-label="Chọn loại ' + esc(p.ten) + '">' + p.loai.map((l) => '<option value="' + esc(l.ten) + '">' + vnd(l.gia) + '/' + esc(l.ten) + '</option>').join('') + '</select>' : '') +
        '<span class="cx-step"><button type="button" data-sl="-1" aria-label="Bớt số lượng">−</button><b class="cx-sl">1</b><button type="button" data-sl="1" aria-label="Thêm số lượng">+</button></span>' +
        '<button type="button" class="btn btn-primary btn-sm" data-add="' + p.id + '">' + (exp ? 'Đặt chỗ' : 'Thêm vào giỏ') + '</button></div></div></div></article>';
    }).join('') || '<p class="cx-empty">Chưa có sản phẩm phù hợp. Bạn thử bỏ bớt bộ lọc.</p>';
  }

  /* ---------- giỏ hàng ---------- */
  const cartCount = () => state.cart.reduce((s, i) => s + i.qty, 0);
  const loaiCua = (i) => { const p = spBy[i.id]; return p && p.loai ? p.loai.find((l) => l.ten === i.loai) : null; };
  const conBan = (i) => !!spBy[i.id] && (!spBy[i.id].loai || !!loaiCua(i));
  const giaCua = (i) => (loaiCua(i) || spBy[i.id]).gia;
  const tenCua = (i) => spBy[i.id].ten + (loaiCua(i) ? ' (' + i.loai + ')' : '');
  const cartTotal = () => state.cart.reduce((s, i) => s + i.qty * giaCua(i), 0);
  function persist() { save(KEY_CART, state.cart); renderBar(); }

  function add(id, d, loai) {
    const it = state.cart.find((i) => i.id === id && (i.loai || '') === (loai || ''));
    if (it) it.qty = Math.max(0, Math.min(99, it.qty + d)); else if (d > 0) state.cart.push(Object.assign({ id, qty: Math.min(99, d) }, loai ? { loai } : {}));
    state.cart = state.cart.filter((i) => i.qty > 0);
    persist();
  }

  function renderBar() {
    const bar = $('#cx-bar'), n = cartCount();
    bar.hidden = !n;
    $('#cx-bar-text').textContent = n ? 'Giỏ hàng: ' + n + ' mục · ' + vnd(cartTotal()) : '';
  }

  /* ---------- hộp thoại giỏ hàng và đặt mua ---------- */
  const groups = () => {   // gom theo người bán: mỗi người bán một đơn
    const m = new Map();
    state.cart.forEach((i) => { const p = spBy[i.id]; (m.get(p.ban) || m.set(p.ban, []).get(p.ban)).push({ p, qty: i.qty, loai: i.loai || '', gia: giaCua(i), ten: tenCua(i) }); });
    return Array.from(m.entries()).map(([ban, items]) => {
      let opts = items.map((x) => x.p.giao).reduce((a, g) => a.filter((k) => g.includes(k)));
      if (!opts.length) opts = ['tai-co-so'];   // giỏ trộn nhiều kiểu: hẹn nhận tại cơ sở
      return { ban: banBy[ban], items, opts, total: items.reduce((s, x) => s + x.qty * x.gia, 0) };
    });
  };

  function renderCart() {
    const gs = groups();
    $('#cx-items').innerHTML = gs.map((g) =>
      '<div class="cx-grp" data-ban="' + g.ban.id + '"><h4>' + esc(g.ban.ten) + '<small>' + esc(g.ban.dia) + '</small></h4>' +
      g.items.map((x) => '<div class="cx-line"><span>' + esc(x.ten) + '<small>' + vnd(x.gia) + '/' + esc(x.loai || x.p.dv) + '</small></span>' +
        '<span class="cx-step"><button type="button" data-d="-1" data-id="' + x.p.id + '" data-loai="' + esc(x.loai) + '" aria-label="Bớt một">−</button><b>' + x.qty + '</b>' +
        '<button type="button" data-d="1" data-id="' + x.p.id + '" data-loai="' + esc(x.loai) + '" aria-label="Thêm một">+</button></span><b class="cx-sub">' + vnd(x.qty * x.gia) + '</b></div>').join('') +
      '<label class="field">Cách nhận<select data-giao="' + g.ban.id + '">' + g.opts.map((k) => '<option value="' + k + '">' + esc(D.giao[k]) + '</option>').join('') + '</select></label></div>').join('');
    $('#cx-total').textContent = 'Tạm tính: ' + vnd(cartTotal()) + ' (chưa gồm phí giao nếu có)' + (state.cart.some((i) => spBy[i.id] && spBy[i.id].tu && !spBy[i.id].loai) ? '. Có hàng báo giá theo khoảng: tạm tính theo mức thấp nhất, giá chốt khi cơ sở xác nhận đơn.' : '');
    const cartEmpty = !gs.length;
    $('#cx-empty').hidden = !cartEmpty;
    $('#cx-form').hidden = cartEmpty;
    syncFields();
  }

  function syncFields() {   // chỉ hỏi địa chỉ khi có đơn giao đi; chỉ hỏi ngày khi có trải nghiệm
    const giao = $$('#cx-items [data-giao]').map((s) => s.value);
    $('#cx-addr-wrap').hidden = !giao.some((k) => k === 'tan-noi' || k === 'chuyen-phat');
    $('#cx-date-wrap').hidden = !state.cart.some((i) => spBy[i.id].nhom === 'trai-nghiem');
  }

  function openCart() {
    const dlg = $('#cx-dialog');
    $('#cx-done').hidden = true; $('#cx-main').hidden = false; $('#cx-err').hidden = true;
    renderCart();
    if (!dlg.open) dlg.showModal();
  }

  async function send() {
    const err = $('#cx-err'), btn = $('#cx-send');
    const name = $('#cx-name').value.trim(), contact = $('#cx-contact').value.trim(), addr = $('#cx-addr').value.trim();
    const fail = (t) => { err.textContent = t; err.hidden = false; };
    if (!name || !contact) return fail('Vui lòng nhập họ tên và số điện thoại hoặc Zalo.');
    if (!/^[+0-9 .-]{8,15}$/.test(contact) && !/zalo/i.test(contact)) return fail('Số điện thoại chưa đúng, bạn kiểm tra lại giúp.');
    if (!$('#cx-addr-wrap').hidden && !addr) return fail('Bạn chọn giao tận nơi hoặc gửi chuyển phát nên cần nhập địa chỉ nhận hàng.');
    if (!$('#cx-agree').checked) return fail('Bạn tick đồng ý chia sẻ họ tên, số liên hệ cho cơ sở bán để họ xác nhận đơn nhé.');
    const pay = ($('input[name="cx-pay"]:checked') || {}).value || 'khi-nhan';
    const gs = groups();
    if (!gs.length) return fail('Giỏ hàng đang trống.');
    err.hidden = true; btn.disabled = true;
    const base = Date.now().toString(36).toUpperCase();
    const recs = gs.map((g, n) => {
      const giao = ($('#cx-items [data-giao="' + g.ban.id + '"]') || {}).value || g.opts[0];
      return {
        id: base + '-' + (n + 1), at: new Date().toISOString(), banId: g.ban.id, ban: g.ban.ten + ' · ' + g.ban.dia,
        items: g.items.map((x) => x.ten + ' ×' + x.qty + ' ' + x.p.dv).join('; '), soLuong: g.items.reduce((s, x) => s + x.qty, 0), tienHang: g.total,
        giao: D.giao[giao], thanhToan: D.thanhToan[pay], name, contact, address: giao === 'tan-noi' || giao === 'chuyen-phat' ? addr : '',
        date: $('#cx-date-wrap').hidden ? '' : $('#cx-date').value || '', note: $('#cx-note').value.trim(), dongY: true
      };
    });
    let ok = 0, msg = '';
    if (API()) {
      for (const r of recs) {
        try {
          const res = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: 'dathang' }, r)) });
          const j = await res.json();
          if (j.ok) { ok++; state.cart = state.cart.filter((i) => spBy[i.id].ban !== r.banId); } else { msg = j.loi || ''; break; }
        } catch (e) { break; }
      }
    } else {
      const old = load(KEY_ORD, []); save(KEY_ORD, old.concat(recs).slice(-300)); ok = recs.length; state.cart = [];
    }
    btn.disabled = false; persist();
    if (ok < recs.length) {
      renderCart();
      return fail(ok ? 'Đã gửi ' + ok + '/' + recs.length + ' đơn. Phần còn lại chưa gửi được, bạn bấm gửi lại sau ít phút.' : (msg || 'Chưa gửi được, bạn thử lại sau ít phút.'));
    }
    const s4 = contact.toLowerCase().replace(/[^a-z0-9]/g, '').slice(-4);
    lastOrder = API() ? { ma: base, s4 } : null;
    if (lastOrder && window.EcoDon) window.EcoDon.nho(lastOrder);
    $('#cx-track').hidden = !lastOrder;
    $('#cx-done-text').innerHTML = API()
      ? 'Đã gửi <b>' + recs.length + ' đơn</b> đến cơ sở bán. Mã đơn: <b>' + esc(base) + '</b> (kèm 4 số cuối điện thoại bạn vừa để lại để tra cứu).<br>Cơ sở nhận hoặc từ chối đơn ngay trong ứng dụng; bạn xem kết quả ở mục «Theo dõi đơn» (bấm nút bên dưới).' +
        (pay === 'chuyen-khoan' ? ' Nếu chọn chuyển khoản, cơ sở sẽ nhắn số tài khoản sau khi nhận đơn.' : ' Bạn trả tiền khi nhận hàng hoặc khi đến trải nghiệm.') + '<br><small>Heritage Go không thu tiền thay người bán.</small>'
      : 'Đã lưu <b>' + recs.length + ' đơn</b> trên máy này (bản demo, chưa nối máy chủ nên chưa gửi tới cơ sở). Mã đơn: <b>' + esc(base) + '</b>.<br><small>Heritage Go không thu tiền thay người bán.</small>';
    ['cx-name', 'cx-contact', 'cx-addr', 'cx-note', 'cx-date'].forEach((id) => { $('#' + id).value = ''; });
    $('#cx-agree').checked = false;
    $('#cx-main').hidden = true; $('#cx-done').hidden = false;
    document.dispatchEvent(new CustomEvent('eco:order'));
  }

  /* ---------- gắn sự kiện ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#cx-list')) return;
    taiDanhMuc();   // danh mục lưu lần trước dùng ngay; bản mới từ máy chủ thay vào khi tải xong
    state.cart = state.cart.filter(conBan);
    renderFilters(); renderList(); renderBar();
    $('#cx-nhom').addEventListener('click', (e) => { const b = e.target.closest('[data-nhom]'); if (b) { state.nhom = b.dataset.nhom; renderFilters(); renderList(); } });
    $('#cx-vung').addEventListener('click', (e) => { const b = e.target.closest('[data-vung]'); if (b) { state.vung = b.dataset.vung; renderFilters(); renderList(); } });
    $('#cx-q').addEventListener('input', (e) => { state.q = e.target.value; renderList(); });
    $('#cx-list').addEventListener('click', (e) => {
      const sl = e.target.closest('[data-sl]');
      if (sl) { const o = sl.parentNode.querySelector('.cx-sl'); o.textContent = Math.max(1, Math.min(99, Number(o.textContent) + Number(sl.dataset.sl))); return; }
      const b = e.target.closest('[data-add]'); if (!b) return;
      const the = b.closest('.cx-card'), chon = the.querySelector('.cx-loai');
      add(b.dataset.add, Number(the.querySelector('.cx-sl').textContent), chon ? chon.value : ''); the.querySelector('.cx-sl').textContent = '1';
      b.textContent = '✓ Đã thêm'; setTimeout(() => { b.textContent = spBy[b.dataset.add].nhom === 'trai-nghiem' ? 'Đặt chỗ' : 'Thêm vào giỏ'; }, 1200);
    });
    $('#cx-open').addEventListener('click', openCart);
    $('#cx-items').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { add(b.dataset.id, Number(b.dataset.d), b.dataset.loai); renderCart(); } });
    $('#cx-items').addEventListener('change', (e) => { if (e.target.matches('[data-giao]')) syncFields(); });
    $('#cx-close').addEventListener('click', () => $('#cx-dialog').close());
    $('#cx-close2').addEventListener('click', () => $('#cx-dialog').close());
    $('#cx-keep').addEventListener('click', () => $('#cx-dialog').close());
    $('#cx-send').addEventListener('click', send);
    $('#cx-track').addEventListener('click', () => { $('#cx-dialog').close(); document.dispatchEvent(new CustomEvent('eco:theo-doi', { detail: lastOrder || {} })); });
  });
})();
