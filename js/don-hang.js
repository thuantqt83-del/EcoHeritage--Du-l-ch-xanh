/* Đơn hàng Chợ xanh sau khi khách bấm «Đặt chỗ»: hai phía cùng thao tác ngay trong app (không qua email).
 *  1) KHÁCH: «Theo dõi đơn của bạn» (cuối trang Chợ xanh): nhập mã đơn + 4 số cuối điện thoại → xem trạng thái, xác nhận đã nhận hàng, hủy, báo vấn đề.
 *  2) NGƯỜI BÁN: trang «Dành cho người bán» (#trang-nguoi-ban): chọn cơ sở + mã truy cập do EcoHeritage cấp → xem đơn của mình,
 *     bấm Nhận đơn / Từ chối / Đã xong / Khách không đến. Số liên hệ của khách chỉ hiện đầy đủ sau khi nhận đơn.
 *     Mục «Hàng của tôi»: người bán tự thêm, sửa giá, tạm ẩn hàng của cơ sở mình (js/hang-cua-toi.js).
 *     Trang tự tải lại 45 giây một lần khi đang mở; có đơn mới thì báo bằng chuông, tiêu đề tab và (nếu bật) thông báo của trình duyệt.
 * Mọi thao tác đi qua Google Apps Script (ECO_CONFIG.apiUrl); chưa nối máy chủ thì hai phần này chỉ báo «bản demo».
 * Phí nền tảng do MÁY CHỦ tính (Code.gs, khối PHI); app chỉ hiển thị số máy chủ trả về.
 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN') + ' đ';
  const API = () => ((window.ECO_CONFIG || {}).apiUrl || '').trim();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } };
  const gioVN = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  const cuoi4 = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(-4);
  const soTel = (s) => String(s || '').replace(/[^0-9+]/g, '');
  const laSo = (s) => /^\+?[0-9]{8,14}$/.test(soTel(s)) && /^[+0-9 .-]+$/.test(String(s || ''));

  async function goi(body) {
    if (!API()) return { ok: false, demo: true, loi: 'Bản demo chưa nối máy chủ nên chưa dùng được mục này. Khi vận hành, đơn đi qua Google Apps Script.' };
    try {
      const res = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      return await res.json();
    } catch (e) { return { ok: false, loi: 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.' }; }
  }

  /* nhóm trạng thái dùng chung: thẻ màu + dòng giải thích */
  const MAU = { 'Mới': 'moi', 'Quá hạn': 'moi', 'Đã xác nhận': 'nhan', 'Chờ khách xác nhận': 'cho', 'Hoàn thành': 'xong', 'Đã đối soát': 'xong' };
  const mau = (tt) => MAU[tt] || 'dong';

  /* =================== KHÁCH THEO DÕI ĐƠN =================== */
  const KEY_MAY = 'eco_my_orders';
  const khach = { ds: [], poll: null, ma: '', s4: '' };
  const BUOC = ['Đã gửi', 'Cơ sở xác nhận', 'Giao / trải nghiệm xong', 'Hoàn thành'];
  const buocHT = (tt) => ({ 'Mới': 1, 'Quá hạn': 1, 'Đã xác nhận': 2, 'Chờ khách xác nhận': 3, 'Hoàn thành': 4, 'Đã đối soát': 4 }[tt] || 0);
  const LOI_NHAN_KH = {
    'Mới': 'Đã gửi tới cơ sở. Cơ sở sẽ nhận hoặc từ chối trong app, thường trong vài giờ.',
    'Quá hạn': 'Cơ sở chưa trả lời. Nhóm EcoHeritage đang liên hệ giúp bạn.',
    'Đã xác nhận': 'Cơ sở đã nhận đơn và sẽ liên hệ theo số bạn để lại.',
    'Chờ khách xác nhận': 'Cơ sở báo đã giao hàng hoặc phục vụ xong. Bạn bấm xác nhận giúp nhé; nếu chưa đúng thì báo vấn đề.',
    'Hoàn thành': 'Hoàn thành. Cảm ơn bạn! Mời bạn đánh giá ở mục «Đối tác & cam kết».',
    'Đã đối soát': 'Hoàn thành. Cảm ơn bạn! Mời bạn đánh giá ở mục «Đối tác & cam kết».',
    'Từ chối': 'Cơ sở chưa nhận được đơn này. Bạn có thể chọn cơ sở khác ở Chợ xanh.',
    'Khách hủy': 'Bạn đã hủy đơn này.',
    'Không đến': 'Cơ sở ghi nhận chưa gặp bạn. Nếu chưa đúng, hãy báo vấn đề để nhóm kiểm tra.',
    'Khiếu nại': 'Đã ghi nhận phản ánh của bạn. Nhóm EcoHeritage sẽ phản hồi trong 3 ngày.'
  };

  function nhoDonMay(o) {
    if (!o || !o.ma) return;
    const ds = load(KEY_MAY, []).filter((x) => x.ma !== o.ma);
    ds.unshift({ ma: o.ma, s4: o.s4, at: new Date().toISOString() });
    save(KEY_MAY, ds.slice(0, 12));
    khach.ds = ds.slice(0, 12);
    veChip();
  }

  function veChip() {
    const el = $('#dh-kh-chips');
    if (!el) return;
    khach.ds = load(KEY_MAY, []);
    el.hidden = !khach.ds.length;
    el.innerHTML = khach.ds.length ? '<span>Đơn gần đây trên máy này:</span>' + khach.ds.map((x) => '<button type="button" class="fchip" data-ma="' + esc(x.ma) + '" data-s4="' + esc(x.s4) + '">' + esc(x.ma) + '</button>').join('') : '';
  }

  function veDonKhach(ds) {
    const box = $('#dh-kh-ds');
    box.innerHTML = ds.map((d) => {
      const b = buocHT(d.trangThai), cl = mau(d.trangThai);
      const steps = b ? '<ol class="dh-steps" aria-label="Tiến trình đơn">' + BUOC.map((t, i) => '<li class="' + (i < b ? 'on' : '') + '">' + esc(t) + '</li>').join('') + '</ol>' : '';
      const nut = (d.coTheXacNhan ? '<button type="button" class="btn btn-primary btn-sm" data-hd="daxong" data-id="' + esc(d.id) + '">Tôi đã nhận hàng / đã trải nghiệm xong</button>' : '') +
        (d.coTheHuy ? '<button type="button" class="btn btn-line btn-sm" data-hd="huy" data-id="' + esc(d.id) + '">Hủy đơn</button>' : '') +
        (d.coTheKhieuNai ? '<button type="button" class="btn btn-line btn-sm" data-hd="mo-khieunai" data-id="' + esc(d.id) + '">Báo vấn đề</button>' : '');
      return '<article class="dh-card" data-id="' + esc(d.id) + '"><header><b>Mã đơn ' + esc(d.id) + '</b><span class="dh-badge ' + cl + '">' + esc(d.trangThai) + '</span></header>' +
        '<p class="dh-sp">' + esc(d.sp) + '</p>' +
        '<p class="dh-meta">' + esc(d.ban) + ' · ' + vnd(d.tien) + (d.ngay ? ' · hẹn ngày ' + esc(d.ngay.split('-').reverse().join('/')) : '') + ' · gửi lúc ' + esc(gioVN(d.at)) + '</p>' + steps +
        '<p class="dh-msg">' + esc(LOI_NHAN_KH[d.trangThai] || '') + (d.liDo ? ' Lí do: ' + esc(d.liDo) + '.' : '') + '</p>' +
        '<div class="dh-act">' + nut + '</div>' +
        '<form class="dh-kn" hidden data-id="' + esc(d.id) + '"><label class="field">Bạn gặp vấn đề gì?<textarea rows="2" maxlength="200"></textarea></label><button type="submit" class="btn btn-primary btn-sm">Gửi phản ánh</button></form></article>';
    }).join('');
  }

  async function traCuu(ma, s4, im) {
    const err = $('#dh-kh-err'), btn = $('#dh-kh-form button[type="submit"]');
    ma = String(ma || '').trim(); s4 = String(s4 || '').trim();
    if (!ma || cuoi4(s4).length < 4) { err.textContent = 'Nhập mã đơn và 4 số cuối điện thoại (hoặc 4 ký tự cuối của Zalo) bạn đã để lại.'; err.hidden = false; return; }
    if (!im) { btn.disabled = true; err.hidden = true; }
    const r = await goi({ action: 'kh_tracuu', ma, sdt4: s4 });
    btn.disabled = false;
    if (!r.ok) { if (!im) { err.textContent = r.loi || 'Chưa tra được đơn.'; err.hidden = false; $('#dh-kh-ds').innerHTML = ''; } return; }
    err.hidden = true;
    khach.ma = ma; khach.s4 = s4;
    $('#dh-kh-ma').value = ma; $('#dh-kh-s4').value = s4;
    veDonKhach(r.don);
    nhoDonMay({ ma: ma.toUpperCase(), s4: cuoi4(s4) });
    clearInterval(khach.poll);
    khach.poll = setInterval(() => { if (document.visibilityState === 'visible' && !$('#cho-xanh').hidden && !$('#dh-kh-ds textarea:focus')) traCuu(khach.ma, khach.s4, true); }, 60000);
  }

  async function khachHanhDong(id, hd, liDo) {
    const r = await goi({ action: 'kh_hanhdong', ma: khach.ma, sdt4: khach.s4, id, hd, liDo });
    const err = $('#dh-kh-err');
    if (!r.ok) { err.textContent = r.loi || 'Chưa thực hiện được.'; err.hidden = false; return; }
    err.hidden = true;
    traCuu(khach.ma, khach.s4, true);
  }

  function khoiTaoKhach() {
    if (!$('#dh-kh-form')) return;
    veChip();
    $('#dh-kh-form').addEventListener('submit', (e) => { e.preventDefault(); traCuu($('#dh-kh-ma').value, $('#dh-kh-s4').value, false); });
    $('#dh-kh-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-ma]'); if (b) traCuu(b.dataset.ma, b.dataset.s4, false); });
    $('#dh-kh-ds').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hd]'); if (!b) return;
      const id = b.dataset.id, hd = b.dataset.hd;
      if (hd === 'huy') { if (confirm('Hủy đơn ' + id + '? Việc này không hoàn tác được.')) khachHanhDong(id, 'huy', ''); }
      else if (hd === 'daxong') khachHanhDong(id, 'daxong', '');
      else if (hd === 'mo-khieunai') { const f = $('.dh-kn[data-id="' + id + '"]'); if (f) { f.hidden = !f.hidden; const t = $('textarea', f); if (!f.hidden && t) t.focus(); } }
    });
    $('#dh-kh-ds').addEventListener('submit', (e) => {
      const f = e.target.closest('.dh-kn'); if (!f) return;
      e.preventDefault();
      const t = $('textarea', f).value.trim();
      if (!t) { $('#dh-kh-err').textContent = 'Bạn ghi ngắn gọn điều chưa đúng nhé.'; $('#dh-kh-err').hidden = false; return; }
      khachHanhDong(f.dataset.id, 'khieunai', t);
    });
    document.addEventListener('eco:theo-doi', (e) => {   // từ hộp «Đã gửi đơn»
      const d = e.detail || {};
      const sec = $('#dh-theo-doi'); if (sec) sec.scrollIntoView({ block: 'start' });
      if (d.ma) traCuu(d.ma, d.s4, false);
    });
  }

  /* =================== NGƯỜI BÁN =================== */
  const KEY_NB = 'eco_nb';
  const nb = { phien: '', banId: '', ten: '', don: [], tong: {}, cau: {}, tab: 'moi', thay: new Set(), daTai: false, poll: null, tick: null, tieuDe: document.title, dangTai: false };
  const NHOM = { moi: ['Mới', 'Quá hạn'], nhan: ['Đã xác nhận'], cho: ['Chờ khách xác nhận'], xong: ['Hoàn thành', 'Đã đối soát'] };   // còn lại: «Đã đóng»
  const TAB = [['moi', 'Mới'], ['nhan', 'Đã nhận'], ['cho', 'Chờ khách'], ['xong', 'Xong'], ['dong', 'Đã đóng']];
  const nhomCua = (tt) => { for (const k in NHOM) if (NHOM[k].indexOf(tt) >= 0) return k; return 'dong'; };
  const LI_DO_TU_CHOI = ['Hết hàng / hết chỗ', 'Không nhận được ngày khách chọn', 'Ngoài khu vực giao hàng', 'Khác'];

  function conLai(iso) {
    const ms = new Date(iso) - Date.now();
    if (isNaN(ms)) return { t: '', gap: false };
    if (ms <= 0) return { t: 'Đã quá hạn trả lời', gap: true };
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
    return { t: 'Còn ' + (h ? h + ' giờ ' : '') + (m % 60) + ' phút để trả lời', gap: ms < 2 * 3600e3 };
  }

  function dongTien(d, cau) {
    const khachGanh = cau && cau.dichVuDo === 'khach', pc = (x) => Math.round((x || 0) * 100) + '%';
    const hh = cau.hoaHong, dv = cau.dichVu;
    let h = '<dl class="dh-money"><div><dt>Tiền hàng</dt><dd>' + vnd(d.tien) + '</dd></div>';
    if (khachGanh) h += '<div><dt>Khách trả thêm phí dịch vụ ' + pc(dv) + '</dt><dd>+' + vnd(d.dv) + '</dd></div>';
    h += '<div><dt>Hoa hồng nền tảng ' + pc(hh) + '</dt><dd>−' + vnd(d.hh) + '</dd></div>';
    h += khachGanh ? '<div><dt>Nộp lại nền tảng phí dịch vụ ' + pc(dv) + '</dt><dd>−' + vnd(d.dv) + '</dd></div>' : '<div><dt>Phí dịch vụ nền tảng ' + pc(dv) + '</dt><dd>−' + vnd(d.dv) + '</dd></div>';
    return h + '<div class="tot"><dt>Bạn nhận</dt><dd>' + vnd(d.nhan) + '</dd></div></dl>';
  }

  function theNb(d) {
    const cl = mau(d.trangThai), tt = d.trangThai, cau = nb.cau || {};
    const lh = d.hienLienHe && laSo(d.lh)
      ? '<a href="tel:' + esc(soTel(d.lh)) + '">' + esc(d.lh) + '</a> · <a href="https://zalo.me/' + esc(soTel(d.lh).replace(/^\+/, '')) + '" target="_blank" rel="noopener">Zalo</a>'
      : esc(d.lh);
    const han = tt === 'Mới' && d.han ? (function () { const c = conLai(d.han); return '<span class="nb-han' + (c.gap ? ' gap' : '') + '" data-han="' + esc(d.han) + '">' + esc(c.t) + '</span>'; })() : '';
    let nut = '';
    if (tt === 'Mới' || tt === 'Quá hạn') {
      nut = '<button type="button" class="btn btn-primary btn-sm" data-hd="nhan" data-id="' + esc(d.id) + '">' + (tt === 'Quá hạn' ? 'Nhận đơn (muộn)' : 'Nhận đơn') + '</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-hd="mo-tuchoi" data-id="' + esc(d.id) + '">Từ chối</button>';
    } else if (tt === 'Đã xác nhận') {
      nut = '<button type="button" class="btn btn-primary btn-sm" data-hd="xong" data-id="' + esc(d.id) + '">Đã giao / phục vụ xong</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-hd="khongden" data-id="' + esc(d.id) + '">Khách không đến</button>';
    } else if (tt === 'Chờ khách xác nhận') {
      nut = '<span class="dh-hint">Đã báo xong ' + esc(gioVN(d.gioXong)) + '. Chờ khách xác nhận; sau ' + (cau.khachImNgay || 3) + ' ngày khách không phản hồi thì đơn tự tính hoàn thành.</span>';
    }
    const tc = '<form class="nb-tc" hidden data-id="' + esc(d.id) + '"><label class="field">Lí do từ chối<select>' + LI_DO_TU_CHOI.map((x) => '<option>' + esc(x) + '</option>').join('') + '</select></label>' +
      '<label class="field nb-tc-khac" hidden>Ghi lí do<input type="text" maxlength="150"></label><button type="submit" class="btn btn-primary btn-sm">Gửi từ chối</button></form>';
    return '<article class="dh-card nb-card ' + cl + '" data-id="' + esc(d.id) + '"><header><b>Đơn ' + esc(d.id) + '</b><span class="dh-badge ' + cl + '">' + esc(tt) + '</span>' + han + '</header>' +
      '<p class="dh-sp">' + esc(d.sp) + '</p>' +
      '<p class="dh-meta">Cách nhận: ' + esc(d.giao) + (d.ngay ? ' · hẹn ngày ' + esc(d.ngay.split('-').reverse().join('/')) : '') + ' · ' + esc(d.thanhToan) + ' · gửi ' + esc(gioVN(d.at)) + '</p>' +
      '<p class="nb-kh"><b>Khách:</b> ' + esc(d.ten) + ' · ' + lh + (d.dc ? '<br><b>Địa chỉ:</b> ' + esc(d.dc) : '') +
      (d.hienLienHe || (tt !== 'Mới' && tt !== 'Quá hạn') ? '' : '<br><small>Số điện thoại và địa chỉ hiện đầy đủ sau khi bạn nhận đơn.</small>') + (d.ghiChu ? '<br><b>Ghi chú:</b> ' + esc(d.ghiChu) : '') + (d.liDo ? '<br><b>Lí do:</b> ' + esc(d.liDo) : '') + '</p>' +
      dongTien(d, cau) + '<div class="dh-act">' + nut + '</div>' + tc + '</article>';
  }

  function veNb() {
    const dem = {}; TAB.forEach(([k]) => { dem[k] = 0; });
    nb.don.forEach((d) => { dem[nhomCua(d.trangThai)]++; });
    $('#nb-ten').textContent = nb.ten;
    const t = nb.tong || {};
    $('#nb-kpi').innerHTML = [['Mới, chờ bạn', dem.moi], ['Đã nhận', dem.nhan], ['Chờ khách xác nhận', dem.cho], ['Hoàn thành', t.xong || 0], ['Bạn nhận (đơn hoàn thành)', vnd(t.nhanDuoc)]].map((x) => '<div><small>' + x[0] + '</small><b>' + x[1] + '</b></div>').join('');
    const thu = (nb.cau || {}).cheDo !== 'thu-that';
    $('#nb-phi').innerHTML = (thu ? '<b>Đang thử nghiệm:</b> EcoHeritage chưa thu phí; khách trả trực tiếp cho bạn. ' : '') +
      'Phí nền tảng của các đơn hoàn thành: <b>' + vnd(t.phaiNop) + '</b>' + (thu ? ' (phí dự kiến)' : ' (bạn nộp theo bảng đối soát cuối tháng)') + '. Đơn từ chối, hủy, khách không đến không tính phí.';
    $('#nb-tabs').innerHTML = TAB.map(([k, v]) => '<button type="button" class="fchip" data-tab="' + k + '" aria-pressed="' + (nb.tab === k) + '">' + v + ' (' + dem[k] + ')</button>').join('');
    const ds = nb.don.filter((d) => nhomCua(d.trangThai) === nb.tab);
    $('#nb-list').innerHTML = ds.map(theNb).join('') || '<p class="cx-empty">Chưa có đơn ở mục này.</p>';
  }

  function chuong() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = new A(), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(c.destination); o.start();
      setTimeout(() => { o.stop(); c.close(); }, 350);
    } catch (e) { /* trình duyệt chặn âm thanh: bỏ qua */ }
  }

  function baoDonMoi(moi, keu) {
    $('#nb-bao').textContent = '🔔 Có ' + moi + ' đơn mới đang chờ bạn nhận.';
    $('#nb-bao').hidden = false;
    document.title = '(' + moi + ') Đơn mới · ' + nb.tieuDe;
    if (!keu) return;
    chuong();
    try { if (window.Notification && Notification.permission === 'granted') new Notification('EcoHeritage: có ' + moi + ' đơn mới', { body: 'Mở trang «Dành cho người bán» để nhận đơn.' }); } catch (e) { /* bỏ qua */ }
  }

  async function taiNb(im) {
    if (nb.dangTai || !nb.phien) return;
    nb.dangTai = true;
    const r = await goi({ action: 'nb_donhang', phien: nb.phien });
    nb.dangTai = false;
    if (!r.ok) {
      if (r.hetPhien) { thoat(r.loi); return; }
      if (!im) { $('#nb-err').textContent = r.loi || 'Chưa tải được đơn.'; $('#nb-err').hidden = false; } return;
    }
    $('#nb-err').hidden = true;
    nb.don = r.don; nb.tong = r.tong; nb.cau = r.cau; nb.ten = r.ten;
    const moiIds = nb.don.filter((d) => d.trangThai === 'Mới').map((d) => d.id);
    const la = moiIds.filter((id) => !nb.thay.has(id));
    moiIds.forEach((id) => nb.thay.add(id));
    if (!moiIds.length) { $('#nb-bao').hidden = true; document.title = nb.tieuDe; }
    if (!nb.daTai) {
      nb.tab = moiIds.length || !nb.don.some((d) => d.trangThai === 'Đã xác nhận') ? 'moi' : 'nhan';
      if (moiIds.length) baoDonMoi(moiIds.length, false);
    } else if (la.length) { nb.tab = 'moi'; baoDonMoi(moiIds.length, true); }
    nb.daTai = true;
    veNb();
  }

  function demNguoc() { $$('.nb-han[data-han]').forEach((el) => { const c = conLai(el.dataset.han); el.textContent = c.t; el.classList.toggle('gap', c.gap); }); }

  function batDauNb() {
    dungNb();
    if (!nb.phien) return;
    taiNb(false);
    nb.poll = setInterval(() => { if (document.visibilityState === 'visible') taiNb(true); }, 45000);
    nb.tick = setInterval(demNguoc, 30000);
  }
  function dungNb() { clearInterval(nb.poll); clearInterval(nb.tick); }

  function hienNb(dangNhap) {
    $('#nb-login').hidden = dangNhap;
    $('#nb-main').hidden = !dangNhap;
  }

  function thoat(lyDo) {
    dungNb();
    nb.phien = ''; nb.banId = ''; nb.don = []; nb.thay = new Set(); nb.daTai = false;
    save(KEY_NB, null);
    document.title = nb.tieuDe;
    hienNb(false);
    document.dispatchEvent(new CustomEvent('eco:nb', { detail: 'thoat' }));
    if (lyDo) { $('#nb-login-err').textContent = lyDo; $('#nb-login-err').hidden = false; }
  }

  async function hanhDongNb(id, hd, liDo) {
    const r = await goi({ action: 'nb_hanhdong', phien: nb.phien, id, hd, liDo });
    if (!r.ok) {
      if (r.hetPhien) { thoat(r.loi); return; }
      $('#nb-err').textContent = r.loi || 'Chưa thực hiện được.'; $('#nb-err').hidden = false; return;
    }
    $('#nb-err').hidden = true;
    nb.tab = hd === 'nhan' ? 'nhan' : hd === 'xong' ? 'cho' : hd === 'tuchoi' || hd === 'khongden' ? 'dong' : nb.tab;
    await taiNb(true);
  }

  /* danh sách cơ sở ở ô đăng nhập: cơ sở trong Chợ xanh + cơ sở đã được cấp mã (kể cả khi chưa có hàng nào) */
  function veDsCoSo() {
    const sel = $('#nb-co-so');
    if (!sel) return;
    const D = window.CHO_XANH || {}, gop = new Map();
    (D.ban || []).concat(D.dangNhap || []).forEach((b) => { if (b && b.id) gop.set(b.id, Object.assign({}, gop.get(b.id) || {}, b.ten ? { ten: b.ten } : {}, { id: b.id })); });
    const cu = sel.value;
    sel.innerHTML = '<option value="">Chọn cơ sở của bạn</option>' + Array.from(gop.values()).map((b) => '<option value="' + esc(b.id) + '">' + esc(b.ten || b.id) + '</option>').join('');
    if (cu && gop.has(cu)) sel.value = cu;
  }

  function khoiTaoNb() {
    if (!$('#nb-login')) return;
    veDsCoSo();
    document.addEventListener('eco:catalog', veDsCoSo);   // danh mục cơ sở vừa cập nhật từ bảng tính
    const cu = load(KEY_NB, null);
    if (cu && cu.phien) { nb.phien = cu.phien; nb.banId = cu.banId; nb.ten = cu.ten || ''; hienNb(true); } else hienNb(false);

    $('#nb-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#nb-login-err'), btn = $('#nb-login button[type="submit"]');
      const banId = $('#nb-co-so').value, ma = $('#nb-ma').value.trim();
      if (!banId || !ma) { err.textContent = 'Chọn cơ sở và nhập mã truy cập.'; err.hidden = false; return; }
      btn.disabled = true; err.hidden = true;
      const r = await goi({ action: 'nb_dangnhap', banId, ma });
      btn.disabled = false;
      if (!r.ok) { err.textContent = r.loi || 'Chưa đăng nhập được.'; err.hidden = false; return; }
      $('#nb-ma').value = '';
      nb.phien = r.phien; nb.banId = banId; nb.ten = r.ten; nb.daTai = false; nb.thay = new Set();
      save(KEY_NB, { phien: r.phien, banId, ten: r.ten });
      hienNb(true);
      batDauNb();
      document.dispatchEvent(new CustomEvent('eco:nb', { detail: 'vao' }));
    });
    $('#nb-thoat').addEventListener('click', () => thoat(''));
    $('#nb-tai').addEventListener('click', () => taiNb(false));
    $('#nb-bao-bat').addEventListener('click', async () => {
      try { if (window.Notification) { const p = await Notification.requestPermission(); $('#nb-bao-bat').textContent = p === 'granted' ? '✓ Đã bật báo trên máy này' : 'Trình duyệt chưa cho phép thông báo'; } } catch (e) { /* bỏ qua */ }
      chuong();   // bấm nút là cử chỉ của người dùng: cho phép phát chuông các lần sau
    });
    $('#nb-bao').addEventListener('click', () => { $('#nb-bao').hidden = true; document.title = nb.tieuDe; });
    $('#nb-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { nb.tab = b.dataset.tab; veNb(); } });
    $('#nb-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hd]'); if (!b) return;
      const id = b.dataset.id, hd = b.dataset.hd;
      if (hd === 'nhan') hanhDongNb(id, 'nhan', '');
      else if (hd === 'xong') { if (confirm('Xác nhận đã giao hàng hoặc đã phục vụ xong đơn ' + id + '?')) hanhDongNb(id, 'xong', ''); }
      else if (hd === 'khongden') { if (confirm('Báo khách KHÔNG ĐẾN cho đơn ' + id + '? Nhóm sẽ hỏi lại khách trước khi chốt.')) hanhDongNb(id, 'khongden', 'Khách không đến'); }
      else if (hd === 'mo-tuchoi') { const f = $('.nb-tc[data-id="' + id + '"]'); if (f) f.hidden = !f.hidden; }
    });
    $('#nb-list').addEventListener('change', (e) => {
      const f = e.target.closest('.nb-tc'); if (!f || e.target.tagName !== 'SELECT') return;
      $('.nb-tc-khac', f).hidden = e.target.value !== 'Khác';
    });
    $('#nb-list').addEventListener('submit', (e) => {
      const f = e.target.closest('.nb-tc'); if (!f) return;
      e.preventDefault();
      const sel = $('select', f).value, khac = $('input', f).value.trim();
      const li = sel === 'Khác' ? khac : sel;
      if (!li) { $('#nb-err').textContent = 'Bạn ghi lí do từ chối nhé.'; $('#nb-err').hidden = false; return; }
      hanhDongNb(f.dataset.id, 'tuchoi', li);
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && nb.phien && $('#nguoi-ban') && !$('#nguoi-ban').hidden) taiNb(true); });
  }

  document.addEventListener('eco:page', (e) => {
    if (e.detail === 'nguoi-ban') { if (nb.phien) { hienNb(true); batDauNb(); } else hienNb(false); }
    else dungNb();
    if (e.detail !== 'cho-xanh') clearInterval(khach.poll);
  });

  document.addEventListener('DOMContentLoaded', () => { khoiTaoKhach(); khoiTaoNb(); });
  /* cho phần «Hàng của tôi» (js/hang-cua-toi.js) dùng chung phiên đăng nhập của người bán */
  window.EcoDon = { nho: nhoDonMay, goi, phien: () => nb.phien, thoat };
})();
