/* «Hàng của tôi» trong trang «Dành cho người bán»: người bán tự thêm hàng, sửa giá, tạm ẩn / bán lại hàng của cơ sở mình.
 * KHÔNG phải sửa mã app mỗi lần thêm hàng: hàng được ghi vào trang «SanPham» của bảng tính (Code.gs), app đọc danh mục từ đó (js/cho-xanh.js).
 * Hàng mới, hoặc hàng đổi tên, mô tả, ảnh, nhóm phải được nhóm EcoHeritage duyệt (đổi cột «Hiện» thành Có) mới hiện ở Chợ xanh; đổi giá, đơn vị, cách nhận có hiệu lực ngay.
 * Dùng chung phiên đăng nhập của người bán (window.EcoDon, js/don-hang.js). Máy chủ kiểm tra lại mọi thứ; kiểm tra ở đây chỉ để báo lỗi sớm.
 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN') + ' đ';
  const st = { ds: [], toiDa: 60, duyet: true, tai: false, dangLuu: false };
  const TRANG_THAI = {
    'Có': ['Đang bán', 'xong'],
    'Chờ duyệt': ['Chờ nhóm duyệt', 'cho'],
    'Tạm ẩn': ['Bạn đang tạm ẩn', 'dong'],
    'Ẩn': ['Nhóm đã ẩn', 'dong']
  };
  const anhOk = (u) => /^https:\/\/[^\s"'<>\\]{4,500}$/.test(u || '');
  const D = () => window.CHO_XANH || { nhom: {}, giao: {} };
  const goi = (b) => window.EcoDon.goi(b);

  function bao(loi, ok) {
    const e = $('#nbh-err'), o = $('#nbh-ok');
    e.hidden = !loi; e.textContent = loi || '';
    o.hidden = !ok; o.textContent = ok || '';
  }

  function veForm() {
    const d = D();
    const sel = $('#nbh-nhom'), cu = sel.value;
    sel.innerHTML = '<option value="">Chọn nhóm</option>' + Object.keys(d.nhom).map((k) => '<option value="' + esc(k) + '">' + esc(d.nhom[k].ten) + '</option>').join('');
    if (cu) sel.value = cu;
    if (!$('#nbh-giao').children.length) {
      $('#nbh-giao').innerHTML = Object.keys(d.giao).map((k) => '<label class="nbh-tick"><input type="checkbox" name="nbh-giao" value="' + esc(k) + '"> ' + esc(d.giao[k]) + '</label>').join('');
    }
  }

  function vaoForm(h) {   // h = hàng đang sửa, hoặc null để thêm mới
    $('#nbh-id').value = h ? h.id : '';
    $('#nbh-ten').value = h ? h.ten : '';
    $('#nbh-nhom').value = h ? h.nhom : '';
    $('#nbh-gia').value = h && h.gia ? String(h.gia) : '';
    $('#nbh-gia').placeholder = h && h.giaTheoBang ? 'Giá đang lấy theo bảng giá tour; để trống nếu giữ nguyên' : 'Ví dụ: 85000';
    $('#nbh-dv').value = h ? h.dv : '';
    $('#nbh-mota').value = h ? h.moTa : '';
    $('#nbh-anh').value = h ? h.anh : '';
    $('#nbh-bt').value = h ? h.bt : '';
    $('#nbh-mua').value = h ? h.mua : '';
    $('#nbh-anh-that').checked = !!(h && h.anhThat);
    $$('input[name="nbh-giao"]').forEach((c) => { c.checked = !!(h && h.giao.indexOf(c.value) >= 0); });
    $('#nbh-tieu-de').textContent = h ? 'Sửa hàng: ' + h.ten : 'Thêm hàng mới';
    $('#nbh-luu').textContent = h ? 'Lưu thay đổi' : 'Lưu hàng';
    $('#nbh-huy').hidden = !h;
  }

  function veDs() {
    $('#nbh-dem').textContent = '(' + st.ds.length + '/' + st.toiDa + ')';
    $('#nbh-ds').innerHTML = st.ds.map((h) => {
      const t = TRANG_THAI[h.hien] || [h.hien || 'Chưa rõ', 'dong'];
      const anh = anhOk(h.anh) ? '<img class="nbh-anh" src="' + esc(h.anh) + '" alt="" width="64" height="64" loading="lazy" referrerpolicy="no-referrer">' : '<span class="nbh-anh nbh-bt" aria-hidden="true">' + esc(h.bt || '🌿') + '</span>';
      const nut = (h.hien === 'Có' ? '<button type="button" class="btn btn-line btn-sm" data-h="an" data-id="' + esc(h.id) + '">Tạm ẩn</button>' : '') +
        (h.hien === 'Tạm ẩn' ? '<button type="button" class="btn btn-primary btn-sm" data-h="hien" data-id="' + esc(h.id) + '">Bán lại</button>' : '') +
        (h.hien !== 'Ẩn' ? '<button type="button" class="btn btn-line btn-sm" data-h="sua" data-id="' + esc(h.id) + '">Sửa</button>' : '');
      const goiY = h.hien === 'Chờ duyệt' ? 'Nhóm EcoHeritage sẽ xem và duyệt, thường trong 1–2 ngày. Sau khi duyệt hàng tự hiện ở Chợ xanh.'
        : h.hien === 'Ẩn' ? 'Nhóm đã ẩn hàng này.' + (h.ghiChu ? ' Lí do: ' + h.ghiChu : '') + ' Bạn nhắn nhóm EcoHeritage nếu muốn xem lại.' : '';
      return '<article class="dh-card nbh-card"><div class="nbh-hang">' + anh + '<div><header><b>' + esc(h.ten) + '</b><span class="dh-badge ' + t[1] + '">' + esc(t[0]) + '</span></header>' +
        '<p class="dh-meta">' + esc((D().nhom[h.nhom] || {}).ten || '') + ' · ' + (h.giaTheoBang ? 'giá theo bảng giá tour' : '<b>' + vnd(h.gia) + '</b>') + ' / ' + esc(h.dv) + '</p></div></div>' +
        (h.moTa ? '<p class="dh-msg">' + esc(h.moTa) + '</p>' : '') + (goiY ? '<p class="dh-hint">' + esc(goiY) + '</p>' : '') +
        '<div class="dh-act">' + nut + '</div></article>';
    }).join('') || '<p class="cx-empty">Cơ sở bạn chưa đăng hàng nào. Điền biểu mẫu phía trên để thêm hàng đầu tiên.</p>';
  }

  async function taiDs() {
    const phien = window.EcoDon.phien();
    if (!phien) return;
    const r = await goi({ action: 'nb_sp_ds', phien });
    if (!r.ok) {
      if (r.hetPhien) { window.EcoDon.thoat(r.loi); return; }
      bao(r.loi || 'Chưa tải được danh sách hàng.'); return;
    }
    st.ds = r.sp; st.toiDa = r.toiDa || 60; st.duyet = r.duyet !== false; st.tai = true;
    $('#nbh-gioi-thieu').textContent = 'Bạn tự đăng hàng của cơ sở mình, không cần nhờ nhóm sửa app. ' +
      (st.duyet ? 'Hàng mới (hoặc đổi tên, mô tả, ảnh) sẽ hiện ở Chợ xanh sau khi nhóm EcoHeritage duyệt; đổi giá, đơn vị, cách nhận có hiệu lực ngay. ' : 'Hàng bạn lưu hiện ngay ở Chợ xanh. ') +
      'Ảnh: dán đường link ảnh (https://…). Bạn chỉ thấy và sửa được hàng của cơ sở mình.';
    veDs();
  }

  function doiMuc(muc) {
    $$('#nb-muc [data-muc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.muc === muc)));
    $('#nb-muc-don').hidden = muc !== 'don';
    $('#nb-muc-hang').hidden = muc !== 'hang';
    if (muc === 'hang') { veForm(); bao('', ''); taiDs(); }
  }

  async function luu(e) {
    e.preventDefault();
    if (st.dangLuu) return;
    const gia = $('#nbh-gia').value.replace(/[^\d]/g, ''), giao = $$('input[name="nbh-giao"]:checked').map((c) => c.value);
    const b = {
      action: 'nb_sp_luu', phien: window.EcoDon.phien(), id: $('#nbh-id').value, ten: $('#nbh-ten').value.trim(), nhom: $('#nbh-nhom').value, gia,
      dv: $('#nbh-dv').value.trim(), moTa: $('#nbh-mota').value.trim(), anh: $('#nbh-anh').value.trim(), bt: $('#nbh-bt').value.trim(),
      mua: $('#nbh-mua').value.trim(), anhThat: $('#nbh-anh-that').checked, giao
    };
    const dangSua = st.ds.find((h) => h.id === b.id);
    if (b.ten.length < 3) return bao('Tên hàng cần ít nhất 3 ký tự.');
    if (!b.nhom) return bao('Bạn chọn nhóm hàng.');
    if (!(Number(gia) >= 1000 && Number(gia) <= 100000000) && !(dangSua && dangSua.giaTheoBang && !gia)) return bao('Giá bán từ 1.000 đ đến 100.000.000 đ (chỉ ghi số).');
    if (!b.dv) return bao('Bạn ghi đơn vị bán (ví dụ: hộp 500 g, kg, chiếc, người).');
    if (b.anh && !anhOk(b.anh)) return bao('Link ảnh phải bắt đầu bằng https:// (hoặc để trống).');
    if (!giao.length) return bao('Bạn chọn ít nhất một cách nhận hàng.');
    st.dangLuu = true; $('#nbh-luu').disabled = true; bao('', '');
    const r = await goi(b);
    st.dangLuu = false; $('#nbh-luu').disabled = false;
    if (!r.ok) {
      if (r.hetPhien) { window.EcoDon.thoat(r.loi); return; }
      return bao(r.loi || 'Chưa lưu được, bạn thử lại sau ít phút.');
    }
    vaoForm(null);
    bao('', r.choDuyet ? 'Đã gửi «' + r.sp.ten + '». Hàng sẽ hiện ở Chợ xanh sau khi nhóm EcoHeritage duyệt.' : 'Đã lưu «' + r.sp.ten + '».');
    taiDs();
  }

  async function doiTrangThai(id, hd) {
    bao('', '');
    const r = await goi({ action: 'nb_sp_trangthai', phien: window.EcoDon.phien(), id, hd });
    if (!r.ok) {
      if (r.hetPhien) { window.EcoDon.thoat(r.loi); return; }
      return bao(r.loi || 'Chưa thực hiện được.');
    }
    bao('', hd === 'an' ? 'Đã tạm ẩn «' + r.sp.ten + '». Bấm «Bán lại» khi muốn bán tiếp.' : 'Đã bán lại «' + r.sp.ten + '».');
    taiDs();
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#nb-muc') || !window.EcoDon) return;
    $('#nb-muc').addEventListener('click', (e) => { const b = e.target.closest('[data-muc]'); if (b) doiMuc(b.dataset.muc); });
    $('#nbh-form').addEventListener('submit', luu);
    $('#nbh-huy').addEventListener('click', () => { vaoForm(null); bao('', ''); });
    $('#nbh-ds').addEventListener('click', (e) => {
      const b = e.target.closest('[data-h]'); if (!b) return;
      const id = b.dataset.id;
      if (b.dataset.h === 'sua') { const h = st.ds.find((x) => x.id === id); if (h) { vaoForm(h); bao('', ''); $('#nbh-form').scrollIntoView({ block: 'start' }); $('#nbh-ten').focus(); } }
      else doiTrangThai(id, b.dataset.h);
    });
    document.addEventListener('eco:catalog', veForm);
    document.addEventListener('eco:nb', (e) => { if (e.detail === 'thoat') { st.ds = []; st.tai = false; vaoForm(null); bao('', ''); doiMuc('don'); } else doiMuc('don'); });
  });
})();
