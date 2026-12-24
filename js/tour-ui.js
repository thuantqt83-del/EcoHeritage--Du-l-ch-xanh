/* Trang «Eco Score tour», mục 1: chọn tour thiết kế sẵn → bấm một tour thì ngay dưới hiện kết quả (Eco Score, video hành trình, báo giá) → đặt tour. Thanh mục của trang (chỉ hiện một mục một lúc), trường học, đối tác.
 * Một trạng thái dùng chung (tour, phương án, quãng đường): đổi ở đâu thì thẻ tour, giá, video và Eco Score đổi theo.
 * Trong ứng dụng KHÔNG nêu cách tính Eco Score và KHÔNG có bảng so sánh 7 tour: cả hai nằm ở tệp riêng tai-lieu/Cach-tinh-Eco-Score.docx (sếp chốt 05/12/2026).
 * Công thức giá, CO₂ nằm trong tours.js (số minh hoạ); Eco Score hợp nhất nằm trong eco-score.js. Báo giá tham khảo hiện cạnh video: 3 phương án, chi tiết từng khoản (ghi rõ giá minh hoạ).
 * Lượt đặt: có ECO_CONFIG.apiUrl (Apps Script) thì gửi lên bảng tính của người quản lí; chưa có thì lưu ở trình duyệt (bản demo).
 */
(function () {
  'use strict';

  const Eco = window.Eco, SITES = window.HERITAGE;
  if (!Eco || !SITES) return;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tr = (n) => (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' triệu';
  const vnd = (n) => (Math.round(n / 1000) * 1000).toLocaleString('vi-VN') + ' đ';
  const byId = Eco.siteById || Object.fromEntries(SITES.map((s) => [s.id, s]));   // gồm các điểm ở Hải Hậu/Trực Thắng
  const API = () => ((window.ECO_CONFIG || {}).apiUrl || '').trim();

  let planDiffer = true;                                       // ba phương án có giá khác nhau không (tour một điểm ở cơ sở có giá niêm yết thì giống nhau)
  const state = { tour: Eco.TOURS[0].id, plan: 'xanh-nhat', people: 0, from: 'stop', picked: false, tong: false };   // people 0: khách chưa nhập số người   // picked: đã bấm một tour (chưa bấm thì chưa hiện kết quả)

  function store(key, item) {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      list.push(item);
      localStorage.setItem(key, JSON.stringify(list.slice(-500)));
      return list.length;
    } catch (err) { return 0; }
  }
  const count = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]').length; } catch (err) { return 0; } };

  /* ---------- thẻ tour thiết kế sẵn ---------- */
  function renderTours() {
    const box = $('#tour-cards');
    if (!box) return;
    /* 9 tour = 3 hàng x 3: 7 tour chính, rồi hai tour Hải Hậu ở cuối hàng 3, tour một ngày trước (23/12/2026) */
    const cuoi = (t) => (t.id === 'tam-coc-bich-dong' ? 1 : 0);   // hàng 3: Tam Cốc và hai tour Hải Hậu
    const all = Eco.TOURS.slice().sort((a, b) => cuoi(a) - cuoi(b)).concat((Eco.HH_TOURS || []).slice().sort((a, b) => a.days - b.days));
    box.innerHTML = all.map((t) => (Eco.HH_TOURS || []).includes(t) ? hhCard(t) :
      '<div class="tc' + (state.picked && t.id === state.tour ? ' on' : '') + '" data-tour="' + t.id + '">' +
        '<span class="tc-days">' + t.days + ' ngày</span><b>' + esc(t.name) + '</b>' +
        '<span class="tc-route">' + t.stops.map((id) => esc((byId[id] || {}).short || id)).join(' → ') + '</span>' +
        '<span class="tc-gia">từ ' + vnd(Eco.quote(t.id, 'tiet-kiem', 4, 'stop').perPerson) + '/người (' + Eco.quote(t.id, state.plan, 1, state.from).eco.score + '/100)</span>' +
        '<span class="tc-acts"><button type="button" data-act="video">▶ Xem video</button><button type="button" data-act="eco">Xem Eco Score</button></span></div>').join('');
  }

  /* ---------- tour trải nghiệm Hải Hậu (js/hai-hau.js): tiền ngủ ở Eco host Trực Thắng là giá thật, còn lại giá minh họa (real.partial = chỉ một phần là giá thật) ---------- */
  function hhCard(t) {
      const g = t.group || { typical: 4 }, q = Eco.quote(t.id, 'tiet-kiem', g.typical, 'stop');
      return '<div class="tc tc-hh' + (state.picked && t.id === state.tour ? ' on' : '') + '" data-tour="' + t.id + '">' +
        '<span class="tc-days">' + esc(Eco.durOf(t)) + (t.group ? ' · nhóm ' + t.group.min + '–' + t.group.max + ' khách' : '') + '</span><b>' + esc(t.name) + '</b>' +
        '<span class="tc-route">' + t.stops.map((id) => esc((byId[id] || {}).short || id)).join(' → ') + '</span>' +
        '<span class="tc-gia">' + (q.real ? '' : 'từ ') + vnd(q.perPerson) + '/người (' + q.eco.score + '/100) · ' + (q.real ? (q.tour.real.partial ? 'tiền ngủ là giá thật, còn lại minh họa' : 'giá thật của cơ sở') : 'giá minh họa') + '</span>' +
        '<span class="tc-acts"><button type="button" data-act="video">▶ Xem video</button><button type="button" data-act="eco">Xem Eco Score</button></span></div>';
  }

  /* ---------- Eco Score hợp nhất (N2): điểm, mức tin cậy từng tiêu chí, CO₂ ước tính, so sánh 2 mốc, % chi tại làng nghề ----------
   * Công thức ở eco-score.js, dữ liệu ở eco-score-data.js, cách tính chi tiết ở tai-lieu/Cach-tinh-Eco-Score.docx (không hiện trong ứng dụng).
   * CO₂ là số ước tính theo hệ số DESNZ (Anh) 2026 cộng giả định số khách trên xe, chưa đo thực tế: không viết «đã giảm phát thải».
   * Hiện ngay dưới các thẻ tour khi bấm một tour (#est-eco trong #est-result), phía trên video và báo giá. */
  const ICON = { 'co-minh-chung': '✓', 'theo-thiet-ke': '◐', 'uoc-tinh': '≈' };
  const CLS = { 'co-minh-chung': 'ok', 'theo-thiet-ke': 'plan', 'uoc-tinh': 'est' };
  // hai nhóm nút chọn: phương án (data-plan) và quãng đường tính CO₂ (data-from)
  function controls() {
    const grp = (label, attr, cur, opts) => '<div class="te-from" role="group" aria-label="' + label + '"><span>' + label + ':</span>' +
      opts.map((o) => '<button type="button" data-' + attr + '="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '" aria-pressed="' + (cur === o[0]) + '">' + esc(o[1]) + '</button>').join('') + '</div>';
    return (planDiffer ? grp('Phương án', 'plan', state.plan, Object.values(Eco.PLANS).map((p) => [p.id, p.label])) : '') +
      grp('Quãng đường tính CO₂', 'from', state.from, [['stop', 'Trong tour'], ['hn', 'Cả đi và về từ Hà Nội']]);
  }
  function ecoPanel(q) {
    const eco = q.eco, S = window.ECO_SCORE, F = Eco.fmt;
    if (!eco || !S) return '';
    const c = eco.co2, lang = eco.lang;
    const rows = eco.tieuChi.map((k) => k.apDung
      ? '<li class="' + CLS[k.muc] + '"><i aria-hidden="true">' + ICON[k.muc] + '</i><div><b>' + esc(k.ten) + ' <em>' + k.trongSo + '%</em></b>' +
        '<small>' + esc(S.mucTinCay[k.muc].ten) + ' · ' + k.diem + '/100</small>' +
        '<span>' + esc(k.chiTiet) + (k.ghiChu ? ' Hoạt động: ' + esc(k.ghiChu) + '.' : '') + '</span>' +
        (k.minhChung ? '<span class="te-proof">Nguồn: ' + esc(k.minhChung.ghi) + ' (' + esc(k.minhChung.nguoi) + ', ' + esc(k.minhChung.ngay) + ')</span>' : '') + '</div></li>'
      : '<li class="na"><i aria-hidden="true">–</i><div><b>' + esc(k.ten) + ' <em>' + k.trongSo + '%</em></b><small>Không áp dụng</small><span>' + esc(k.chiTiet) + '</span></div></li>').join('');
    const diff = (label, ref, d) => '<li><b>' + F.kg(ref) + ' kg</b><span>' + label + ': phương án này ' +
      (d >= 0.005 ? 'thấp hơn ≈ ' + F.kg(d) + ' kg' : d <= -0.005 ? 'cao hơn ≈ ' + F.kg(-d) + ' kg' : 'tương đương') + '</span></li>';
    const pct = (x) => Math.round(100 * x);
    return '<div class="tv-eco" aria-label="Eco Score của tour">' +
      '<h4>' + esc(q.tour.name) + ' <small>· ' + esc(q.plan.label) + (state.people ? ', ' + state.people + ' người' : '') + '</small></h4>' +
      '<div class="ti-score"><b>' + eco.score + '</b><span>/100 · ' + (q.real ? 'có nguồn số liệu của cơ sở và theo thiết kế' : 'theo thiết kế') + '</span><i style="--w:' + eco.score + '%"></i></div>' +
      '<p class="te-sum">' +
      (eco.dat ? '<strong class="dat">Đạt Eco Score</strong>'
        : eco.datGoiY ? '<strong class="dat">' + esc(eco.nhanGoiY) + '</strong> (theo thiết kế)'
        : eco.tourGoiY ? '<strong>Chưa đạt Eco Score</strong>: chọn phương án «' + esc(eco.phuongAnGoiY) + '» để đi theo tour gợi ý'
        : '<strong>Chưa đạt Eco Score</strong>') + '</p>' +
      '<div class="te-cols"><ul class="te-list">' + rows + '</ul>' +
      '<div class="te-side">' + controls() +
      '<ul class="te-co2" aria-label="CO₂ và so sánh">' +
        '<li><b>' + F.kg(c.perPerson) + ' kg</b><span>CO₂ của phương án này, mỗi người (' + (state.people ? F.kg(c.perPerson * state.people) + ' kg cho ' + state.people + ' người, ' : '') + eco.km + ' km)</span></li>' +
        diff('Đi ô tô riêng cùng quãng đường', c.car, c.vsCar) + diff('Đi xe khách cùng quãng đường', c.coach, c.vsCoach) +
        '<li><b>' + pct(lang.tiLeThietKe) + '%</b><span>chi phí tour dành cho điểm làng nghề (' + (q.real && !q.tour.real.partial ? 'theo phiếu giá thật của cơ sở' : 'theo thiết kế, giá minh họa') + ')</span></li>' +
        '<li><b>' + pct(lang.tiLeXacNhan) + '%</b><span>chi tại làng nghề có xác nhận' + (lang.soTienXacNhan ? '' : ' · chưa có thư xác nhận nào') + '</span></li>' +
      '</ul></div></div>' +
      '<p class="te-note">Đây là điểm do đội thi tự tính, không phải chứng nhận; CO₂ tính theo hệ số DESNZ (Anh) 2026, chưa đo thực tế.</p></div>';
  }

  function select(tourId, autoplay, keepVideo) {
    if (Eco.tourById[tourId]) state.tour = tourId;
    const t0 = Eco.tourById[state.tour];
    state.picked = true;
    const res = $('#est-result');
    if (res) res.hidden = false;                                  // kết quả chỉ hiện sau khi bấm một tour
    renderTours();
    const t = Eco.tourById[state.tour];
    $('#tv-name').textContent = t.name;
    $('#tv-tag').textContent = t.tagline;
    $('#tv-hl').innerHTML = (t.daChay ? '<li class="tv-da-chay">' + esc(t.daChay) + '</li>' : '') + t.highlights.map((h) => '<li>' + esc(h) + '</li>').join('') +
      (t.noiNghi ? '<li class="tv-nn"><b>Nơi nghỉ gợi ý:</b> ' + esc(t.noiNghi.ten + ', ' + t.noiNghi.dia) + '. ' + esc(t.noiNghi.km) + '. ' + esc(t.noiNghi.ghi) +
        ' <a href="' + esc(t.noiNghi.fb) + '" target="_blank" rel="noopener noreferrer nofollow">Xem bài Facebook</a></li>' : '') +
      (t.program ? '<li class="tv-prog-h">Chương trình gợi ý <small>(🟢 đã chạy thật · ⚪ đề xuất)</small></li>' + t.program.map((p) => '<li class="tv-ct"><b>' + esc(p.t) + '</b> ' + (p.loai === 'da-chay' ? '🟢 ' : '⚪ ') + esc(p.x) + '</li>').join('') : '');
    // báo giá tham khảo: 3 phương án, chi tiết từng khoản (mỗi người) của phương án đang chọn; khách nhập số người thì mới tính tổng
    const n = state.people;
    const plans = Object.keys(Eco.PLANS).map((id) => Eco.quote(t.id, id, n || 1, state.from));
    const q = plans.find((x) => x.plan.id === state.plan) || plans[plans.length - 1];
    planDiffer = new Set(plans.map((x) => x.perPerson)).size > 1;
    const src = (l) => (q.real ? ' <small class="src ' + (l.src === 'that' ? 'that' : 'mh') + '">' + (l.src === 'that' ? 'giá thật' : 'minh họa') + '</small>' : '');
    const hint = t.group ? '<p class="note">Sức chứa đề xuất: nhóm ' + t.group.min + '–' + t.group.max + ' khách (đội đề xuất, chờ cơ sở xác nhận). ' + (n ? 'Đang tính cho ' + n + ' khách.' : '') + '</p>' : '';
    $('#tv-gia').innerHTML = '<h4>Báo giá tham khảo <small>(mỗi người)</small></h4>' +
      '<div class="tv-plans">' + (planDiffer ? plans.map((x) => '<button type="button" data-plan="' + x.plan.id + '" class="' + (x === q ? 'on' : '') + '"><b>' + esc(x.plan.label) +
        '</b><span>' + vnd(x.perPerson) + '/người</span></button>').join('') : '') +
      '<button type="button" class="tv-xem-eco" data-xem-eco><b>Eco Score</b><span>' + q.eco.score + '/100</span></button></div>' +
      '<table>' + q.lines.map((l) => '<tr><td>' + esc(l.label) + src(l) + '</td><td>' + vnd(l.amount) + '</td></tr>').join('') +
      (q.discount ? '<tr><td>Giảm giá nhóm từ ' + Eco.ASSUMPTIONS.GROUP_MIN + ' người</td><td>−' + vnd(q.discount) + '</td></tr>' : '') +
      '</table>' +
      '<label class="tv-people">Số người đi <input type="number" id="tv-people" min="1" max="200" inputmode="numeric" placeholder="Nhập số" value="' + (n || '') + '"></label>' +
      '<button type="button" class="tv-tong" id="tv-tong">' + (state.tong && n ? '<span>Tổng ' + n + ' người</span><b>' + vnd(q.total) + '</b>' : '<span>Tổng tiền</span><b>Bấm để xem</b>') + '</button>' +
      '<p class="tv-ask" id="tv-ask" hidden>Nhập số người đi trước đã.</p>' + hint +
      '<p class="note">' + (q.real ? 'Dòng «giá thật» lấy từ ' + esc(q.nguonGia) + '; cơ sở thu đúng giá niêm yết, chưa có thỏa thuận giảm giá nhóm. ' + (q.tour.real.partial ? 'Các dòng còn lại (vé, ăn, di chuyển) là giá minh hoạ.' : 'Dòng di chuyển (nếu có) là giá minh hoạ.') : q.nguonGia ? esc(q.nguonGia) + '.' : 'Giá minh hoạ của bản demo; khi vận hành lấy theo bảng giá của đối tác.') + '</p>';
    const fb = $('#tv-fb');
    if (fb) fb.innerHTML = window.FbLinks ? window.FbLinks.html(t.id) : '';          // nơi ở, ăn uống ở Ninh Bình có báo giá qua Facebook
    const eco = $('#est-eco');
    if (eco) eco.innerHTML = ecoPanel(q);
    if (window.TourVideo && !keepVideo) window.TourVideo.load(t, Eco.quote(t.id, state.plan, n || 1, state.from), autoplay);
  }

  /* ---------- ba «trang» của mục Chọn tour, lật qua lại để không kéo dài thanh trượt: danh sách | tour đang xem | Eco Score của tour ---------- */
  function view(name, backTo) {
    const list = $('#est-list'), res = $('#est-result'), eco = $('#est-eco'), video = $('#tour-video'), back = $('#est-back');
    if (!list || !res) return;
    list.hidden = name !== 'list';
    res.hidden = name === 'list';
    eco.hidden = name !== 'eco';
    video.hidden = name !== 'tour';
    back.dataset.to = name === 'eco' ? (backTo || 'tour') : 'list';
    back.textContent = back.dataset.to === 'tour' ? '← Quay lại tour' : '← Chọn tour khác';
    if (name !== 'tour' && window.TourVideo) window.TourVideo.pause();
  }
  function flip(name, backTo) {
    view(name, backTo);
    const pn = $('#est-chon'), page = name === 'list' ? $('#est-list') : $('#est-result');
    if (!pn || !page) return;
    page.classList.remove('lat', 'lat-ve');
    void page.offsetWidth;                                        // chạy lại hiệu ứng từ đầu
    page.classList.add(name === 'list' ? 'lat-ve' : 'lat');
    pn.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- đặt tour ---------- */
  function initBooking() {
    const dlg = $('#quote-dialog');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const open = () => {
      const t = Eco.tourById[state.tour];
      $('#qd-summary').textContent = 'Tour «' + t.name + '» · ' + Eco.durOf(t) + ' · ' + t.stops.map((id) => (byId[id] || {}).short || id).join(' → ');
      $('#qd-people').value = state.people || '';
      $('#qd-form-wrap').hidden = false; $('#qd-done').hidden = true; $('#qd-err').hidden = true;
      dlg.showModal();
      $('#qd-name').focus();
    };
    document.addEventListener('click', (e) => { if (e.target.closest('[data-book]')) open(); });
    $('#qd-cancel').addEventListener('click', () => dlg.close());
    $('#qd-close').addEventListener('click', () => dlg.close());
    $('#qd-send').addEventListener('click', async () => {
      const name = $('#qd-name').value.trim(), contact = $('#qd-contact').value.trim();
      const people = Math.max(0, Math.min(200, Math.round(Number($('#qd-people').value) || 0)));
      if (!name || !contact) { $('#qd-err').textContent = 'Vui lòng nhập họ tên và số liên hệ.'; $('#qd-err').hidden = false; return; }
      if (!people) { $('#qd-err').textContent = 'Vui lòng nhập số người đi.'; $('#qd-err').hidden = false; return; }
      state.people = people;
      const q = Eco.quote(state.tour, state.plan, people, state.from);
      const rec = {
        id: Date.now().toString(36), at: new Date().toISOString(),
        tourId: q.tour.id, tourName: q.tour.name, region: q.tour.region, plan: q.plan.label, people,
        total: Math.round(q.total), localMoney: Math.round(q.localMoney || 0), co2Saved: q.co2Saved || 0,
        date: $('#qd-date').value || '', name, contact, note: $('#qd-note').value.trim()
      };
      const btn = $('#qd-send');
      btn.disabled = true;
      let ok = true, where = 'trên máy này (bản demo)';
      if (API()) {
        try {
          const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: 'dattour' }, rec)) });
          const j = await r.json();
          ok = !!j.ok; where = 'đến người quản lí';
        } catch (err) { ok = false; }
      } else store('eco_bookings', rec);
      btn.disabled = false;
      if (!ok) { $('#qd-err').textContent = 'Chưa gửi được, bạn thử lại sau ít phút.'; $('#qd-err').hidden = false; return; }
      document.dispatchEvent(new CustomEvent('eco:booking'));
      $('#qd-text').textContent = 'Đã gửi yêu cầu ' + where + ': tour «' + q.tour.name + '», ' + people + ' người' + (rec.date ? ', ngày ' + rec.date : '') +
        '. Thông tin liên hệ của bạn chỉ người quản lí xem được.';
      ['qd-name', 'qd-contact', 'qd-note'].forEach((id) => { $('#' + id).value = ''; });
      $('#qd-form-wrap').hidden = true; $('#qd-done').hidden = false;
    });
  }

  /* ---------- trường học ---------- */
  function initSchool() {
    const el = $('#pack-trip-price');
    if (el) el.textContent = tr(Eco.quote('ha-nam-lua-trong', 'xanh-nhat', 40, 'stop').perPerson).replace(' triệu', ' tr');
  }

  /* ---------- đối tác ---------- */
  function initPartners() {
    const sel = $('#p-region');
    if (!sel) return;
    sel.innerHTML = Object.entries(window.REGIONS).map(([k, v]) => '<option value="' + k + '">' + esc(v) + '</option>').join('');
    $('#partner-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#p-name').value.trim(), contact = $('#p-contact').value.trim(), ok = $('#p-ok');
      const say = (msg, bad) => { ok.hidden = false; ok.style.background = bad ? '#fbe3da' : ''; ok.style.color = bad ? '#7a2d12' : ''; ok.textContent = msg; };
      if (!name || !contact) { say('Vui lòng nhập tên cơ sở và số liên hệ.', true); return; }
      const rec = { name, type: $('#p-type').value, region: $('#p-region').value, service: $('#p-service').value.trim(), contact,
        c1: $('#p-c1').checked, c2: $('#p-c2').checked, c3: $('#p-c3').checked, website: ($('#p-web') || {}).value || '' };
      let sent = false;
      if (API()) {
        try {
          const r = await fetch(API(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: 'doitac' }, rec)) });
          sent = !!(await r.json()).ok;
        } catch (err) { sent = false; }
        if (!sent) { say('Chưa gửi được, bạn thử lại sau ít phút.', true); return; }
      } else {
        const n = store('eco_partners', { at: new Date().toISOString(), name, type: rec.type, region: rec.region, service: rec.service, contact, green: [rec.c1, rec.c2, rec.c3].filter(Boolean).length });
        say('Đã ghi nhận “' + name + '” (bản demo, lưu trên máy này, hiện có ' + (n || count('eco_partners')) + ' đăng ký).');
        $('#partner-form').reset();
        return;
      }
      document.dispatchEvent(new CustomEvent('eco:partner'));
      say('Đã gửi đăng ký của “' + name + '” đến đội thi. Đội sẽ liên hệ xác minh và khảo sát thực tế trước khi đưa cơ sở lên ứng dụng.');
      $('#partner-form').reset();
    });
  }

  /* ---------- API cho trợ lí Heri và các mục khác ---------- */
  function show(tourId, planId, people, from) {
    if (Eco.PLANS[planId]) state.plan = planId;
    if (people) state.people = Math.max(1, Math.min(200, Math.round(people)));
    if (from) state.from = from;
    if (window.EcoPages && window.EcoPages.current() !== 'eco-score-tour') window.EcoPages.go('eco-score-tour');
    showTab('est-chon');                                          // đang ở mục Làng nghề hay Homestay thì về «Chọn tour»
    view('tour');
    select(tourId, true);
    const v = $('#tour-video');
    if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  window.EcoUI = { showQuote: show, select };

  /* bấm một thẻ tour: lật sang trang tour (video ngay dưới chữ «Chọn tour», báo giá bên cạnh); video và lời bình tự chạy cùng lúc (22/12/2026, sếp dặn) */
  function choose(tourId, act) {
    state.tong = false;
    select(tourId, act !== 'eco');                               // xem Eco Score thì không tự phát video
    if (act === 'eco') flip('eco', 'list'); else flip('tour');
  }

  /* ---------- thanh mục của trang: mỗi lúc chỉ hiện MỘT mục (Chọn tour | Làng nghề | Homestay) ---------- */
  const TABS = ['est-chon', 'est-lang-nghe', 'est-homestay'];
  function showTab(id) {
    if (TABS.indexOf(id) < 0) id = TABS[0];
    TABS.forEach((x) => { const pn = document.getElementById(x); if (pn) pn.hidden = x !== id; });
    document.querySelectorAll('#est-nav a').forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    document.dispatchEvent(new CustomEvent('eco:tab', { detail: id }));   // video tự dừng; bản đồ homestay nạp khi mở mục Homestay
  }
  window.EcoTabs = {
    show: showTab,
    reset: () => { showTab(TABS[0]); view('list'); },
    reveal: (el) => { const pn = el && el.closest && el.closest('.est-panel'); if (!pn) return null; showTab(pn.id); if (pn.id === TABS[0]) view('list'); return $('#est-nav'); }   // trả về thanh mục để trang cuộn tới đó
  };
  const nav = $('#est-nav');
  if (nav) nav.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#est-"]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();                      // không để bộ chuyển trang cuộn đi nơi khác
    const id = a.getAttribute('href').slice(1);
    showTab(id);
    if (id === TABS[0]) flip('list');
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-xem-eco]')) { flip('eco'); return; }
    const b = e.target.closest('#est-back');
    if (b) flip(b.dataset.to || 'list');
  });

  renderTours(); initBooking(); initSchool(); initPartners();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#eco-score-tour [data-plan]');
    if (b) { state.plan = b.dataset.plan; select(state.tour, false); return; }
    const f = e.target.closest('#eco-score-tour [data-from]');
    if (f) { state.from = f.dataset.from; select(state.tour, false); }
  });
  const cards = $('#tour-cards');
  if (cards) cards.addEventListener('click', (e) => { const b = e.target.closest('.tc'), a = e.target.closest('[data-act]'); if (b) choose(b.dataset.tour, a && a.dataset.act); });
  const showTotal = () => {
    if (!state.people) { const a = $('#tv-ask'); if (a) a.hidden = false; const i = $('#tv-people'); if (i) i.focus(); return; }
    state.tong = true;
    select(state.tour, false, true);                             // chỉ tính lại giá, không nạp lại video
  };
  // gõ số người thì chỉ ghi nhớ và xóa tổng cũ (không dựng lại khung, để bấm «Tổng tiền» không bị hụt)
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'tv-people') return;
    const v = Math.round(Number(e.target.value) || 0);
    state.people = v > 0 ? Math.min(200, v) : 0;
    state.tong = false;
    const t = $('#tv-tong'), a = $('#tv-ask');
    if (t) t.innerHTML = '<span>Tổng tiền</span><b>Bấm để xem</b>';
    if (a) a.hidden = true;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'tv-people') showTotal(); });
  document.addEventListener('click', (e) => { if (e.target.closest('#tv-tong')) showTotal(); });
})();
