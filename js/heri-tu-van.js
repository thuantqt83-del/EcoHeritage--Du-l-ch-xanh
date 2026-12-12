/* Trợ lí Heri — bộ tư vấn (chỉ tính toán, không đụng giao diện). Nâng cấp 12/12/2026.
 *
 * Năm khả năng, mỗi khả năng là một hàm:
 *   1. recommend()   chọn tour theo số người, số ngày, ngân sách, sở thích; nói rõ khi không tour nào vừa ngân sách
 *   2. nearbyCrafts(), pairs(), addOns()   ghép điểm di sản với làng nghề gần nhau
 *   3. compare()     phương án tiết kiệm và phương án xanh (so giá, CO₂, Eco Score)
 *   4. breakdown()   chi phí từng khoản
 *   5. explain()     vì sao đề xuất hành trình này (khớp yêu cầu, ngân sách, thứ tự điểm, phương tiện, vì sao không chọn tour khác)
 *
 * Mọi con số lấy từ bộ máy báo giá (tours.js, eco-score.js) và tọa độ ở data.js, không gõ tay số nào ở đây.
 * Giá là số minh họa, TRỪ các dòng có src:'that' (giá thật theo phiếu ghi giá 06/12/2026 của Eco host Trực Thắng, xem hai-hau.js);
 * CO₂ và Eco Score là số ước tính của đội thi (tai-lieu/Cach-tinh-Eco-Score.docx).
 *
 * 12/12/2026 (bản 2): thêm ba tour ở Hải Hậu và Eco host Trực Thắng (Eco.ALL_TOURS). Tour có sức chứa riêng (group) được chấm theo số khách;
 * hỏi nem nắm, hát chèo, homestay, Hải Hậu thì chọn đúng tour; thêm souvenirs() gợi ý quà đặc sản có giá thật từ Chợ xanh.
 * Tọa độ các điểm ở Hải Hậu là ƯỚC CHỪNG (gps:false), nên không dùng các điểm này để gợi ý ghép di sản–làng nghề.
 * Chữ hiển thị nằm ở assistant.js; tệp này trả về dữ liệu để dễ thử bằng Node. */
(function (global) {
  'use strict';

  const Eco = global.Eco, SITES = global.HERITAGE;   // SITES: 14 điểm có tọa độ đo được, dùng để ghép di sản–làng nghề
  if (!Eco || !SITES || !Eco.quote || !Eco.legKm) return;
  const TOURS = Eco.ALL_TOURS || Eco.TOURS;            // 7 tour di sản + 3 tour Hải Hậu

  const A = Eco.ASSUMPTIONS;
  const PLAN_IDS = ['tiet-kiem', 'can-bang', 'xanh-nhat'];
  const NEAR_KM = A.LONG_KM;                                    // «gần nhau» = chặng dưới ngưỡng đi tàu/xe khách của bộ máy báo giá
  const byId = Eco.siteById || Object.fromEntries(SITES.map((s) => [s.id, s]));
  const isHH = (t) => !!(t && (t.real || t.nguonGia));   // tour ở Hải Hậu/Trực Thắng (js/hai-hau.js)
  const isCraft = (s) => s.themes.includes('lang-nghe');
  const isPureCraft = (s) => s.themes.length === 1 && isCraft(s);
  const round1000 = (v) => Math.ceil(v / 1000) * 1000;
  const co2Of = (r) => r.eco.co2.perPerson;
  const MAX_PER_DAY = Math.max.apply(null, Eco.TOURS.map((t) => Math.ceil(t.stops.length / t.days)));   // các tour hiện có đi tối đa bấy nhiêu điểm mỗi ngày

  /* cùng quy tắc chọn phương tiện với bộ máy báo giá */
  function modeFor(plan, dk, noTrain) {
    if (dk >= A.LONG_KM) return noTrain ? plan.longNoTrain : plan.long;
    return dk < A.SHORT_KM ? plan.short : plan.mid;
  }
  const bucket = (dk) => (dk < A.SHORT_KM ? 'short' : dk < A.LONG_KM ? 'mid' : 'long');
  const how = (dk) => (dk < A.SHORT_KM ? 'đi bộ hoặc đạp xe được' : dk < A.LONG_KM ? 'đi xe điện hoặc xe ghép' : 'nên đi xe ghép hoặc xe khách, dành thêm thời gian');

  /* «1 ngày 1 đêm» của tour ở cơ sở cũng là «2 ngày» khi khách nói theo lịch (đi hôm nay, về hôm sau) */
  const daysMatch = (tour, d) => tour.days === d || (tour.days === 1 && Eco.nightsOf(tour) >= 1 && d === 2);

  /* sức chứa đề xuất của tour ở cơ sở (đội đề xuất, chưa có xác nhận của cơ sở) */
  function groupFit(tour, people) {
    const g = tour.group;
    if (!g) return { ok: true, gap: 0, group: null };
    const gap = people < g.min ? g.min - people : people > g.max ? people - g.max : 0;
    return { ok: gap === 0, gap, group: g, over: people > g.max, under: people < g.min };
  }

  /* ---------- 1. chọn tour theo ngân sách và thời gian ---------- */
  function matchScore(tour, s) {
    let sc = 0;
    s.themes.forEach((th) => { if (tour.themes.includes(th)) sc += 3 + (tour.themes.length === 1 ? 0.5 : 0); });
    s.regions.forEach((r) => { if (tour.region === r) sc += 4; });
    if (s.multi && tour.region === 'lien-vung') sc += 5;
    if (s.days) sc -= tour.days === s.days ? 0 : daysMatch(tour, s.days) ? 1 : 2.5 * Math.abs(tour.days - s.days);   // «1 ngày 1 đêm» khớp «2 ngày» nhưng kém một chút
    if (!s.themes.length && !s.regions.length && !s.multi) sc += tour.id === 'ba-vung-xanh' && s.days >= 3 ? 3 : 0;
    (s.want || []).forEach((w) => { if ((tour.tags || []).indexOf(w) >= 0) sc += 5; });   // nem nắm, hát chèo, homestay, Hải Hậu...
    if (isHH(tour) && !(s.want || []).length) sc -= 2;                                      // không nhắc gì đến Hải Hậu, nem nắm, hát chèo thì ưu tiên tour di sản như trước
    if (s.people && tour.group) { const g = groupFit(tour, s.people); if (!g.ok) sc -= 4 + Math.min(4, g.gap / 2); else if ((s.want || []).length) sc += 1; }   // số khách lệch sức chứa đề xuất thì trừ điểm
    return sc;
  }

  function recommend(s) {
    const people = s.people || 1, from = s.from || 'stop';
    const perBudget = s.budget ? (s.perPerson ? s.budget : s.budget / people) : null;
    const rows = TOURS.map((tour) => {
      const res = PLAN_IDS.map((p) => Eco.quote(tour.id, p, people, from));
      const fits = res.map((r) => perBudget == null || r.perPerson <= perBudget);
      const anyFit = fits.some(Boolean), match = matchScore(tour, s);
      let rank = match + Math.max.apply(null, res.map((r) => r.score)) / 1000;      // điểm Eco Score chỉ để phân hơn kém khi bằng nhau
      if (perBudget != null) rank += anyFit ? 4 : -Math.min(8, 10 * (res[0].perPerson / perBudget - 1));
      return { tour, res, fits, anyFit, match, rank };
    });
    const ranked = rows.slice().sort((a, b) => b.rank - a.rank);
    const byMatch = rows.slice().sort((a, b) => b.match - a.match)[0];            // hợp yêu cầu nhất khi CHƯA xét tiền
    return { people, from, perBudget, rows, ranked, byMatch, slots: s };
  }

  function pickRow(rec, skip, tourId) {
    if (tourId) return rec.rows.find((r) => r.tour.id === tourId) || rec.ranked[0];
    return rec.ranked[(skip || 0) % rec.ranked.length];
  }

  /* phương án nổi bật: điểm Eco Score cao nhất trong số phương án vừa ngân sách; người dùng nói «rẻ hơn»/«xanh hơn» thì theo ý họ */
  function pickPlan(row, pref) {
    let best = -1;
    row.res.forEach((r, i) => { if (row.fits[i] && (best < 0 || r.score > row.res[best].score)) best = i; });
    if (pref === 'tiet-kiem') best = 0;
    else if (pref === 'xanh-nhat' && row.fits[2]) best = 2;
    return best;
  }

  /* khi không tour nào vừa ngân sách: nêu mức rẻ nhất và còn thiếu bao nhiêu */
  function budgetGap(rec) {
    if (rec.perBudget == null || rec.rows.some((r) => r.anyFit)) return null;
    const maxDays = rec.slots.days || 99;
    let pool = rec.rows.filter((r) => r.tour.days <= maxDays);
    if (!pool.length) pool = rec.rows;
    const cheapest = pool.slice().sort((a, b) => a.res[0].perPerson - b.res[0].perPerson)[0], q = cheapest.res[0];
    const group = rec.people < A.GROUP_MIN ? Eco.quote(cheapest.tour.id, 'tiet-kiem', A.GROUP_MIN, rec.from) : null;
    return { row: cheapest, q, short: q.perPerson - rec.perBudget, shortTotal: (q.perPerson - rec.perBudget) * rec.people,
      group: group && group.perPerson <= rec.perBudget ? group : null };
  }

  /* khách muốn đúng N ngày nhưng mọi tour N ngày đều vượt ngân sách, trong khi Heri chọn tour khác ngày: nói rõ lý do đổi ngày */
  function daysGap(rec, row) {
    const s = rec.slots;
    if (!s.days || rec.perBudget == null || daysMatch(row.tour, s.days)) return null;
    const same = rec.rows.filter((r) => daysMatch(r.tour, s.days));
    if (!same.length || same.some((r) => r.anyFit)) return null;
    const cheapest = same.slice().sort((a, b) => a.res[0].perPerson - b.res[0].perPerson)[0];
    return { row: cheapest, q: cheapest.res[0], short: cheapest.res[0].perPerson - rec.perBudget };
  }

  /* ---------- 3. phương án tiết kiệm và phương án xanh ---------- */
  /* «Xanh» = ít CO₂ nhất. Hai phương án chênh dưới 0,1 kg (hoặc 3%) coi như bằng nhau về CO₂, khi đó lấy phương án Eco Score cao hơn, rồi rẻ hơn.
   * Nhờ vậy khi «Cân bằng» xanh ngang «Xanh nhất» thì Heri nói thẳng, không bắt khách trả thêm cho cùng một mức xanh. */
  function greenIdx(res, only) {
    const ids = only && only.length ? only : res.map((_, i) => i);
    const m = Math.min.apply(null, ids.map((i) => co2Of(res[i]))), tol = Math.max(0.1, 0.03 * m);
    return ids.filter((i) => co2Of(res[i]) <= m + tol).sort((a, b) => res[b].score - res[a].score || res[a].perPerson - res[b].perPerson)[0];
  }

  function compare(rec, row) {
    const res = row.res, c = res[0], gi = greenIdx(res), g = res[gi];
    const fitIdx = res.map((_, i) => i).filter((i) => row.fits[i]);
    const gbi = fitIdx.length ? greenIdx(res, fitIdx) : -1;
    const dCo2 = co2Of(c) - co2Of(g);
    const same = res.every((r) => r.perPerson === c.perPerson && r.score === c.score);   // tour có giá niêm yết của cơ sở, đi một điểm: ba phương án giống nhau
    const tip = rec.people < A.GROUP_MIN ? Eco.quote(row.tour.id, g.plan.id, A.GROUP_MIN, rec.from) : null;
    return { cheap: c, green: g, greenIdx: gi, full: res[2], fullIsGreen: gi === 2, same,
      inBudget: gbi >= 0 ? res[gbi] : null, inBudgetIdx: gbi,
      dPrice: g.perPerson - c.perPerson, dScore: g.score - c.score, dCo2, dCo2Pct: co2Of(c) > 0 ? Math.round(100 * dCo2 / co2Of(c)) : 0,
      groupTip: tip && tip.perPerson < g.perPerson ? { people: A.GROUP_MIN, perPerson: tip.perPerson, save: g.perPerson - tip.perPerson } : null };
  }

  /* ---------- 4. chi phí từng khoản ---------- */
  function breakdown(q) {
    const legs = [];
    q.days.forEach((d) => d.items.forEach((it) => { if (it.type === 'leg') legs.push({ km: it.km, mode: it.mode }); }));
    (q.access || []).forEach((l) => legs.push({ km: l.km, mode: l.mode }));
    const by = {};
    legs.forEach((l) => {
      const b = by[l.mode] || (by[l.mode] = { mode: l.mode, label: Eco.MODE_LABEL[l.mode], km: 0, cost: 0, legs: 0 });
      b.km += l.km; b.legs++; b.cost += l.km * A.PRICE_KM[l.mode] + (l.mode === 'train' ? A.TRAIN_FIXED : 0);
    });
    return { q, lines: q.lines, real: !!q.real, thatSum: q.thatSum || 0, nguonGia: q.nguonGia || '', transport: Object.keys(by).map((k) => by[k]), subtotal: q.subtotal, discount: q.discount,
      perPerson: q.perPerson, total: q.total, people: q.people, localMoney: q.localMoney };
  }

  /* đi từ Hà Nội thì thêm bao nhiêu mỗi người */
  function hanoiExtra(q) {
    if (q.from === 'hn') return null;
    const h = Eco.quote(q.tour.id, q.plan.id, q.people, 'hn');
    return { perPerson: h.perPerson - q.perPerson, km: h.km - q.km, q: h };
  }

  /* ---------- 2. ghép điểm di sản với làng nghề gần nhau ---------- */
  const toursWith = (a, b) => TOURS.filter((t) => t.stops.indexOf(a) >= 0 && t.stops.indexOf(b) >= 0);

  function nearbyCrafts(siteId, max) {
    const s = byId[siteId];
    return SITES.filter((c) => isCraft(c) && c.id !== siteId).map((c) => ({ site: c, km: Eco.legKm(s, c) }))
      .sort((a, b) => a.km - b.km).slice(0, max || 3)
      .map((x) => ({ site: x.site, km: x.km, near: x.km <= NEAR_KM, how: how(x.km), tours: toursWith(siteId, x.site.id) }));
  }

  /* chiều ngược lại: từ một làng nghề, điểm di sản nào ở gần */
  function nearbyHeritage(siteId, max) {
    const s = byId[siteId];
    return SITES.filter((c) => !isPureCraft(c) && c.id !== siteId).map((c) => ({ site: c, km: Eco.legKm(s, c) }))
      .sort((a, b) => a.km - b.km).slice(0, max || 3)
      .map((x) => ({ site: x.site, km: x.km, near: x.km <= NEAR_KM, how: how(x.km), tours: toursWith(siteId, x.site.id) }));
  }

  /* mỗi điểm di sản (không phải làng nghề) kèm các làng nghề gần nhất */
  function pairs(region) {
    return SITES.filter((s) => !isCraft(s) && (!region || s.region === region)).map((s) => {
      const list = nearbyCrafts(s.id, 3);
      return { site: s, crafts: list.filter((c) => c.near), nearest: list[0] };
    });
  }

  /* làng nghề nào đáng ghép thêm vào một tour: nằm trong NEAR_KM của một điểm trong tour; ước tính phần tăng thêm (đi và về) */
  function addOns(tourId, planId, people, from, max) {
    const q = Eco.quote(tourId, planId, people, from), tour = q.tour, plan = q.plan;
    if (isHH(tour)) return { q, list: [], maxPerDay: MAX_PER_DAY, hh: true };   // tọa độ Hải Hậu chưa đo: không tính ghép thêm
    const hasBike = q.lines.some((l) => l.key === 'bike');
    const out = [];
    SITES.filter((c) => isCraft(c) && tour.stops.indexOf(c.id) < 0).forEach((c) => {
      let near = null;
      tour.stops.forEach((id) => { const d = Eco.legKm(byId[id], c); if (!near || d < near.km) near = { via: byId[id], km: d }; });
      if (!near || near.km > NEAR_KM) return;
      const extraKm = 2 * near.km, mode = modeFor(plan, near.km, tour.noTrain);
      const transport = extraKm * A.PRICE_KM[mode], bike = mode === 'bike' && !hasBike ? A.BIKE_DAY : 0, ticket = Eco.SITE_COST[c.id] || 0;
      const sub = ticket + transport + bike, perPerson = round1000(sub * (people >= A.GROUP_MIN ? 1 - A.GROUP_DISC : 1));
      out.push({ site: c, via: near.via, km: near.km, extraKm, mode, modeLabel: Eco.MODE_LABEL[mode], ticket, transport, bike, perPerson,
        co2: extraKm * A.FACTOR[mode], crowded: tour.stops.length + 1 > tour.days * MAX_PER_DAY, tours: TOURS.filter((t) => t.id !== tour.id && t.stops.indexOf(c.id) >= 0 && t.stops.indexOf(near.via.id) >= 0) });
    });
    return { q, list: out.sort((a, b) => a.km - b.km).slice(0, max || 2), maxPerDay: MAX_PER_DAY };
  }

  const WANT_LABEL = { 'nem-nam': 'làm nem nắm', 'hat-cheo': 'nghe hát chèo, hát văn', homestay: 'ở homestay', 'truc-thang': 'Eco host Trực Thắng',
    'hai-hau': 'làng nghề Hải Hậu', 'vung-hai-hau': 'vùng Hải Hậu', 'ban-nhan': 'bánh nhãn', 'chieu-coi': 'chiếu cói', muoi: 'ruộng muối' };

  /* ---------- quà đặc sản có giá thật (Chợ xanh): chỉ lấy hàng của cơ sở đã xác nhận hợp tác ---------- */
  function souvenirs(budget, max) {
    const D = global.CHO_XANH;
    if (!D || !D.sp || !D.ban) return [];
    const ok = {};
    D.ban.forEach((b) => { if (b.trangThai === 'da-xac-nhan' && b.vung === 'nam-dinh') ok[b.id] = b; });
    return D.sp.filter((p) => ok[p.ban] && p.nhom === 'dac-san' && typeof p.gia === 'number' && (!budget || p.gia <= budget))
      .sort((a, b) => a.gia - b.gia).slice(0, max || 6).map((p) => ({ p, ban: ok[p.ban] }));
  }

  /* ---------- 5. vì sao đề xuất hành trình này ---------- */
  const perms = (a) => (a.length < 2 ? [a] : a.reduce((acc, x, i) => acc.concat(perms(a.filter((_, j) => j !== i)).map((p) => [x].concat(p))), []));

  function orderCheck(tour) {
    const len = (o) => o.slice(1).reduce((s, id, i) => s + Eco.legKm(byId[o[i]], byId[id]), 0);
    let best = null;
    perms(tour.stops).forEach((p) => { const l = len(p); if (!best || l < best.km) best = { km: l, order: p }; });
    const now = len(tour.stops);
    return { now, shortest: best.km, bestOrder: best.order.map((id) => byId[id].short), saves: now - best.km, near: now - best.km < 3 };
  }

  function whyNot(x, chosen, rec) {
    const s = rec.slots, t = x.tour;
    if (rec.perBudget != null && !x.anyFit) return { type: 'budget', cheapest: x.res[0].perPerson, perBudget: rec.perBudget };
    if (s.days && !daysMatch(t, s.days)) return { type: 'days', days: t.days, asked: s.days };
    if (s.people && t.group && !groupFit(t, s.people).ok) return { type: 'group', people: s.people, min: t.group.min, max: t.group.max };
    const wantMiss = (s.want || []).filter((w) => (t.tags || []).indexOf(w) < 0);
    if (wantMiss.length) return { type: 'want', labels: wantMiss.map((w) => WANT_LABEL[w] || w) };
    const miss = s.themes.filter((th) => !t.themes.includes(th));
    if (miss.length) return { type: 'theme', labels: miss.map((th) => global.THEMES[th].label.toLowerCase()) };
    if (s.regions.length && s.regions.indexOf(t.region) < 0 && !(t.region === 'lien-vung')) return { type: 'region', region: global.REGIONS[t.region] };
    return { type: 'rank', score: Math.max.apply(null, x.res.map((r) => r.score)), chosenScore: Math.max.apply(null, chosen.res.map((r) => r.score)),
      price: x.res[0].perPerson, chosenPrice: chosen.res[0].perPerson, days: t.days, chosenDays: chosen.tour.days };
  }

  function explain(rec, row, planIdx, skip) {
    const s = rec.slots, tour = row.tour, r = row.res[planIdx];
    const fit = [];
    if (s.days) fit.push({ k: 'days', ok: daysMatch(tour, s.days), asked: s.days, got: tour.days, dur: Eco.durOf(tour) });
    s.themes.forEach((th) => fit.push({ k: 'theme', ok: tour.themes.indexOf(th) >= 0, label: global.THEMES[th].label.toLowerCase(),
      stops: tour.stops.filter((id) => byId[id].themes.indexOf(th) >= 0).map((id) => byId[id].short) }));
    s.regions.forEach((rg) => fit.push({ k: 'region', ok: tour.stops.some((id) => byId[id].region === rg), label: global.REGIONS[rg] }));
    if (s.multi) fit.push({ k: 'multi', ok: tour.region === 'lien-vung' });
    (s.want || []).forEach((w) => fit.push({ k: 'want', ok: (tour.tags || []).indexOf(w) >= 0, label: (WANT_LABEL[w] || w) }));
    if (s.people && tour.group) { const g = groupFit(tour, s.people); fit.push({ k: 'group', ok: g.ok, people: s.people, min: tour.group.min, max: tour.group.max, over: g.over }); }

    const legs = [];
    let prev = null;
    r.days.forEach((d) => d.items.forEach((it) => {
      if (it.type === 'stop') { if (prev && legs.length && !legs[legs.length - 1].to) legs[legs.length - 1].to = it.name; prev = it.name; }
      else legs.push({ from: prev, to: null, km: it.km, mode: it.mode, label: it.label, rule: bucket(it.km) });
    }));
    const access = (r.access || []).slice(0, 1).map((a) => ({ km: a.km, mode: a.mode, label: Eco.MODE_LABEL[a.mode], rule: bucket(a.km) }))[0] || null;

    return { tour, row, plan: r, planIdx, fit, real: !!r.real, perBudget: rec.perBudget,
      budget: rec.perBudget == null ? null : { price: r.perPerson, fits: row.fits[planIdx], gap: rec.perBudget - r.perPerson },
      legs, access, order: orderCheck(tour), position: rec.ranked.indexOf(row) + 1, skip: skip || 0,
      blind: !s.themes.length && !s.regions.length && !s.days && !s.multi && !(s.want || []).length && rec.perBudget == null,
      daysGap: daysGap(rec, row),
      green: greenIdx(row.res), others: rec.ranked.filter((x) => x !== row).slice(0, 2).map((x) => ({ tour: x.tour, why: whyNot(x, row, rec), plan: x.res[pickPlan(x, null) < 0 ? 0 : pickPlan(x, null)] })) };
  }

  global.HeriAdvisor = { PLAN_IDS, NEAR_KM, MAX_PER_DAY, WANT_LABEL, isCraft, isPureCraft, isHH, groupFit, daysMatch, souvenirs, modeFor, bucket, how, byId,
    recommend, pickRow, pickPlan, budgetGap, daysGap, greenIdx, compare, breakdown, hanoiExtra, toursWith, nearbyCrafts, nearbyHeritage, pairs, addOns, orderCheck, explain };
})(window);
