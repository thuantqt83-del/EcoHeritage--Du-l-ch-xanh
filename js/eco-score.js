/* Bộ máy tính Eco Score hợp nhất (nâng cấp N2). Dữ liệu: eco-score-data.js; hệ số và giá giả định: tours.js.
 *
 * Eco Score = Σ (trọng số × điểm tiêu chí) ÷ Σ trọng số của các tiêu chí áp dụng.
 *   - Điểm từng tiêu chí (0–100) làm tròn thành số nguyên rồi mới nhân trọng số; tổng làm tròn lần cuối.
 *   - Tour 1 ngày không có đêm lưu trú nên tiêu chí «Lưu trú địa phương» không áp dụng, tổng quy về thang 100 của 4 tiêu chí còn lại.
 *   - Mỗi tiêu chí mang một mức tin cậy: Có minh chứng / Theo thiết kế / Ước tính (quy tắc ở tệp cách tính riêng).
 *   - «Đã có minh chứng» = phần điểm đến từ các tiêu chí đã có minh chứng; tour chưa có minh chứng nào thì phần này là 0.
 * Cách tính chi tiết, nguồn và giả định: tai-lieu/Cach-tinh-Eco-Score.docx (tệp riêng, không hiện trong ứng dụng).
 * Hàm Eco.quote được bọc lại để mọi nơi trong ứng dụng (video, Heri, báo giá) cùng dùng MỘT điểm: q.eco (chi tiết) và q.score (số tổng).
 */
(function (global) {
  'use strict';

  const Eco = global.Eco, E = global.ECO_SCORE, SITES = global.HERITAGE;
  if (!Eco || !E || !SITES || !Eco.quote || Eco.quote.__eco) return;

  const A = Eco.ASSUMPTIONS, F = A.FACTOR;
  const byId = Eco.siteById || Object.fromEntries(SITES.map((s) => [s.id, s]));   // gồm cả các điểm ở Hải Hậu/Trực Thắng (hai-hau.js)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (n, d) => n.toLocaleString('vi-VN', { maximumFractionDigits: d });
  const kg = (x) => num(x, x < 10 ? 2 : 1);
  const vnd = (n) => Math.round(n).toLocaleString('vi-VN') + ' đ';
  const LABEL = Object.assign({ car: 'Ô tô riêng' }, Eco.MODE_LABEL);
  const COACH = 'bus';                                       // mốc so sánh thứ hai: xe khách đi chung
  const weight = Object.fromEntries(E.tieuChi.map((c) => [c.id, c.trongSo]));

  const proofOf = (tourId, cid) => {
    const p = ((E.minhChung || {})[tourId] || {})[cid];
    return p && p.ghi && p.nguoi && p.ngay ? p : null;       // phải đủ nội dung, người xác nhận và ngày
  };

  function calc(q) {
    const t = q.tour, tid = t.id, note = (cid) => (E.ghiChuTour[tid] || {})[cid] || '';

    /* ---- quãng đường và CO₂ ---- */
    const legs = [];
    q.days.forEach((d) => d.items.forEach((it) => { if (it.type === 'leg') legs.push({ km: it.km, mode: it.mode }); }));
    (q.access || []).forEach((a) => legs.push({ km: a.km, mode: a.mode }));
    const km = legs.reduce((s, l) => s + l.km, 0), byMode = {}, nights = Eco.nightsOf(t);
    legs.forEach((l) => { byMode[l.mode] = (byMode[l.mode] || 0) + l.km; });
    const rows = Object.keys(byMode).map((m) => ({ mode: m, label: LABEL[m], km: byMode[m], he: F[m], kg: byMode[m] * F[m] }));
    const co2 = rows.reduce((s, r) => s + r.kg, 0), refCar = km * F.car, refCoach = km * F[COACH];

    const items = [];

    /* 1. Phương tiện */
    const nguonDu = ['car', COACH].concat(rows.map((r) => r.mode).filter((m) => m !== 'bike')).every((m) => (E.heSoNguon || {})[m]);
    /* Minh chứng của «Phương tiện» có hai loại (đội thi quyết định ngày 05/12/2026): (a) giấy tờ về chuyến đi thật trong minhChung;
     * (b) tài liệu gốc của hệ số phát thải (DESNZ 2026) khi mọi hệ số tour dùng đều đã điền nguồn và đối chiếu ô số. Có (a) hoặc (b) thì «Có minh chứng». */
    const T = E.heSoTaiLieu || {}, pChuyen = proofOf(tid, 'phuong-tien');
    const pNguon = nguonDu ? { ghi: 'Hệ số phát thải theo ' + (T.ten || 'tài liệu đã nêu ở heSoNguon') + (T.tep ? ', tệp ' + T.tep : '') + '; đã đối chiếu từng ô số',
      nguoi: 'DESNZ (Anh) công bố, đội thi đối chiếu', ngay: T.doiChieu || E.ngayCapNhat, loai: 'nguon-he-so' } : null;
    const pPT = pChuyen || pNguon;
    /* Tour chỉ có một điểm (không có chặng đi lại bên trong) và chưa tính đường từ Hà Nội thì không có quãng đường để chấm: tiêu chí «Phương tiện» không áp dụng */
    items.push({ id: 'phuong-tien', apDung: km > 0, diem: refCar > 0 ? Math.round(clamp(100 * (1 - co2 / refCar), 0, 100)) : 0,
      muc: pPT ? 'co-minh-chung' : 'uoc-tinh', minhChung: pPT,
      chiTiet: km <= 0 ? 'Tour ở một điểm, không có chặng đi lại bên trong. Chọn «Cả đi và về từ Hà Nội» để tính phương tiện đến nơi.' : rows.map((r) => r.label.toLowerCase() + ' ' + r.km + ' km').join(', ') + '.' +
        (pChuyen ? ' Có giấy tờ về chuyến đi thật.' : pNguon ? ' Hệ số CO₂ theo ' + (T.ngan || 'tài liệu đã nêu') + '; chưa có giấy tờ về chuyến đi thật.' : ' Hệ số CO₂ chưa có nguồn.') });

    /* 2. Lưu trú địa phương: chỉ tour có đêm lưu trú */
    const pLT = proofOf(tid, 'luu-tru'), tiLT = pLT && isFinite(pLT.tiLe) ? clamp(Number(pLT.tiLe), 0, 1) : A.LOCAL_SHARE;
    items.push({ id: 'luu-tru', apDung: nights > 0, diem: Math.round(100 * tiLT), muc: pLT ? 'co-minh-chung' : 'uoc-tinh', minhChung: pLT,
      chiTiet: nights > 0 ? nights + ' đêm' + (pLT && isFinite(pLT.tiLe) ? ', đã xác nhận ' + Math.round(100 * tiLT) + '% về cơ sở địa phương' : '') + '.'
        : 'Tour 1 ngày, không có đêm lưu trú.' });

    /* 3. Ăn uống địa phương */
    const pAU = proofOf(tid, 'an-uong'), tiAU = pAU && isFinite(pAU.tiLe) ? clamp(Number(pAU.tiLe), 0, 1) : A.LOCAL_SHARE;
    items.push({ id: 'an-uong', apDung: true, diem: Math.round(100 * tiAU), muc: pAU ? 'co-minh-chung' : 'uoc-tinh', minhChung: pAU,
      chiTiet: t.days + ' ngày ăn đặc sản' + (pAU && isFinite(pAU.tiLe) ? ', đã xác nhận ' + Math.round(100 * tiAU) + '% về cơ sở địa phương' : '') + '.' });

    /* 4. Trải nghiệm bảo tồn di sản */
    const crafts = Eco.craftCount(t), raw = 50 + 15 * crafts + (t.days >= 2 || nights > 0 ? 10 : 0), pDS = proofOf(tid, 'di-san');
    items.push({ id: 'di-san', apDung: true, diem: Math.min(100, raw), muc: pDS ? 'co-minh-chung' : 'theo-thiet-ke', minhChung: pDS,
      chiTiet: crafts + ' điểm làng nghề' + (t.days >= 2 ? ', tour từ 2 ngày' : nights > 0 ? ', có đêm lưu trú' : '') + '.' });

    /* 5. Chi tại làng nghề */
    const craftStops = t.stops.filter((id) => byId[id].themes.includes('lang-nghe'));
    const craftCost = craftStops.reduce((s, id) => s + (Eco.SITE_COST[id] || 0), 0), total = q.subtotal;
    const pLN = proofOf(tid, 'lang-nghe'), soTien = pLN && isFinite(pLN.soTien) ? Math.max(0, Number(pLN.soTien)) : 0;
    const tiThietKe = total ? craftCost / total : 0, tiXacNhan = total ? Math.min(1, soTien / total) : 0;
    items.push({ id: 'lang-nghe', apDung: true, diem: Math.round(100 * (soTien ? tiXacNhan : tiThietKe)), muc: pLN ? 'co-minh-chung' : 'uoc-tinh', minhChung: pLN,
      chiTiet: craftStops.length
        ? 'Điểm làng nghề: ' + craftStops.map((id) => byId[id].short || byId[id].name).join(', ') + (soTien ? '. Đã xác nhận ' + vnd(soTien) + '/người' : '') + '.'
        : 'Tour này chưa có điểm làng nghề.' });

    items.forEach((c) => { c.ten = (E.tieuChi.find((x) => x.id === c.id) || {}).ten; c.trongSo = weight[c.id]; c.ghiChu = note(c.id); });

    const ap = items.filter((c) => c.apDung), wSum = ap.reduce((s, c) => s + c.trongSo, 0);
    const score = Math.round(ap.reduce((s, c) => s + c.trongSo * c.diem, 0) / wSum);
    const proofScore = Math.round(ap.filter((c) => c.muc === 'co-minh-chung').reduce((s, c) => s + c.trongSo * c.diem, 0) / wSum);
    const nMinhChung = ap.filter((c) => c.muc === 'co-minh-chung').length;

    /* «Đạt Eco Score khi đi theo tour gợi ý»: tour có trong danh sách gợi ý VÀ đi đúng phương án gợi ý (theo thiết kế, tách khỏi mức minh chứng) */
    const G = E.goiY || { plan: '', tour: [] }, tourGoiY = G.tour.indexOf(tid) >= 0, dungPA = !!q.plan && q.plan.id === G.plan;
    const planGoiY = (Eco.PLANS || {})[G.plan];

    return { score, proofScore, dat: nMinhChung === ap.length, datGoiY: tourGoiY && dungPA, tourGoiY, dungPhuongAn: dungPA,
      phuongAnGoiY: planGoiY ? planGoiY.label : G.plan, nhanGoiY: G.nhan || 'Đạt Eco Score khi đi theo tour gợi ý',
      nApDung: ap.length, nMinhChung, wSum, tieuChi: items,
      km, nguonDu, co2: { perPerson: co2, car: refCar, coach: refCoach, vsCar: refCar - co2, vsCoach: refCoach - co2, byMode: rows },
      lang: { chiThietKe: craftCost, tongChi: total, tiLeThietKe: tiThietKe, tiLeXacNhan: tiXacNhan, soTienXacNhan: soTien, diem: craftStops.length } };
  }

  const baseQuote = Eco.quote;
  Eco.quote = function () {
    const q = baseQuote.apply(this, arguments);
    q.eco = calc(q);
    q.score = q.eco.score;                                   // một điểm duy nhất cho toàn ứng dụng
    return q;
  };
  Eco.quote.__eco = true;

  Eco.ecoCalc = calc;
  Eco.ecoCert = (tourId) => Eco.quote(tourId, 'xanh-nhat', 1, 'stop').eco.dat;   // «Đạt Eco Score» không kèm điều kiện: mọi tiêu chí áp dụng có minh chứng
  Eco.ecoGoiY = (tourId) => Eco.quote(tourId, (E.goiY || {}).plan || 'xanh-nhat', 1, 'stop').eco.datGoiY;   // «Đạt Eco Score khi đi theo tour gợi ý»
  Eco.fmt = { kg, vnd, num };
  Eco.COACH_MODE = COACH;
  Eco.MODE_LABEL_ALL = LABEL;
})(window);
