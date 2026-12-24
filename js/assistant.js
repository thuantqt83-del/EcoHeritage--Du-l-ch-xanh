/* Trợ lí Heri — trợ lý ảo (bản demo). Nâng cấp 12/12/2026: năm khả năng.
 *   1. Tư vấn tour theo ngân sách và thời gian      2. Ghép điểm di sản với làng nghề gần nhau
 *   3. Phương án tiết kiệm và phương án xanh         4. Tính chi phí từng khoản
 *   5. Giải thích vì sao đề xuất hành trình đó
 * Bản 22/12/2026: hai tour «Nem nắm và hát chèo» đã bỏ; còn tour 2 ngày 1 đêm «48 giờ sống chậm và chạm di sản» (có video, chỉ tiền ngủ là giá thật) và tour một ngày làng nghề Hải Hậu.
 * Bản 12/12/2026 (lần 2): biết thêm ba tour ở Hải Hậu và Eco host Trực Thắng (nhóm 5 khách, đoàn 15 khách, một ngày làng nghề), giá thật của
 * Trực Thắng theo phiếu ghi giá 06/12/2026, quà đặc sản có giá thật từ Chợ xanh. Tọa độ các làng Hải Hậu là ước chừng, Heri nói rõ như vậy.
 * Hiểu câu hỏi bằng quy tắc (tách số người, số ngày, ngân sách, sở thích, tên điểm, tên tour). Mọi con số do heri-tu-van.js
 * lấy từ bộ máy báo giá (tours.js, eco-score.js) và tọa độ ở data.js. Chưa dùng mô hình ngôn ngữ lớn, chạy được khi mất mạng. */
(function () {
  'use strict';

  const Eco = window.Eco, SITES = window.HERITAGE, THEMES = window.THEMES, H = window.HeriAdvisor;
  const log = document.getElementById('chat-log');
  if (!Eco || !SITES || !H || !log) return;

  const A = Eco.ASSUMPTIONS, byId = H.byId;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const vnd = (n) => Math.round(n).toLocaleString('vi-VN') + ' đ';
  const tr = (n) => (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' triệu';
  const money = (n) => (n >= 1e6 ? tr(n) : Math.round(n / 1000).toLocaleString('vi-VN') + ' nghìn');
  const kg = (x) => Eco.fmt.kg(x);
  const form = $('#chat-form'), input = $('#chat-input'), chips = $('#chat-chips');
  const planLabel = (id) => Eco.PLANS[id].label;

  const NEW_SLOTS = () => ({ people: null, days: null, budget: null, perPerson: false, budgetAssumed: false, from: 'stop', themes: [], regions: [], multi: false, want: [], pref: null, tourId: null });
  const slots = NEW_SLOTS();
  let ctx = { tourId: null, planId: null }, skip = 0;       // ctx: tour và phương án Heri vừa đưa ra, để trả lời «vì sao», «chi phí», «so sánh»

  /* ---------- hiển thị ---------- */
  function add(role, html) {
    const el = document.createElement('div');
    el.className = 'msg ' + role;
    el.innerHTML = html;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function setChips(list) {
    chips.innerHTML = list.map((c) => '<button type="button">' + esc(c) + '</button>').join('');
  }
  function botSay(html, after, delay) {
    const t = add('bot', '<span class="typing" aria-label="Heri đang soạn"><i></i><i></i><i></i></span>');
    setTimeout(() => { t.innerHTML = html; log.scrollTop = log.scrollHeight; if (after) after(); }, delay == null ? 450 : delay);
  }
  const tourBtn = (t) => '<button type="button" class="heri-link" data-ask="' + esc('Báo giá tour ' + t.name) + '">' + esc(t.name) + '</button>';
  const SO_TOUR_HH = () => ({ 1: 'một', 2: 'hai', 3: 'ba', 4: 'bốn' }[(Eco.HH_TOURS || []).length] || String((Eco.HH_TOURS || []).length));   // đếm tour ở Hải Hậu theo dữ liệu, khỏi sửa chữ khi thêm bớt tour
  const CHIPS_HH = ['Chương trình theo giờ', 'Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'Quà đặc sản Hải Hậu', 'Tour khác'];
  const CHIPS_AFTER = ['Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'So sánh rẻ và xanh', 'Thêm làng nghề gần', 'Tour khác'];

  /* ---------- hiểu câu ---------- */
  const norm = (t) => t.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const TOUR_ALIAS = { 'ba-vung-xanh': ['ba vung xanh', 'ba vung mot hanh trinh'] };
  function findTour(t) {
    const nt = ' ' + norm(t) + ' ';
    return (Eco.ALL_TOURS || Eco.TOURS).find((tour) => [norm(strip(tour.name))].concat(TOUR_ALIAS[tour.id] || []).some((a) => nt.indexOf(' ' + a + ' ') >= 0));
  }

  /* số tiền: «1,5 triệu», «1tr5», «2 triệu 500», «500k», «500.000đ» */
  function parseMoney(t) {
    let m;
    if ((m = t.match(/(\d{1,2})\s*(?:trieu|tr)\s*(\d{1,3})\b(?!\s*(?:nguoi|ngay|khach|hs|hoc|em\b|ban\b|thanh|bac|me\b|k\b|tr\b|trieu|%))/))) {
      const f = m[2].length === 1 ? +m[2] / 10 : m[2].length === 2 ? +m[2] / 100 : +m[2] / 1000;
      return (+m[1] + f) * 1e6;
    }
    if ((m = t.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr|nghin|ngan|k)\b/))) {
      const v = parseFloat(m[1].replace(',', '.'));
      return m[2].startsWith('tr') ? v * 1e6 : v * 1e3;
    }
    if ((m = t.match(/(\d{1,3}(?:[.,]\d{3})+|\d{5,})\s*(?:d|dong|vnd)\b/))) return parseInt(m[1].replace(/[.,]/g, ''), 10);
    return null;
  }

  /* bỏ tên tour khỏi câu trước khi tách số liệu: tên «Đoàn 15 khách…» không được tính là khách vừa nói số người */
  function dropName(t, tour) {
    const toks = norm(strip(tour.name)).split(' ').filter(Boolean);
    return t.replace(new RegExp(toks.join('[^a-z0-9]+')), ' ');
  }
  const WANTS = [['ken-dong', /ken dong|pham phao/], ['nha-tho', /nha tho|hung nghia|hai ly/], ['nem-nam', /nem nam/], ['hat-cheo', /hat cheo|hat van|nghe hat|chau van/], ['homestay', /homestay|home stay|eco ?host|o lai|ngu lai|nghi qua dem/],
    ['truc-thang', /truc thang/], ['ban-nhan', /banh nhan/], ['chieu-coi', /chieu coi|det chieu|xe day/]];

  function parse(raw) {
    const full = strip(raw), named = findTour(full), found = {};
    const t = named ? dropName(full, named) : full;
    let m;
    if ((m = t.match(/(\d{1,3})\s*(nguoi|khach|ban|hs|hoc sinh|em|thanh vien|bac|me)\b/))) { slots.people = +m[1]; found.people = true; }
    else if (/mot minh|di mot minh/.test(t)) { slots.people = 1; found.people = true; }
    else if (/cap doi|hai nguoi|vo chong/.test(t)) { slots.people = 2; found.people = true; }

    if ((m = t.match(/(\d{1,2})\s*ngay/))) { slots.days = +m[1]; found.days = true; }
    else if (/trong ngay|di trong ngay/.test(t)) { slots.days = 1; found.days = true; }
    else if (/cuoi tuan/.test(t)) { slots.days = 2; found.days = true; }

    const mv = parseMoney(t);
    if (mv != null) {
      slots.budget = mv; found.budget = true;
      slots.perPerson = /(moi nguoi|\/ ?nguoi|mot nguoi|1 nguoi|moi khach|\/ ?khach|dau nguoi|moi ban|moi em|moi hoc sinh)/.test(t);
      slots.budgetAssumed = !slots.perPerson && !/(tong|ca nhom|ca doan|ca hoi|ca nha|tat ca|cho \d* ?(nguoi|khach|ban|em|hoc sinh))/.test(t);
    }

    /* chỉ những gì câu NÀY nói mới tính là «tìm thấy»; sở thích cũ vẫn giữ trong slots (trước đây sở thích cũ làm câu nào cũng bị coi là có sở thích mới) */
    const th = new Set(), rg = new Set();
    if (/tam linh|hanh huong|ngoi chua|chua tam chuc|chua bai dinh|phu day|den tran|phat diem|bai dinh/.test(t)) th.add('tam-linh');
    if (/lang nghe|nghe nhan|lang lua|det lua|lang trong|son mai|duc dong|\bren\b|thu cong|\bmuoi\b/.test(t)) th.add('lang-nghe');
    if (/\bbien\b|\bchim\b|rung ngap man|xuan thuy|sinh thai|thien nhien|\bmuoi\b|hai san/.test(t)) th.add('thien-nhien');
    if (/trang an|thuyen cheo|hang dong|hoa lu/.test(t)) { th.add('thien-nhien'); rg.add('ninh-binh'); }
    if (/ha nam/.test(t)) rg.add('ha-nam');
    if (/nam dinh/.test(t)) rg.add('nam-dinh');
    if (/ninh binh/.test(t)) rg.add('ninh-binh');
    const multiNow = /ba vung|lien vung|ca ba|ca 3|ba tinh/.test(t);
    if (multiNow) slots.multi = true;
    slots.themes = Array.from(new Set(slots.themes.concat(Array.from(th)))); slots.regions = Array.from(new Set(slots.regions.concat(Array.from(rg))));
    if (th.size || rg.size || multiNow) found.theme = true;

    const wn = new Set();
    WANTS.forEach((w) => { if (w[1].test(t)) wn.add(w[0]); });
    if (/hai hau/.test(t)) { wn.add('vung-hai-hau'); if (/lang nghe|nghe nhan|xe day|chieu|muoi|banh nhan/.test(t)) wn.add('hai-hau'); }
    if (wn.size) { slots.want = Array.from(new Set(slots.want.concat(Array.from(wn)))); found.want = true; }

    if (/ha noi/.test(t)) { slots.from = 'hn'; found.from = true; }
    else if (/tai cho|o dia phuong|khong tu ha noi/.test(t)) { slots.from = 'stop'; }
    if (/xanh nhat|it phat thai|than thien moi truong|xanh hon|giam co2/.test(t)) { slots.pref = 'xanh-nhat'; found.pref = true; }
    else if (/re nhat|tiet kiem|re hon|giam gia/.test(t)) { slots.pref = 'tiet-kiem'; found.pref = true; }

    if (named) { slots.tourId = named.id; found.tour = true; }
    return { t: full, found };
  }

  /* các điểm ở Hải Hậu và Trực Thắng (js/hai-hau.js): không nằm trong 14 điểm di sản, nên tìm riêng */
  const HH_ALIAS = [['truc thang', 'hh-truc-thang'], ['eco host', 'hh-truc-thang'], ['dong cuong', 'hh-dong-cuong'], ['banh nhan', 'hh-dong-cuong'], ['giap nam', 'hh-giap-nam'],
    ['xe day', 'hh-giap-nam'], ['an dao', 'hh-an-dao'], ['det chieu', 'hh-an-dao'], ['chieu coi', 'hh-an-dao'], ['hai dong', 'hh-hai-dong'], ['lam muoi', 'hh-hai-dong'], ['ruong muoi', 'hh-hai-dong'],
    ['hung nghia', 'hh-nha-tho-hung-nghia'], ['nha tho do', 'hh-nha-tho-do'], ['hai ly', 'hh-nha-tho-do'], ['ken dong', 'hh-ken-dong'], ['pham phao', 'hh-ken-dong']];
  function findHH(t) {
    const hit = HH_ALIAS.find((a) => new RegExp('(^|[^a-z0-9])' + a[0] + '($|[^a-z0-9])').test(t));
    return hit ? byId[hit[1]] : null;
  }
  function findSite(t) {
    return findHH(t) || SITES.find((s) => {
      const names = [strip(s.short), strip(s.name), s.id.replace(/-/g, ' ')];
      return names.some((n) => n.length > 3 && t.includes(n));
    });
  }
  /* mọi điểm được nhắc trong câu, kể cả cách gọi theo nghề («làng lụa», «thêu ren»); chỉ dùng cho việc ghép điểm */
  const CRAFT_ALIAS = [['lang lua', 'nha-xa'], ['det lua', 'nha-xa'], ['lang trong', 'doi-tam'], ['theu ren', 'van-lam'], ['lang muoi', 'bach-long'], ['duc dong', 'y-yen'], ['son mai', 'y-yen'], ['cum lang nghe', 'y-yen']];
  function mentionedSites(t) {
    const out = SITES.filter((s) => [strip(s.short), strip(s.name), s.id.replace(/-/g, ' ')].some((n) => n.length > 3 && t.includes(n)));
    CRAFT_ALIAS.forEach((a) => { if (t.includes(a[0]) && !out.some((s) => s.id === a[1])) out.push(byId[a[1]]); });
    return out;
  }
  function regionsIn(t) {
    return [['ha nam', 'ha-nam'], ['nam dinh', 'nam-dinh'], ['ninh binh', 'ninh-binh']].filter((r) => t.includes(r[0])).map((r) => r[1]);
  }

  /* ---------- nhận ý định ---------- */
  const RE = {
    why: /(vi sao|tai sao|ly do|sao lai|co so nao|can cu|dua vao dau|giai thich (tour|hanh trinh|de xuat|goi y|lua chon|cach chon|ke hoach))/,
    cost: /(chi phi|tung khoan|chia khoan|bang gia|tinh tien|bao nhieu tien|tong tien|chi tiet gia|can bao nhieu|het bao nhieu|\bgia\b.*bao nhieu)/,
    compare: /(so sanh|tiet kiem.*\bxanh|\bxanh.*tiet kiem|\bre\b.*\bxanh|khac nhau|nen chon phuong an)/,
    gift: /(mua qua|qua luu niem|qua tang|qua dac san|dac san|mua gi|mang ve|cho xanh|mua banh|mua keo|mua nem|mua gio)/,
    fb: /(facebook|\bfb\b|duong dan|\blink\b|khach san|resort|nha hang|noi o|cho o|bao gia qua)/,
    program: /(chuong trinh|lich trinh|theo gio|may gio|gio giac|buoi toi lam gi)/,
    listHH: /(tour nao|nhung tour|cac tour|danh sach tour|tour .*co gi|co gi o|tour hai hau|tour truc thang|co tour)/
  };
  const planFromText = (t) => (/tiet kiem|re nhat/.test(t) ? 'tiet-kiem' : /can bang/.test(t) ? 'can-bang' : /xanh nhat|\bxanh\b/.test(t) ? 'xanh-nhat' : null);

  function pairKind(t, found) {
    if (found.people || found.days || found.budget || /gan ha noi/.test(t) || findHH(t)) return null;
    const sites = mentionedSites(t);
    const addOn = /\bthem\b.*(lang nghe|diem)|bo sung.*lang nghe/.test(t);
    const near = /\bgan\b|canh|ke ben|lan can|di cung|di kem|ket hop|ghep|noi lien|\bghe\b/.test(t);
    const craft = /lang nghe|nghe nhan|lang lua|det lua|lang trong|theu ren|lang muoi|cum lang|duc dong|son mai/.test(t) || sites.some(H.isCraft);
    if (addOn && ctx.tourId && !sites.length) return 'addon';
    if (!near || !craft) return null;
    if (/\btour\b|bao gia|\blap\b/.test(t) && !/\bgan\b|canh|ke ben|lan can|di cung/.test(t) && !sites.length) return null;   // «ghép tour…» là dựng tour, không phải ghép điểm
    if (/\bthem\b/.test(t) && ctx.tourId && !sites.length) return 'addon';
    return 'pair';
  }

  /* ---------- 1 + 3. tư vấn tour, ngân sách, ba phương án ---------- */
  const sameAll = (row) => row.res.every((r) => r.perPerson === row.res[0].perPerson && r.score === row.res[0].score);   // tour giá niêm yết: ba phương án giống nhau
  const dur = (t) => Eco.durOf(t);
  function card(r, i, bestIdx, perBudget, tag, label) {
    const fit = perBudget == null ? '' : r.perPerson <= perBudget ? '<em>✔ vừa ngân sách</em>' : '<em class="over">vượt ' + money((r.perPerson - perBudget) * r.people) + '</em>';
    return '<button type="button" class="opt' + (i === bestIdx ? ' best' : '') + '" data-tour="' + r.tour.id + '" data-plan="' + r.plan.id + '">' +
      '<b><span>' + (label || r.plan.label) + (i === bestIdx && !label ? ' · gợi ý' : '') + (tag || '') + '</span><span>' + money(r.perPerson) + '/người</span></b>' +
      '<span>Tổng ' + money(r.total) + ' · Eco Score ' + r.score + '/100 (ước tính)' + (r.km > 0 ? ' · CO₂ ước tính ' + kg(r.eco.co2.perPerson) + ' kg/người ' : ' ') + fit + '</span></button>';
  }

  function budgetLine(rec) {
    if (rec.perBudget == null) return '';
    return '<p class="muted">Ngân sách ' + money(slots.budget) + (slots.perPerson ? ' mỗi người' : ' cho cả nhóm (khoảng ' + money(rec.perBudget) + '/người)') +
      (slots.budgetAssumed ? '. Mình hiểu đây là tổng cho cả nhóm; nếu là mỗi người, bạn nhắn «mỗi người» nhé.' : '') + '</p>';
  }

  function planReply(extraNote, then) {
    const rec = H.recommend(slots), row = H.pickRow(rec, skip, slots.tourId), tour = row.tour, perBudget = rec.perBudget;
    const bestIdx = H.pickPlan(row, slots.pref);
    ctx = { tourId: tour.id, planId: row.res[bestIdx < 0 ? 0 : bestIdx].plan.id };

    let note = '';
    const lack = (slots.want || []).filter((w) => (w === 'nem-nam' || w === 'hat-cheo') && (tour.tags || []).indexOf(w) < 0);
    if (lack.length) note += '<p>Hiện Heritage Go chưa có tour riêng cho ' + (lack.length > 1 ? 'làm nem nắm và nghe hát chèo' : lack[0] === 'nem-nam' ? 'làm nem nắm' : 'nghe hát chèo') + ', nên mình gợi ý tour gần nhu cầu nhất. Hai trải nghiệm này vẫn đặt riêng được ở mục <a href="#trang-cho-xanh">Chợ xanh</a> (Eco host Trực Thắng).</p>';
    const gf = H.groupFit(tour, slots.people);
    if (!gf.ok) {
      const alt = rec.rows.find((x) => x.tour.group && x.tour !== tour && H.groupFit(x.tour, slots.people).ok);
      note += '<p>Lưu ý: tour này đội đề xuất cho nhóm <b>' + gf.group.min + '–' + gf.group.max + ' khách</b> (chờ cơ sở xác nhận), nhóm bạn có ' + slots.people + ' người' +
        (alt ? '. Hợp nhóm bạn hơn: ' + tourBtn(alt.tour) + '.' : '.') + '</p>';
    }
    if (slots.days && slots.days > 3) note += '<p>Hiện tour dài nhất là 3 ngày, mình gợi ý tour gần nhất với yêu cầu của bạn.</p>';
    else if (slots.days && !H.daysMatch(tour, slots.days) && !slots.tourId) note += '<p>Tour phù hợp nhất đang là ' + dur(tour) + ' (bạn yêu cầu ' + slots.days + ' ngày).</p>';
    const dg = H.daysGap(rec, row);
    if (dg && !slots.tourId) note += '<p>Lý do đổi ngày: các tour ' + slots.days + ' ngày rẻ nhất là <b>' + esc(dg.row.tour.name) + '</b>, ' + money(dg.q.perPerson) + '/người, cao hơn ngân sách ' + money(dg.short) + '/người.</p>';

    if (perBudget != null && bestIdx < 0) {
      const c = row.res[0];
      note += '<p>Cả ba phương án đều vượt ngân sách. Rẻ nhất là ' + money(c.perPerson) + '/người (thiếu ' + money(c.perPerson - perBudget) + '/người, ' + money((c.perPerson - perBudget) * c.people) + ' cho cả nhóm).</p>';
      const alt = rec.ranked.find((x) => x.anyFit);
      if (alt) note += '<p>Tour vừa ngân sách hơn: ' + tourBtn(alt.tour) + ' (' + dur(alt.tour) + ', từ ' + money(alt.res[0].perPerson) + '/người).</p>';
      else {
        const g = H.budgetGap(rec);
        if (g && g.row !== row) note += '<p>Với ngân sách này chưa tour nào đủ. Rẻ nhất toàn bộ là ' + tourBtn(g.row.tour) + ': ' + money(g.q.perPerson) + '/người.</p>';
        if (g && g.group) note += '<p>Đi nhóm từ ' + A.GROUP_MIN + ' người được giảm ' + Math.round(A.GROUP_DISC * 100) + '%: ' + esc(g.row.tour.name) + ' còn ' + money(g.group.perPerson) + '/người, vừa ngân sách.</p>';
        else note += '<p>Bạn có thể tăng ngân sách' + (tour.days > 1 ? ', bớt một ngày' : '') + ' hoặc đi nhóm từ ' + A.GROUP_MIN + ' người để được giảm ' + Math.round(A.GROUP_DISC * 100) + '%.</p>';
      }
    }
    const alts = perBudget != null && bestIdx >= 0 ? rec.ranked.filter((x) => x !== row && x.anyFit).slice(0, 2) : [];
    const more = alts.length ? '<p>Cũng vừa ngân sách: ' + alts.map((x) => tourBtn(x.tour) + ' (' + dur(x.tour) + ', từ ' + money(x.res[0].perPerson) + '/người)').join('; ') + '.</p>' : '';

    const one = row.res[0], same = sameAll(row), real = !!one.real;
    if (real && tour.real && tour.real.partial) note += '<p>Trong giá này chỉ <b>tiền ngủ ' + money(one.thatSum) + '/người</b> là <b>giá thật</b> theo phiếu ghi giá của cơ sở (06/12/2026); vé, ăn, đi lại là giá tham khảo. Chưa có thỏa thuận giảm giá nhóm với cơ sở.</p>';
    else if (real) note += '<p>Giá <b>' + money(one.thatSum) + '/người</b> là <b>giá thật</b> theo phiếu ghi giá của cơ sở (06/12/2026), khách trả đúng giá niêm yết' +
      (one.thatSum < one.perPerson ? '; phần còn lại (vé, ăn, đi lại) là giá tham khảo' : '') + '. Chưa có thỏa thuận giảm giá nhóm với cơ sở nên chưa áp mức giảm từ ' + A.GROUP_MIN + ' người.</p>';
    else if (tour.nguonGia) note += '<p>' + esc(tour.nguonGia) + '.</p>';
    if (tour.daChay) note += '<p class="muted">' + esc(tour.daChay) + '</p>';
    const cards = same ? card(one, 0, 0, perBudget, ' · giá niêm yết', real ? 'Giá trọn gói' : 'Giá') : row.res.map((r, i) => card(r, i, bestIdx, perBudget)).join('');
    const html = budgetLine(rec) + '<p>' + (extraNote || '') + 'Mình gợi ý tour <b>' + esc(tour.name) + '</b> (' + dur(tour) + ') cho ' + slots.people + ' người' + (slots.from === 'hn' ? ', xuất phát từ Hà Nội' : '') + ':</p>' +
      '<ul>' + tour.highlights.map((h) => '<li>' + esc(h) + '</li>').join('') + '</ul>' + note +
      '<div class="opts">' + cards + '</div>' + more +
      '<p class="muted" style="margin-top:8px">' + (real ? 'Dòng nào ghi «giá thật» là giá của cơ sở; dòng ghi «tham khảo» là giá tham khảo.' : 'Giá là giá tham khảo.') + ' Chạm vào thẻ giá để xem chi tiết và nhận báo giá.</p>';
    const fbChip = window.FbLinks && window.FbLinks.count(tour.id) ? ['Nơi ở, link Facebook'] : [];
    botSay(html, () => { setChips((tour.program ? CHIPS_HH : CHIPS_AFTER).concat(fbChip)); if (then) then(); });
  }

  /* ---------- 3. so sánh phương án tiết kiệm và phương án xanh ---------- */
  function focus() {
    const rec = H.recommend(slots), row = H.pickRow(rec, skip, ctx.tourId);
    const pi = Math.max(0, H.PLAN_IDS.indexOf(ctx.planId));
    return { rec, row, pi, q: row.res[pi] };
  }

  function compareReply() {
    const { rec, row } = focus(), c = H.compare(rec, row), per = rec.perBudget, g = c.green, cheap = c.cheap, n = rec.people;
    const bestIdx = H.pickPlan(row, null);
    if (c.same) {
      botSay('<p>Tour <b>' + esc(row.tour.name) + '</b> có giá niêm yết của cơ sở và chỉ ở một điểm, nên ba phương án (Tiết kiệm, Cân bằng, Xanh nhất) <b>giống hệt nhau</b>: ' + money(cheap.perPerson) + '/người, Eco Score ' + cheap.score + '/100 (ước tính).</p>' +
        '<p>Phần đi lại mới tạo ra khác biệt. Nhắn «xuất phát từ Hà Nội» để mình so sánh rẻ và xanh cho cả đường đi và về.</p>', () => setChips(['Chi phí từng khoản', 'Xuất phát từ Hà Nội', 'Vì sao gợi ý tour này?', 'Tour khác']));
      return;
    }
    const ps = [];
    if (c.greenIdx === 0) ps.push('Với tour này, phương án rẻ nhất cũng là phương án xanh nhất: không phải đánh đổi giữa giá và mức xanh.');
    else {
      ps.push('Chọn <b>' + g.plan.label + '</b> thay vì <b>Tiết kiệm</b>: trả thêm <b>' + money(c.dPrice) + '/người</b> (' + money(c.dPrice * n) + ' cho cả nhóm); CO₂ giảm ' + kg(c.dCo2) + ' kg/người' + (c.dCo2Pct ? ' (−' + c.dCo2Pct + '%)' : '') + '; Eco Score ' + (c.dScore >= 0 ? '+' : '') + c.dScore + ' điểm.');
      if (c.dCo2 < 0.5) ps.push('Mức giảm CO₂ tuyệt đối khá nhỏ (dưới 0,5 kg/người), bạn cân nhắc xem có đáng trả thêm không.');
      if (!c.fullIsGreen) {
        const f = c.full, cf = f.eco.co2.perPerson, cg = g.eco.co2.perPerson, close = Math.abs(cf - cg) <= Math.max(0.1, 0.03 * Math.min(cf, cg));
        ps.push('«Xanh nhất» đắt hơn «' + g.plan.label + '» ' + money(f.perPerson - g.perPerson) + '/người, CO₂ ' + (close ? 'gần như bằng nhau' : 'là ' + kg(cf)) + ' (' + kg(cf) + ' so với ' + kg(cg) + ' kg/người), Eco Score ' + f.score + ' so với ' + g.score + '. Với tour này trả thêm chưa đổi được mức xanh đáng kể, nên mình coi «' + g.plan.label + '» là phương án xanh. Lưu ý: nhãn «Đạt Eco Score khi đi theo tour gợi ý» của ứng dụng chỉ ghi cho phương án Xanh nhất.');
      }
    }
    if (per != null) {
      const cf = cheap.perPerson <= per, gf = g.perPerson <= per;
      ps.push('Ngân sách ' + money(per) + '/người: Tiết kiệm ' + (cf ? 'vừa' : 'vượt ' + money(cheap.perPerson - per)) + '; ' + g.plan.label + ' ' + (gf ? 'vừa' : 'vượt ' + money(g.perPerson - per)) + '.');
      if (!gf && c.inBudget && c.inBudgetIdx !== 0) ps.push('Phương án xanh nhất còn vừa ngân sách: <b>' + c.inBudget.plan.label + '</b> (' + money(c.inBudget.perPerson) + '/người, CO₂ ' + kg(c.inBudget.eco.co2.perPerson) + ' kg/người).');
    }
    if (c.groupTip) ps.push('Mẹo tiết kiệm: đi từ ' + c.groupTip.people + ' người được giảm ' + Math.round(A.GROUP_DISC * 100) + '%, phương án «' + g.plan.label + '» còn ' + money(c.groupTip.perPerson) + '/người (bớt ' + money(c.groupTip.save) + '/người).');
    const cards = c.greenIdx === 0 ? card(cheap, 0, bestIdx, per, ' · rẻ và xanh') : card(cheap, 0, bestIdx, per, ' · rẻ nhất') + card(g, c.greenIdx, bestIdx, per, ' · xanh');
    botSay('<p>So sánh hai hướng cho tour <b>' + esc(row.tour.name) + '</b> (' + n + ' người):</p><div class="opts">' + cards + '</div>' +
      ps.map((p) => '<p style="margin-top:8px">' + p + '</p>').join('') + '<p class="muted">CO₂ và Eco Score là số ước tính của đội thi; giá là giá tham khảo.</p>',
    () => setChips(['Chi phí từng khoản', 'Vì sao gợi ý tour này?', 'Thêm làng nghề gần', 'Tour khác']));
  }

  /* ---------- 4. chi phí từng khoản ---------- */
  function costReply(planId) {
    if (planId) ctx.planId = planId;
    const { rec, row, pi, q } = focus(), b = H.breakdown(q), n = q.people, per = rec.perBudget;
    const share = (a) => Math.round(100 * a / b.subtotal);
    const rows = b.lines.map((l) => {
      const sub = l.key === 'transport' ? b.transport.filter((x) => x.cost > 0).map((x) => '<div class="r sub"><span>' + esc(x.label) + ' ' + x.km + ' km' + (x.mode === 'train' ? ' (có phí lên tàu cố định)' : '') + '</span><span>' + vnd(x.cost) + '</span></div>').join('') : '';
      const tag = q.real ? (l.src === 'that' ? ' <small>(giá thật)</small>' : ' <small>(tham khảo)</small>') : '';
      return '<div class="r"><span>' + esc(l.label) + tag + '</span><span>' + vnd(l.amount) + '</span></div>' + sub;
    }).join('');
    const top = b.lines.slice().sort((a, c) => c.amount - a.amount)[0];
    let html = '<p>Chi phí tour <b>' + esc(row.tour.name) + '</b>, phương án <b>' + q.plan.label + '</b>, ' + n + ' người' + (q.from === 'hn' ? ', xuất phát từ Hà Nội' : '') + (q.real ? ' (dòng ghi «giá thật» theo phiếu ghi giá 06/12/2026 của cơ sở, dòng ghi «tham khảo» là giá tham khảo; tính cho <b>mỗi người</b>):</p>' : ' (giá tham khảo, tính cho <b>mỗi người</b>):</p>') +
      '<div class="heri-bang">' + rows + '<div class="r sum"><span>Cộng các khoản</span><span>' + vnd(b.subtotal) + '</span></div>' +
      (b.discount ? '<div class="r"><span>Giảm giá nhóm từ ' + A.GROUP_MIN + ' người (' + Math.round(A.GROUP_DISC * 100) + '%)</span><span>−' + vnd(b.discount) + '</span></div>' : '') +
      '<div class="r sum"><span>Khách trả (làm tròn lên nghìn đồng)</span><span>' + vnd(b.perPerson) + '/người</span></div>' +
      '<div class="r sum"><span>Cho ' + n + ' người</span><span>' + vnd(b.total) + '</span></div></div>';
    const ps = ['Khoản lớn nhất là <b>' + esc(top.label.replace(/\s*\(.*$/, '').toLowerCase()) + '</b> (' + share(top.amount) + '% các khoản). Khoảng ' + money(b.localMoney) + ' ở lại địa phương (vé, ăn, lưu trú; ước tính 90%).',
      'Khách trả đúng giá này, không phụ thu; phí nền tảng 9% (hoa hồng 6% + phí dịch vụ 3%) do đối tác trả.'];
    if (per != null) ps.unshift('Ngân sách ' + money(per) + '/người: ' + (b.perPerson <= per ? 'còn dư ' + money(per - b.perPerson) + '/người.' : 'thiếu ' + money(b.perPerson - per) + '/người (' + money((b.perPerson - per) * n) + ' cho cả nhóm).'));
    const hn = H.hanoiExtra(q);
    if (hn) ps.push('Chưa tính đường từ Hà Nội. Nếu xuất phát từ Hà Nội, thêm khoảng ' + money(hn.perPerson) + '/người (' + hn.km + ' km cả đi và về); nhắn «xuất phát từ Hà Nội» để mình tính lại.');
    if (q.real) ps.push('Chưa có thỏa thuận giảm giá nhóm với cơ sở nên nhóm đông cũng chưa được giảm; khi cơ sở đồng ý, đội sẽ cập nhật.');
    if (pi !== 0 && row.res[0].perPerson < q.perPerson) ps.push('Muốn giảm chi phí: chọn phương án Tiết kiệm (' + money(row.res[0].perPerson) + '/người) hoặc nhắn «so sánh rẻ và xanh».');
    botSay(html + ps.map((p) => '<p style="margin-top:6px">' + p + '</p>').join(''), () => setChips(['Vì sao gợi ý tour này?', 'So sánh rẻ và xanh', 'Thêm làng nghề gần', 'Tour khác']));
  }

  /* ---------- 5. giải thích vì sao đề xuất ---------- */
  function whyReply() {
    const { rec, row, pi } = focus(), ex = H.explain(rec, row, pi, skip), tour = ex.tour, q = ex.plan, items = [];
    ex.fit.forEach((f) => {
      if (f.k === 'days') items.push(f.ok ? 'Đúng <b>' + esc(f.dur) + '</b> như bạn cần.' : 'Bạn cần ' + f.asked + ' ngày, tour gần nhất đang là ' + f.got + ' ngày.' +
        (ex.daysGap ? ' Lý do: các tour ' + f.asked + ' ngày rẻ nhất cũng ' + money(ex.daysGap.q.perPerson) + '/người, cao hơn ngân sách ' + money(ex.daysGap.short) + '/người.' : ''));
      else if (f.k === 'theme') items.push(f.ok ? 'Hợp sở thích <b>' + esc(f.label) + '</b>: ' + (f.stops.length ? esc(f.stops.join(', ')) : 'có trong tour') + '.' : 'Tour này <b>chưa có</b> điểm ' + esc(f.label) + ' (chỗ chưa khớp yêu cầu của bạn).');
      else if (f.k === 'region') items.push(f.ok ? 'Có điểm ở ' + esc(f.label) + '.' : 'Chưa có điểm nào ở ' + esc(f.label) + '.');
      else if (f.k === 'want') items.push(f.ok ? 'Có đúng điều bạn nhắc: <b>' + esc(f.label) + '</b>.' : 'Tour này <b>chưa có</b> ' + esc(f.label) + '.');
      else if (f.k === 'group') items.push(f.ok ? 'Số khách <b>' + f.people + '</b> nằm trong nhóm đề xuất ' + f.min + '–' + f.max + ' khách (đội đề xuất, chờ cơ sở xác nhận).' : 'Số khách ' + f.people + (f.over ? ' đông hơn' : ' ít hơn') + ' nhóm đề xuất ' + f.min + '–' + f.max + ' khách của tour này.');
      else if (f.k === 'multi') items.push(f.ok ? 'Đi liên vùng Hà Nam – Nam Định – Ninh Bình đúng ý bạn.' : 'Chưa phải tour liên vùng.');
    });
    if (ex.blind) items.push('Bạn chưa nêu số ngày hay sở thích nên mình bắt đầu từ tour có Eco Score cao nhất trong ' + (Eco.ALL_TOURS || Eco.TOURS).length + ' tour (' + Math.max.apply(null, row.res.map((r) => r.score)) + '/100, ước tính). Nói thêm để mình chỉnh.');
    if (ex.skip > 0) items.push('Đây là lựa chọn xếp thứ ' + ex.position + ' theo mức phù hợp, vì bạn đã bấm «Tour khác».');
    if (ex.budget) items.push(ex.budget.fits ? 'Phương án <b>' + q.plan.label + '</b> giá <b>' + money(q.perPerson) + '/người</b>, trong ngân sách ' + money(rec.perBudget) + '/người (còn dư ' + money(ex.budget.gap) + ').'
      : 'Phương án <b>' + q.plan.label + '</b> giá ' + money(q.perPerson) + '/người, vượt ngân sách ' + money(-ex.budget.gap) + '/người; đây chỉ là tour sát yêu cầu nhất.');

    const stops = []; q.days.forEach((d) => d.items.forEach((it) => { if (it.type === 'stop') stops.push(it.name); }));
    const ruleTxt = { short: 'chặng dưới ' + A.SHORT_KM + ' km', mid: 'chặng ' + A.SHORT_KM + '–' + (A.LONG_KM - 1) + ' km', long: 'chặng từ ' + A.LONG_KM + ' km' + (tour.noTrain ? ', tuyến này chưa có tàu' : '') };
    const legs = ex.legs.map((l) => '<li>' + esc(l.from) + ' → ' + esc(l.to) + ': ' + l.km + ' km, <b>' + esc(l.label.toLowerCase()) + '</b> (' + ruleTxt[l.rule] + ')</li>').join('') +
      (ex.access ? '<li>Từ Hà Nội: ' + ex.access.km + ' km mỗi chiều, <b>' + esc(ex.access.label.toLowerCase()) + '</b></li>' : '');
    const o = ex.order;
    const orderTxt = o.near ? 'Thứ tự này đã gần như ngắn nhất (' + o.now + ' km giữa các điểm).'
      : 'Nếu chỉ chọn đường ngắn nhất thì đi ' + esc(o.bestOrder.join(' → ')) + ' (' + o.shortest + ' km thay vì ' + o.now + ' km). Thứ tự hiện tại theo thiết kế hành trình của đội: “' + esc(tour.tagline) + '”.';

    const bestNow = H.pickPlan(row, null);
    let planTxt;
    if (sameAll(row)) planTxt = 'Ba phương án giống nhau về giá và Eco Score vì tour này dùng <b>giá niêm yết của cơ sở</b> và chỉ ở một điểm (Eco Score ' + q.score + '/100).';
    else if (slots.pref) planTxt = 'Bạn muốn ' + (slots.pref === 'tiet-kiem' ? 'rẻ hơn' : 'xanh hơn') + ' nên mình đặt phương án <b>' + q.plan.label + '</b> lên đầu.';
    else if (bestNow === pi) planTxt = (ex.budget ? 'Trong các phương án vừa ngân sách, ' : 'Trong ba phương án, ') + '<b>' + q.plan.label + '</b> có Eco Score cao nhất (' + q.score + '/100)' + (pi !== 0 ? '; đắt hơn phương án rẻ nhất ' + money(q.perPerson - row.res[0].perPerson) + '/người' : '') + '.';
    else planTxt = 'Bạn đang xem phương án <b>' + q.plan.label + '</b> (Eco Score ' + q.score + '/100). Mình gợi ý đầu tiên là <b>' + row.res[bestNow].plan.label + '</b> vì Eco Score cao nhất (' + row.res[bestNow].score + '/100).';
    planTxt += q.km > 0 ? ' CO₂ ước tính ' + kg(q.eco.co2.perPerson) + ' kg/người' + (q.co2SavedPct > 0 ? ', thấp hơn ô tô riêng ' + q.co2SavedPct + '% trên cùng quãng đường.' : ', không thấp hơn ô tô riêng.') : ' Tour không có chặng đi lại bên trong nên CO₂ chỉ tính khi bạn chọn xuất phát từ Hà Nội.';

    const others = ex.others.map((x) => {
      const w = x.why;
      const why = w.type === 'budget' ? 'rẻ nhất cũng ' + money(w.cheapest) + '/người, vượt ngân sách ' + money(w.perBudget) + '/người'
        : w.type === 'days' ? w.days + ' ngày, bạn cần ' + w.asked + ' ngày'
        : w.type === 'group' ? 'đề xuất cho nhóm ' + w.min + '–' + w.max + ' khách, bạn đi ' + w.people + ' người'
        : w.type === 'want' ? 'chưa có ' + w.labels.join(', ')
        : w.type === 'theme' ? 'chưa có điểm ' + w.labels.join(', ')
        : w.type === 'region' ? 'nằm ở ' + w.region
        : 'cũng hợp yêu cầu nhưng xếp sau về mức phù hợp; giá từ ' + money(w.price) + '/người (tour đang chọn từ ' + money(w.chosenPrice) + '), ' + dur(x.tour) + ', Eco Score tối đa ' + w.score + ' (tour đang chọn ' + w.chosenScore + ')';
      return '<li>' + tourBtn(x.tour) + ': ' + why + '.</li>';
    }).join('');

    botSay('<p>Vì sao mình gợi ý <b>' + esc(tour.name) + '</b>, phương án <b>' + q.plan.label + '</b>:</p><ul>' + items.map((i) => '<li>' + i + '</li>').join('') + '</ul>' +
      (stops.length > 1 ? '<p><b>Thứ tự điểm:</b> ' + esc(stops.join(' → ')) + '. ' + orderTxt + '</p><ul>' + legs + '</ul>' : '<p><b>Điểm đến:</b> ' + esc(stops.join(', ')) + '. Tour ở một điểm nên không có thứ tự điểm hay chặng đi lại bên trong.</p>' + (legs ? '<ul>' + legs + '</ul>' : '')) +
      '<p><b>Vì sao phương án này:</b> ' + planTxt + '</p>' +
      (others ? '<p><b>Vì sao chưa chọn tour khác:</b></p><ul>' + others + '</ul>' : '') +
      '<p class="muted">' + (q.real ? 'Dòng ghi «giá thật» theo phiếu ghi giá 06/12/2026 của cơ sở; dòng ghi «tham khảo» là giá tham khảo. ' : 'Giá là giá tham khảo. ') + 'CO₂ tính theo hệ số DESNZ (Anh) 2026 cùng giả định số khách trên xe của đội thi; Eco Score là điểm ước tính, chưa phải chứng nhận.</p>',
    () => setChips(['Chi phí từng khoản', 'So sánh rẻ và xanh', 'Thêm làng nghề gần', 'Tour khác']));
  }

  /* ---------- 2. ghép điểm di sản với làng nghề gần nhau ---------- */
  const ecoWeight = (id) => { const c = ((window.ECO_SCORE || {}).tieuChi || []).find((x) => x.id === id); return c ? c.trongSo : null; };
  const craftWhy = () => (ecoWeight('lang-nghe') ? '<p class="muted">Ghép thêm làng nghề giúp tiêu chí «Chi tại làng nghề» (' + ecoWeight('lang-nghe') + '% Eco Score) và «Trải nghiệm bảo tồn di sản» (' + ecoWeight('di-san') + '%) tốt lên: tiền đến thẳng người làm nghề.</p>' : '');
  const kmTxt = (x) => x.km + ' km, ' + x.how;
  const withTours = (x) => (x.tours.length ? ' Đã có trong tour ' + x.tours.map(tourBtn).join(', ') + '.' : ' Chưa có tour sẵn gồm cả hai; chọn một tour gần đó rồi nhắn «Thêm làng nghề gần» để mình ước tính phần thêm.');

  function siteBlock(s) {
    if (H.isCraft(s)) {
      const list = H.nearbyHeritage(s.id, 3);
      return '<p><b>' + esc(s.short) + '</b> gần các điểm di sản:</p><ul>' + list.map((x) => '<li><b>' + esc(x.site.short) + '</b>: ' + kmTxt(x) + (x.near ? '' : ' (hơi xa)') + '.' + withTours(x) + '</li>').join('') + '</ul>';
    }
    const list = H.nearbyCrafts(s.id, 3), near = list.filter((x) => x.near);
    if (!near.length) return '<p><b>' + esc(s.short) + '</b> chưa có làng nghề nào trong ' + H.NEAR_KM + ' km; gần nhất là <b>' + esc(list[0].site.short) + '</b> (' + kmTxt(list[0]) + ').</p>';
    return '<p><b>' + esc(s.short) + '</b> ghép được với làng nghề gần:</p><ul>' + near.map((x) => '<li><b>' + esc(x.site.short) + '</b>: ' + kmTxt(x) + '.' + withTours(x) + '</li>').join('') + '</ul>';
  }

  function pairReply(t) {
    const named = mentionedSites(t);
    let html;
    if (named.length >= 2) {
      const a = named[0], b = named[1], km = Eco.legKm(a, b), tours = H.toursWith(a.id, b.id);
      html = '<p><b>' + esc(a.short) + '</b> và <b>' + esc(b.short) + '</b> cách nhau khoảng <b>' + km + ' km</b> (' + H.how(km) + ').' +
        (tours.length ? ' Hai điểm này đã nằm chung trong tour ' + tours.map(tourBtn).join(', ') + '.' : ' Chưa có tour sẵn gồm cả hai điểm.') + '</p>';
    } else if (named.length === 1) html = siteBlock(named[0]);
    else {
      const rg = regionsIn(t), list = H.pairs(rg[0]);
      html = '<p>Điểm di sản ' + (rg.length ? 'ở ' + esc(window.REGIONS[rg[0]]) + ' ' : '') + 'và làng nghề nằm gần nhau (trong ' + H.NEAR_KM + ' km):</p><ul>' + list.map((p) => '<li><b>' + esc(p.site.short) + '</b>: ' +
        (p.crafts.length ? p.crafts.map((x) => esc(x.site.short) + ' (' + x.km + ' km)').join(', ') : 'chưa có trong ' + H.NEAR_KM + ' km, gần nhất ' + esc(p.nearest.site.short) + ' (' + p.nearest.km + ' km)') + '</li>').join('') + '</ul>' +
        '<p>Nhắn tên một điểm, ví dụ «Làng nghề gần Tràng An», để xem chi tiết và tour có sẵn.</p>';
    }
    if (named.some((s) => s.region === 'nam-dinh') || regionsIn(t).indexOf('nam-dinh') >= 0) {
      html += '<p class="muted">Ở Nam Định, đội còn đến các làng nghề Hải Hậu (xe đay, chiếu cói, làm muối, đan lưới, kèn đồng, bánh nhãn, đúc nhôm, cau khô): xem ở mục Làng nghề. Tọa độ các làng này mới là ước chừng, chưa đo GPS, nên mình chưa tính khoảng cách tới điểm di sản. Đã có ' + SO_TOUR_HH() + ' tour dựng sẵn: ' + (Eco.HH_TOURS || []).map(tourBtn).join(', ') + '.</p>';
    }
    botSay(html + craftWhy(), () => setChips(ctx.tourId ? ['Thêm làng nghề gần', 'Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'Tour khác'] : ['4 người đi 2 ngày thích làng nghề', 'Giới thiệu về Phủ Dầy', 'Eco Score là gì?']));
  }

  function addOnReply() {
    const { rec, row, q } = focus(), r = H.addOns(row.tour.id, q.plan.id, rec.people, rec.from, 2);
    if (r.hh) {
      const other = (Eco.HH_TOURS || []).filter((t) => t.id !== row.tour.id);
      botSay('<p>Tour <b>' + esc(row.tour.name) + '</b> ở khu vực Hải Hậu và Trực Thắng, nơi tọa độ mới là ước chừng nên mình chưa tính phần ghép thêm làng nghề. Bạn xem ' + other.map(tourBtn).join(', ') + ' hoặc hỏi «Quà đặc sản Hải Hậu» để mua thêm đặc sản có giá thật.</p>',
        () => setChips(['Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'Quà đặc sản Hải Hậu', 'Tour khác']));
      return;
    }
    if (!r.list.length) {
      const more = Eco.TOURS.filter((t) => Eco.craftCount(t) > Eco.craftCount(row.tour) && t.id !== row.tour.id).sort((a, b) => Eco.craftCount(b) - Eco.craftCount(a)).slice(0, 2);
      botSay('<p>Tour <b>' + esc(row.tour.name) + '</b> không còn làng nghề nào trong ' + H.NEAR_KM + ' km để ghép thêm.' +
        (more.length ? ' Tour có nhiều làng nghề hơn: ' + more.map((t) => tourBtn(t) + ' (' + Eco.craftCount(t) + ' điểm làng nghề)').join(', ') + '.' : '') + '</p>' + craftWhy(),
      () => setChips(['Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'Tour khác']));
      return;
    }
    const items = r.list.map((x) => '<li><b>' + esc(x.site.short) + '</b> cách <b>' + esc(x.via.short) + '</b> ' + x.km + ' km (' + H.how(x.km) + ', tính đi bằng ' + esc(x.modeLabel.toLowerCase()) + '). Thêm khoảng <b>' + money(x.perPerson) + '/người</b>' +
      ' (vé ' + money(x.ticket) + ', đi và về ' + x.extraKm + ' km' + (x.bike ? ', thuê xe đạp' : '') + '), CO₂ thêm ' + kg(x.co2) + ' kg/người.' +
      (x.crowded ? ' Ngày đi sẽ dày hơn mọi tour hiện có (tối đa ' + r.maxPerDay + ' điểm mỗi ngày), cân nhắc thêm một ngày.' : '') +
      (x.tours.length ? ' Đã có tour sẵn gồm cả hai: ' + x.tours.map(tourBtn).join(', ') + '.' : '') + '</li>').join('');
    botSay('<p>Làng nghề ghép thêm được vào tour <b>' + esc(row.tour.name) + '</b> (phương án ' + q.plan.label + ', ' + rec.people + ' người):</p><ul>' + items + '</ul>' +
      '<p class="muted">Đây là ước tính của Heri, chưa nằm trong báo giá của tour. Muốn thêm thì ghi vào ô «Ghi chú» khi đặt tour để đối tác xác nhận giá.</p>' + craftWhy(),
    () => setChips(['Vì sao gợi ý tour này?', 'Chi phí từng khoản', 'So sánh rẻ và xanh', 'Tour khác']));
  }

  /* ---------- tour ở Hải Hậu và Eco host Trực Thắng ---------- */
  function hhTourLi(t) {
    const q = Eco.quote(t.id, 'tiet-kiem', t.group ? t.group.typical : 4, 'stop'), g = t.group;
    return '<li>' + tourBtn(t) + ': ' + dur(t) + (g ? ', nhóm ' + g.min + '–' + g.max + ' khách (đề xuất)' : '') + ', ' + (q.real ? '<b>' + money(q.perPerson) + '/người</b> (tiền ngủ là giá thật của cơ sở, các khoản khác là giá tham khảo)' : 'từ ' + money(q.perPerson) + '/người (giá tham khảo)') + '.</li>';
  }
  /* nơi ở, ăn uống, tour tham khảo ở Ninh Bình có báo giá qua Facebook (js/lien-ket-facebook.js) */
  function fbReply() {
    const F = window.FbLinks, D = window.FB_BAO_GIA;
    if (!F || !D) { botSay('<p>Mình chưa có danh sách liên kết Facebook.</p>'); return; }
    const tour = ctx.tourId && Eco.tourById[ctx.tourId];
    let gs = tour ? F.forTour(tour.id) : [];
    const own = gs.length > 0;
    if (!own) gs = F.forTour('ninh-binh-nui-nuoc-ren').concat(F.forTour('hanh-huong-xanh')).reduce((acc, g) => {
      const x = acc.find((a) => a.key === g.key);
      if (x) g.list.forEach((m) => { if (!x.list.some((y) => y.id === m.id)) x.list.push(m); }); else acc.push({ key: g.key, ten: g.ten, list: g.list.slice() });
      return acc;
    }, []);
    botSay('<p>' + (own ? 'Nơi ở, ăn uống và tour tham khảo hợp với tour <b>' + esc(tour.name) + '</b>' : 'Nơi ở, ăn uống và tour tham khảo ở <b>Ninh Bình</b>') + ', có báo giá trên Facebook của cơ sở:</p>' +
      gs.map((g) => '<p><b>' + esc(g.ten) + '</b></p><ul>' + g.list.map((m) => '<li><a href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(m.ten) + '</a>' + (m.dia ? ' (' + esc(m.dia) + ')' : '') + '</li>').join('') + '</ul>').join('') +
      '<p class="muted">' + esc(D.ghiChu) + '</p>',
    () => setChips(ctx.tourId ? ['Chi phí từng khoản', 'Vì sao gợi ý tour này?', 'Tour khác'] : ['4 người đi 2 ngày thích làng nghề', 'Giới thiệu về Tràng An', 'Eco Score là gì?']));
  }

  function programReply() {
    const tour = ctx.tourId && Eco.tourById[ctx.tourId];
    if (!tour) { botSay(NEED_TOUR('xếp lịch')); return; }
    if (!tour.program) { botSay('<p>Tour <b>' + esc(tour.name) + '</b> là tour di sản nhiều điểm, mình chưa xếp lịch theo giờ. Lịch theo giờ hiện có cho ' + SO_TOUR_HH() + ' tour ở Hải Hậu và Eco host Trực Thắng: ' + (Eco.HH_TOURS || []).map(tourBtn).join(', ') + '.</p>'); return; }
    botSay('<p>Chương trình gợi ý của <b>' + esc(tour.name) + '</b> (' + (tour.program.some((p) => p.loai === 'da-chay') ? '🟢 đã chạy thật ở buổi thử, ' : '') + '⚪ đội đề xuất):</p><ul>' +
      tour.program.map((p) => '<li><b>' + esc(p.t) + '</b> ' + (p.loai === 'da-chay' ? '🟢 ' : '⚪ ') + esc(p.x) + '</li>').join('') + '</ul>' +
      '<p class="muted">Giờ giấc và sức chứa là đề xuất của đội, chờ cơ sở xác nhận.' + (tour.video ? ' Tour có video giới thiệu ở mục Eco Score tour.' : '') + '</p>',
      () => setChips(['Chi phí từng khoản', 'Vì sao gợi ý tour này?', 'Quà đặc sản Hải Hậu', 'Tour khác']));
  }
  function listHH() {
    botSay('<p>Heritage Go có <b>' + SO_TOUR_HH() + ' tour trải nghiệm ở Hải Hậu và Eco host Trực Thắng</b>:</p><ul>' + (Eco.HH_TOURS || []).map(hhTourLi).join('') + '</ul>' +
      '<p>Tour 2 ngày 1 đêm có video giới thiệu; chỉ tiền ngủ ở Eco host Trực Thắng là giá thật theo phiếu ghi giá của cơ sở (06/12/2026), các khoản còn lại là giá tham khảo. Tour làng nghề dùng giá tham khảo vì chưa có phiếu giá của từng làng. Chạm vào tên tour để xem báo giá.</p>',
    () => setChips(['4 người đi 2 ngày 1 đêm ở Trực Thắng', '3 người đi 1 ngày làng nghề Hải Hậu', 'Quà đặc sản Hải Hậu']));
  }
  function hhSiteReply(s) {
    const tours = (Eco.ALL_TOURS || []).filter((t) => t.stops.indexOf(s.id) >= 0);
    botSay('<p><b>' + esc(s.name) + '</b></p><p>' + esc(s.blurb) + '</p>' +
      (tours.length ? '<p>Có trong tour:</p><ul>' + tours.map(hhTourLi).join('') + '</ul>' : '') +
      '<p class="muted">' + (s.gps === false ? 'Vị trí trên bản đồ của điểm này là ước chừng, đội chưa đo GPS. ' : '') + (s.cost ? 'Giá trải nghiệm tại điểm: ' + (s.id === 'hh-truc-thang' ? 'giá thật theo phiếu của cơ sở' : 'giá tham khảo') + '.' : '') + '</p>',
    () => setChips(tours.length ? ['Báo giá tour ' + tours[0].name, 'Quà đặc sản Hải Hậu', 'Eco Score là gì?'] : ['Quà đặc sản Hải Hậu', 'Eco Score là gì?']));
  }
  function giftReply(budget) {
    let list = H.souvenirs(budget, 8), note = '';
    if (!list.length && budget) { list = H.souvenirs(null, 4); note = '<p>Chưa có món nào trong ' + money(budget) + '; đây là các món rẻ nhất:</p>'; }
    if (!list.length) { botSay('<p>Chợ xanh chưa có hàng đặc sản của cơ sở đã xác nhận để gợi ý. Bạn vào mục <a href="#trang-cho-xanh">Chợ xanh</a> xem sau nhé.</p>'); return; }
    const price = (p) => (p.tu ? 'từ ' + vnd(p.gia) + (p.gia_toi ? ' đến ' + vnd(p.gia_toi) : '') : vnd(p.gia)) + '/' + p.dv;
    botSay('<p>Đặc sản có <b>giá thật</b> của các cơ sở đã ký xác nhận hợp tác (06/12/2026)' + (budget ? ', mỗi món không quá ' + money(budget) : '') + ':</p>' + note +
      '<ul>' + list.map((x) => '<li><b>' + esc(x.p.ten) + '</b> — ' + esc(x.ban.ten.replace(/\s*\(.*$/, '')) + ', ' + esc(x.ban.dia) + ': ' + price(x.p) + '</li>').join('') + '</ul>' +
      '<p class="muted">Giá theo phiếu ghi giá của cơ sở (06–08/12/2026). Món báo theo khoảng giá thì giá chốt khi cơ sở xác nhận đơn; chả, nem, giò, bánh chưng là hàng tươi nên chỉ giao gần hoặc tự đến lấy. Hàng của cơ sở chưa xác nhận hoặc giá chưa chắc thì mình chưa đưa vào. Đặt hàng ở mục <a href="#trang-cho-xanh">Chợ xanh</a>.</p>',
    () => setChips(['Tour Hải Hậu có gì?', '4 người đi 2 ngày 1 đêm ở Trực Thắng', 'Eco Score là gì?']));
  }

  /* ---------- hỏi đáp chung ---------- */
  function siteReply(s) {
    if (s.id.indexOf('hh-') === 0) { hhSiteReply(s); return; }
    const html = '<p><b>' + esc(s.name) + '</b> (' + esc(window.REGIONS[s.region]) + ')</p><p>' + esc(s.blurb) + '</p>' +
      '<ul>' + s.experience.slice(0, 3).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<p><b>Đi xanh:</b> ' + esc(s.green) + '</p><p><a href="#/' + s.id + '">Xem cảnh 360° →</a></p>';
    botSay(html, () => setChips(['Lập tour có ' + s.short, (H.isCraft(s) ? 'Điểm di sản gần ' : 'Làng nghề gần ') + s.short, 'Eco Score là gì?']));
  }

  const HELP = '<p>Mình có thể giúp 7 việc:</p><ul>' +
    '<li><b>Chọn tour theo ngân sách và thời gian:</b> ví dụ “6 triệu cho 4 người đi 2 ngày”.</li>' +
    '<li><b>Ghép di sản với làng nghề gần nhau:</b> ví dụ “Làng nghề gần Tràng An”.</li>' +
    '<li><b>So sánh phương án tiết kiệm và xanh:</b> giá, CO₂, Eco Score.</li>' +
    '<li><b>Tính chi phí từng khoản:</b> vé, ăn, ở, đi lại.</li>' +
    '<li><b>Giải thích vì sao đề xuất</b> hành trình đó.</li>' +
    '<li><b>Tour ở Hải Hậu và Eco host Trực Thắng</b> (có video, tiền ngủ giá thật): “4 người đi 2 ngày 1 đêm ở Trực Thắng”, “3 người đi 1 ngày làng nghề Hải Hậu”, “Quà đặc sản Hải Hậu”.</li>' +
    '<li><b>Nơi ở và ăn uống ở Ninh Bình</b> có báo giá qua Facebook: “Link Facebook homestay Ninh Bình”.</li></ul>' +
    '<p>Mình cũng giới thiệu điểm di sản (“Giới thiệu về Tràng An”) và giải thích Eco Score, CO₂.</p>';

  function explain(t) {
    if (/diem xanh|eco ?score/.test(t)) { const S = window.ECO_SCORE; return S ? '<p>Eco Score (0–100) gồm 5 tiêu chí: ' + S.tieuChi.map((c) => '<b>' + c.ten.toLowerCase() + ' ' + c.trongSo + '%</b>').join(', ') + '. Mỗi tiêu chí ghi rõ mức tin cậy: có nguồn số liệu, theo thiết kế hoặc ước tính.</p><p>Đi đúng tour gợi ý (phương án Xanh nhất) thì tour <b>đạt Eco Score</b> theo thiết kế.</p><p>Đây là điểm ước tính của đội thi, chưa phải chứng nhận. Bạn vào mục <a href="#trang-eco-score-tour">Eco Score tour</a> để xem điểm của cả ' + (Eco.ALL_TOURS || Eco.TOURS).length + ' tour.</p>' : null; }
    if (/co2|phat thai/.test(t)) return '<p>CO₂ trong ứng dụng là số ước tính, chưa đo thực tế, tính theo bộ hệ số DESNZ (Anh) năm 2026 cộng giả định số khách trên xe của đội thi. Mỗi phương án được so với hai mốc cùng quãng đường là ô tô riêng và xe khách, và nói rõ phương án của bạn thấp hơn hay cao hơn mốc đó. Xem số cụ thể ở mục <a href="#trang-eco-score-tour">Eco Score tour</a>.</p>';
    return null;
  }
  const PRICE_INFO = () => '<p>Giá mỗi người gồm: vé và trải nghiệm tại điểm, ăn đặc sản, lưu trú (nếu đi nhiều ngày), di chuyển; không phụ thu thêm (phí nền tảng ' + Math.round((A.COMMISSION + A.FEE) * 100) + '% do đối tác trả). Nhóm từ ' + A.GROUP_MIN + ' người được giảm ' + Math.round(A.GROUP_DISC * 100) + '%. Giá trên ứng dụng là giá tham khảo, riêng tiền ngủ ở Eco host Trực Thắng (tour 2 ngày 1 đêm) là giá thật theo phiếu ghi giá của cơ sở (06/12/2026), không giảm giá nhóm.</p><p>Cho mình biết số người, số ngày hoặc tên tour, mình sẽ tách từng khoản cho bạn.</p>';
  const NEED_TOUR = (what) => '<p>Mình chưa gợi ý hành trình nào để ' + what + '. Bạn cho mình <b>số người, số ngày, ngân sách và sở thích</b> (ví dụ “4 người đi 2 ngày thích làng nghề, 6 triệu”), rồi hỏi lại nhé.</p>';

  const clone = (o) => JSON.parse(JSON.stringify(o));
  function resetSlots() { Object.assign(slots, NEW_SLOTS()); }

  function handle(raw) {
    const text = raw.trim();
    if (!text) return;
    add('you', esc(text));

    const snap = clone(slots);
    let { t, found } = parse(text);
    const undo = () => Object.assign(slots, snap); // câu hỏi đáp không làm đổi yêu cầu đang lập

    if (/^(xin chao|chao|hello|hi)\b/.test(t) && !found.people && !found.days) { undo(); botSay('<p>Xin chào! Mình là Heri. Bạn đi mấy người, mấy ngày, ngân sách bao nhiêu và thích gì (tâm linh, làng nghề, biển)? Mình sẽ ghép tour, tính chi phí và giải thích vì sao đề xuất.</p>'); return; }
    if (/cam on|thanks/.test(t)) { undo(); botSay('<p>Không có gì! Cần chỉnh tour cứ nhắn mình nhé.</p>'); return; }
    if (/(lam duoc gi|giup gi|biet lam gi|huong dan su dung|co the lam)/.test(t) && !found.people) { undo(); botSay(HELP); return; }

    const ex = explain(t);
    if (ex && !found.people) { undo(); botSay(ex); return; }

    if ((RE.fb.test(t) || (/homestay|o lai|nha nghi/.test(t) && /ninh binh|tam coc|trang an|bai dinh|cuc phuong/.test(t))) && !found.people && !found.days && !found.budget && !found.tour) { undo(); fbReply(); return; }
    if (RE.program.test(t) && !found.people && !found.days && !found.budget && !found.tour) { undo(); programReply(); return; }
    if (RE.gift.test(t) && !found.people && !found.days && !found.tour && !RE.cost.test(t)) { const bud = found.budget ? slots.budget : null; undo(); giftReply(bud); return; }
    const isHHtopic = slots.want.some((w) => ['vung-hai-hau', 'hai-hau', 'truc-thang', 'nem-nam', 'hat-cheo', 'ken-dong', 'nha-tho'].indexOf(w) >= 0);
    if (found.want && isHHtopic && RE.listHH.test(t) && !found.people && !found.days && !found.budget && !found.tour) { undo(); listHH(); return; }

    const pk = pairKind(t, found);
    if (pk) { undo(); if (pk === 'addon') addOnReply(); else pairReply(t); return; }

    const intent = RE.why.test(t) ? 'why' : RE.cost.test(t) ? 'cost' : RE.compare.test(t) ? 'compare' : null;
    const newNeed = found.people || found.days || found.budget || found.theme || found.from || found.tour || found.want;
    if (intent && !newNeed) {
      undo();
      if (!ctx.tourId) { botSay(intent === 'cost' ? PRICE_INFO() : NEED_TOUR(intent === 'why' ? 'giải thích' : 'so sánh')); return; }
      if (intent === 'why') whyReply(); else if (intent === 'compare') compareReply(); else costReply(planFromText(t));
      return;
    }

    const site = findSite(t);
    const planHH = site && site.id.indexOf('hh-') === 0 && (found.people || found.days || found.budget);   // «15 khách ở Trực Thắng» là hỏi tour, không phải hỏi giới thiệu điểm
    if (site && !planHH && !/tour|lap|ghep|bao gia/.test(t) && !intent) { undo(); siteReply(site); return; }

    // một câu nêu đủ nhu cầu mới (số người kèm số ngày/sở thích/ngân sách) thì bắt đầu lại, không dính yêu cầu cũ
    if (found.people && (found.days || found.theme || found.budget || found.want)) { resetSlots(); ({ t, found } = parse(text)); skip = 0; }
    if (!found.tour && (found.theme || found.days || found.want)) slots.tourId = null;     // đổi sở thích/số ngày thì bỏ tour đã chỉ định

    if (/tour khac|doi tour/.test(t)) { skip++; slots.tourId = null; if (slots.people) planReply(); else botSay('<p>Nhóm mình đi mấy người ạ?</p>'); return; }
    if (/them lang nghe/.test(t)) { if (!slots.themes.includes('lang-nghe')) slots.themes.push('lang-nghe'); skip = 0; }

    const planning = found.people || found.days || found.budget || found.theme || found.from || found.pref || found.tour || found.want || /tour|lap|ghep|bao gia|them lang nghe|re hon|xanh hon/.test(t) || ctx.tourId;
    if (!planning) { undo(); botSay(HELP); return; }

    let autoNote = '';
    const named = slots.tourId && Eco.tourById[slots.tourId];
    if (!slots.people && named && named.group) { slots.people = named.group.typical; autoNote = 'Bạn chưa nói số người, mình lấy <b>' + slots.people + ' khách</b> (nhóm đã chạy thử) để tính; nhắn số khác nếu khác nhé. '; }
    if (!slots.people) {
      botSay('<p>Mình ghi nhận rồi. Nhóm mình đi <b>mấy người</b> ạ? (ví dụ: “4 người”)</p>');
      return;
    }
    if (found.people || found.days || found.theme || found.from || found.tour || found.want) skip = 0;
    const note = autoNote + (found.pref && ctx.tourId ? (slots.pref === 'xanh-nhat' ? 'Mình ưu tiên phương án xanh hơn. ' : 'Mình ưu tiên phương án rẻ hơn. ') : '');
    const then = intent === 'why' ? whyReply : intent === 'cost' ? () => costReply(planFromText(t)) : intent === 'compare' ? compareReply : null;
    planReply(note, then);
  }

  /* ---------- sự kiện ---------- */
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; handle(v); });
  chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) handle(b.textContent); });
  document.addEventListener('click', (e) => {
    const ask = e.target.closest('[data-ask]');
    if (ask) { handle(ask.dataset.ask); return; }
    const opt = e.target.closest('.opt');
    if (opt && window.EcoUI) {
      if (log.contains(opt)) ctx = { tourId: opt.dataset.tour, planId: opt.dataset.plan };       // phương án bạn vừa chạm là phương án «vì sao» và «chi phí» nói tới
      window.EcoUI.showQuote(opt.dataset.tour, opt.dataset.plan, slots.people, slots.from);
    }
  });

  botSay('<p>Xin chào! Mình là <b>Heri</b>, trợ lí ảo của Heritage Go. Cho mình biết <b>số người, số ngày, ngân sách và sở thích</b> — mình chọn tour xanh, tính chi phí từng khoản và giải thích vì sao đề xuất. Mình cũng ghép điểm di sản với làng nghề gần nhau, so sánh phương án tiết kiệm với xanh, và tư vấn hai tour ở Hải Hậu và Eco host Trực Thắng (có video giới thiệu).</p>',
    () => setChips(['6 triệu cho 4 người đi 2 ngày thích làng nghề', '4 người đi 2 ngày 1 đêm ở Trực Thắng', '3 người đi 1 ngày làng nghề Hải Hậu', 'Quà đặc sản Hải Hậu', 'Làng nghề gần Tràng An', 'Eco Score là gì?']), 200);
})();
