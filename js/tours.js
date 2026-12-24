/* Dữ liệu tour + bộ máy tính giá và CO₂. Eco Score (điểm xanh hợp nhất) tính ở eco-score.js, dữ liệu ở eco-score-data.js.
 *
 * LƯU Ý: GIÁ dưới đây là GIẢ ĐỊNH MINH HỌA để chạy demo, trước khi vận hành phải thay bằng bảng giá thật của đối tác.
 * HỆ SỐ PHÁT THẢI lấy từ bộ hệ số DESNZ (Anh) 2026 (xem khối FACTOR bên dưới), CÓ kèm giả định số khách trên xe của dự án.
 * Khoảng cách tính từ tọa độ gần đúng của các điểm (đường chim bay × 1,35). */
(function (global) {
  'use strict';

  const Eco = (global.Eco = global.Eco || {});
  const SITES = global.HERITAGE;
  const ALL_SITES = SITES.concat(global.HERITAGE_HH || []);   // 14 điểm di sản + các điểm ở Hải Hậu/Trực Thắng (js/hai-hau.js; không hiện trên bản đồ, 360°)
  const byId = Object.fromEntries(ALL_SITES.map((s) => [s.id, s]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- giả định ---------- */
  Eco.SITE_COST = { // đ/người: vé + trải nghiệm tại điểm
    'trang-an': 250000, 'hoa-lu': 40000, 'bai-dinh': 60000, 'phat-diem': 30000, 'van-lam': 80000, 'tam-chuc': 120000,
    'nha-xa': 70000, 'doi-tam': 70000, 'phu-day': 30000, 'den-tran': 30000, 'y-yen': 150000, 'xuan-thuy': 150000, 'bach-long': 60000, 'tam-coc': 250000
  };
  /* Hệ số phát thải: UK Government GHG Conversion Factors for Company Reporting 2026, bản đầy đủ (Bộ Năng lượng và Trung hòa carbon của Anh, DESNZ),
   * đăng 11/06/2026, trang cập nhật 31/07/2026 (đợt cập nhật chỉ sửa tệp phẳng, bản đầy đủ không đổi), tệp ghg-conversion-factors-2026-full-set.xlsx.
   * Đối chiếu số trong tệp ngày 05/12/2026, trang «Business travel- land», cột kg CO₂e (chỉ phát thải trực tiếp, chưa cộng khâu khai thác/vận chuyển nhiên liệu WTT):
   *   carKm   ô X53  Cars (by size) > Average car, nhiên liệu «Unknown», km          = 0,16591 kg/xe-km
   *   coachPkm ô D82 Bus > Coach, passenger.km                                          = 0,03948 kg/khách-km
   *   railPkm ô D87  Rail > National rail, passenger.km                                 = 0,03092 kg/khách-km
   *   bevKm   ô AF53 Cars (by size) > Average car, Battery Electric Vehicle, km (lưới điện Anh) = 0,02951 kg/xe-km
   * DESNZ tính ô tô theo xe-km, nên phải chia cho số khách trên xe. Số khách (OCC) là GIẢ ĐỊNH CỦA DỰ ÁN, không phải số của DESNZ:
   *   ô tô riêng 2 khách; xe ghép 4 khách; xe điện 2 khách (cùng loại xe, chạy điện). Chọn 2 khách cho ô tô riêng là cách thận trọng
   *   (DESNZ ngầm định taxi khoảng 1,4 khách/xe, 0,20806 ÷ 0,14861; số khách càng nhiều thì ô tô riêng càng ít phát thải trên đầu người).
   * Xe đạp: DESNZ không có dòng riêng; coi bằng 0 vì không dùng nhiên liệu. */
  const DESNZ = { carKm: 0.16591, coachPkm: 0.03948, railPkm: 0.03092, bevKm: 0.02951 };
  const OCC = { car: 2, minibus: 4, ecart: 2 };                          // khách trên xe (giả định dự án)
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  const FACTOR = { car: r4(DESNZ.carKm / OCC.car), minibus: r4(DESNZ.carKm / OCC.minibus), bus: r4(DESNZ.coachPkm), train: r4(DESNZ.railPkm),
    ecart: r4(DESNZ.bevKm / OCC.ecart), bike: 0 };                       // kg CO₂e / người / km, làm tròn 4 chữ số thập phân để tính tay khớp ứng dụng
  const PRICE_KM = { minibus: 1500, bus: 1100, train: 800, ecart: 2500, bike: 0 }; // đ / người / km
  const MODE_LABEL = { minibus: 'Xe ghép', bus: 'Xe buýt/khách', train: 'Tàu hỏa', ecart: 'Xe điện', bike: 'Xe đạp' };
  const TRAIN_FIXED = 30000, BIKE_DAY = 50000;
  const FEE = 0.03, COMMISSION = 0.06, GROUP_MIN = 10, GROUP_DISC = 0.08, LOCAL_SHARE = 0.9, DETOUR = 1.35;
  const SHORT_KM = 6, LONG_KM = 25;                     // chặng dưới 6 km: đi bộ/xe đạp; từ 25 km: tàu hoặc xe khách (trợ lí Heri dùng chung hai ngưỡng này)
  const ACCESS_KM = { 'ha-nam': 60, 'nam-dinh': 90, 'ninh-binh': 95 }; // từ Hà Nội, một chiều

  Eco.MODE_LABEL = MODE_LABEL;
  Eco.ASSUMPTIONS = { FEE, COMMISSION, GROUP_MIN, GROUP_DISC, LOCAL_SHARE, DETOUR, TRAIN_FIXED, BIKE_DAY, FACTOR, PRICE_KM, DESNZ, OCC, SHORT_KM, LONG_KM };

  Eco.PLANS = {
    'tiet-kiem': { id: 'tiet-kiem', label: 'Tiết kiệm', short: 'minibus', mid: 'minibus', long: 'minibus', longNoTrain: 'minibus', meal: 150000, night: 250000, desc: 'Đi xe ghép, ăn ở giản dị' },
    'can-bang': { id: 'can-bang', label: 'Cân bằng', short: 'ecart', mid: 'ecart', long: 'train', longNoTrain: 'bus', meal: 200000, night: 350000, desc: 'Tàu hỏa hoặc xe buýt, xe điện chặng ngắn' },
    'xanh-nhat': { id: 'xanh-nhat', label: 'Xanh nhất', short: 'bike', mid: 'ecart', long: 'train', longNoTrain: 'bus', meal: 250000, night: 400000, desc: 'Tàu hỏa, xe đạp và xe điện, homestay xanh' }
  };

  Eco.TOURS = [
    { id: 'ha-nam-lua-trong', name: 'Lụa – Trống', days: 1, region: 'ha-nam', themes: ['lang-nghe'], stops: ['nha-xa', 'doi-tam'],
      tagline: 'Một ngày với nghề dệt lụa Nha Xá và làm trống Đọi Tam',
      highlights: ['Xem dệt lụa trên khung cửi ở Nha Xá', 'Xem công đoạn căng mặt trống ở Đọi Tam, ghé chùa Long Đọi Sơn gần đó', 'Đi tàu đến Phủ Lý rồi đạp xe giữa các cơ sở'] },
    { id: 'tam-coc-bich-dong', name: 'Tam Cốc – Bích Động', days: 1, region: 'ninh-binh', themes: ['thien-nhien', 'tam-linh', 'lang-nghe'], stops: ['tam-coc', 'van-lam'],
      tagline: 'Thuyền chèo qua ba hang Tam Cốc, lên chùa Bích Động, ghé làng thêu ren Văn Lâm',
      highlights: ['Thuyền chèo tay trên sông Ngô Đồng qua Hang Cả, Hang Hai, Hang Ba', 'Leo bậc đá lên chùa Bích Động', 'Đạp xe sang làng thêu ren Văn Lâm, thêu thử vài mũi'] },
    { id: 'nam-dinh-mau-dong-moc', name: 'Mẫu – Đồng – Mộc', days: 2, region: 'nam-dinh', themes: ['tam-linh', 'lang-nghe'], stops: ['den-tran', 'y-yen', 'phu-day'],
      tagline: 'Đền Trần, cụm làng nghề Ý Yên và Phủ Dầy trong hai ngày',
      highlights: ['Đền Trần và chùa Phổ Minh', 'Xem đổ khuôn đồng, vẽ thử sơn mài ở Ý Yên', 'Phủ Dầy — nơi thờ Mẫu'] },
    { id: 'ninh-binh-nui-nuoc-ren', name: 'Núi – Nước – Ren', days: 2, region: 'ninh-binh', themes: ['thien-nhien', 'lang-nghe', 'tam-linh'], stops: ['hoa-lu', 'trang-an', 'van-lam'],
      tagline: 'Cố đô Hoa Lư, thuyền chèo Tràng An và làng thêu ren Văn Lâm',
      highlights: ['Cố đô Hoa Lư', 'Thuyền chèo tay luồn hang ở Tràng An', 'Thêu thử một mẫu ren ở Văn Lâm'],
      noiNghi: { ten: 'Tràng An Ecorest Resort & Spa', dia: 'Khê Hạ, Ninh Xuân, Hoa Lư', km: 'Cách điểm gần nhất 1,6 km, xa nhất 5,4 km (Cố đô Hoa Lư)', fb: 'https://www.facebook.com/share/p/1EUjtDXMhQ/', ghi: 'Gần trọng tâm ba điểm dừng. Không phải đối tác của dự án; giá xem trên bài đăng.' } },
    { id: 'bien-chim-muoi', name: 'Biển – Chim – Muối', days: 2, region: 'nam-dinh', themes: ['thien-nhien', 'lang-nghe'], stops: ['xuan-thuy', 'bach-long', 'phat-diem'], noTrain: true, accessKm: 150,
      tagline: 'Rừng ngập mặn Xuân Thủy, làng muối Bạch Long và nhà thờ đá Phát Diệm',
      highlights: ['Ngắm chim di cư ở Xuân Thủy (hợp mùa thu – đông)', 'Làng muối Bạch Long (đúng mùa nắng mới có cảnh thu muối)', 'Nhà thờ đá Phát Diệm'] },
    { id: 'ba-vung-xanh', name: 'Ba vùng – Một hành trình xanh', days: 3, region: 'lien-vung', themes: ['lang-nghe', 'tam-linh', 'thien-nhien'], stops: ['nha-xa', 'doi-tam', 'y-yen', 'phu-day', 'van-lam', 'trang-an'],
      tagline: 'Đi tàu nối Hà Nam – Nam Định – Ninh Bình, mỗi ngày một làng nghề',
      highlights: ['Tàu hỏa nối Phủ Lý – Nam Định – Ninh Bình', 'Ba “con dấu nghề” trong hộ chiếu di sản', 'Kết thúc bằng thuyền chèo ở Tràng An'] },
    { id: 'hanh-huong-xanh', name: 'Hành hương xanh', days: 3, region: 'lien-vung', themes: ['tam-linh'], stops: ['tam-chuc', 'bai-dinh', 'hoa-lu', 'phu-day', 'den-tran'], noTrain: true,
      tagline: 'Tam Chúc, Bái Đính, Hoa Lư, Phủ Dầy và Đền Trần',
      highlights: ['Tam Chúc → Bái Đính → Hoa Lư', 'Phủ Dầy — tín ngưỡng thờ Mẫu', 'Đền Trần và chùa Phổ Minh'] }
  ];
  (global.HERITAGE_HH || []).forEach((s) => { if (s.cost != null) Eco.SITE_COST[s.id] = s.cost; });
  Eco.HH_TOURS = global.HH_TOURS || [];                   // 3 tour trải nghiệm Hải Hậu (js/hai-hau.js); Eco.TOURS vẫn là 7 tour di sản
  Eco.ALL_TOURS = Eco.TOURS.concat(Eco.HH_TOURS);
  Eco.allSites = ALL_SITES; Eco.siteById = byId;
  const tourById = Object.fromEntries(Eco.ALL_TOURS.map((t) => [t.id, t]));
  Eco.tourById = tourById;
  Eco.nightsOf = (t) => (t.nights != null ? t.nights : t.days - 1);
  Eco.durOf = (t) => t.dur || (t.days + ' ngày');
  Eco.craftCount = (t) => t.stops.filter((id) => byId[id].themes.includes('lang-nghe')).length;

  /* ---------- tiện ích ---------- */
  function km(a, b) {
    const R = 6371, rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  Eco.legKm = (a, b) => Math.max(1, Math.round(km(a, b) * DETOUR));   // km đường đi ước tính giữa hai điểm (cùng công thức với báo giá)
  const distribute = (n, days) => Array.from({ length: days }, (_, d) => Math.floor(n / days) + (d < n % days ? 1 : 0));
  const round1000 = (v) => Math.ceil(v / 1000) * 1000;

  /* ---------- báo giá ---------- */
  Eco.quote = function (tourId, planId, people, from) {
    const tour = tourById[tourId], plan = Eco.PLANS[planId];
    people = clamp(Math.round(people) || 1, 1, 200);
    const pickMode = (dk) => {
      if (dk >= LONG_KM) return tour.noTrain ? plan.longNoTrain : plan.long;
      return dk < SHORT_KM ? plan.short : plan.mid;
    };

    const counts = distribute(tour.stops.length, tour.days);
    const legs = [], days = [];
    let idx = 0, prev = null;
    counts.forEach((cnt, d) => {
      const items = [];
      for (let i = 0; i < cnt; i++) {
        const id = tour.stops[idx++], site = byId[id];
        if (prev) {
          const dk = Math.max(1, Math.round(km(prev, site) * DETOUR)), mode = pickMode(dk);
          legs.push({ km: dk, mode });
          items.push({ type: 'leg', km: dk, mode, label: MODE_LABEL[mode] });
        }
        items.push({ type: 'stop', id, name: site.short, themes: site.themes });
        prev = site;
      }
      days.push({ day: d + 1, items });
    });

    const access = [];
    if (from === 'hn') {
      const first = byId[tour.stops[0]];
      const one = tour.accessKm || ACCESS_KM[first.region] || 90, mode = pickMode(one);
      access.push({ km: one, mode }, { km: one, mode });
    }

    let kmTotal = 0, co2 = 0, transport = 0;
    legs.concat(access).forEach((l) => {
      kmTotal += l.km; co2 += l.km * FACTOR[l.mode];
      transport += l.km * PRICE_KM[l.mode] + (l.mode === 'train' ? TRAIN_FIXED : 0);
    });
    const hasBike = legs.some((l) => l.mode === 'bike');
    const bikeCost = hasBike ? BIKE_DAY * tour.days : 0;

    const nights = Eco.nightsOf(tour), real = tour.real || null;
    const siteCost = tour.stops.reduce((s, id) => s + (Eco.SITE_COST[id] || 0), 0);
    const meals = plan.meal * tour.days, lodging = plan.night * nights;
    const lines = [
      { key: 'site', label: 'Vé và trải nghiệm tại ' + tour.stops.length + ' điểm', amount: siteCost },
      { key: 'meal', label: 'Ăn đặc sản địa phương (' + tour.days + ' ngày)', amount: meals }
    ];
    if (nights > 0) lines.push({ key: 'lodging', label: 'Lưu trú (' + nights + ' đêm)', amount: lodging });
    if (kmTotal > 0 || transport > 0) lines.push({ key: 'transport', label: 'Di chuyển (' + Math.round(kmTotal) + ' km)', amount: transport });
    if (bikeCost) lines.push({ key: 'bike', label: 'Thuê xe đạp', amount: bikeCost });
    if (real) {   // tour có giá thật của cơ sở: dòng giá thật thay dòng giả định cùng mã; dòng còn lại (di chuyển) vẫn là giá minh họa
      lines.forEach((l) => { l.src = 'minh-hoa'; });
      real.lines.forEach((rl) => {
        const ln = { key: rl.key, label: rl.label, amount: rl.per, src: rl.src, nguon: rl.nguon }, i = lines.findIndex((l) => l.key === rl.key);
        if (i >= 0) lines[i] = ln; else lines.push(ln);
      });
    }
    const lineAmt = (k) => (lines.find((l) => l.key === k) || { amount: 0 }).amount;

    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const discount = people >= GROUP_MIN && !(real && real.noGroupDisc) ? subtotal * GROUP_DISC : 0;
    const fee = (subtotal - discount) * FEE;               // phí dịch vụ 3%: do đối tác trả (chốt 07/12/2026), KHÔNG cộng vào giá khách
    const perPerson = round1000(subtotal - discount);      // khách trả đúng giá niêm yết; nền tảng thu 9% (6% + 3%) từ phần đối tác
    const total = perPerson * people;

    const baseline = kmTotal * FACTOR.car, co2Saved = Math.max(0, baseline - co2);
    const localBase = real ? lineAmt('site') + lineAmt('meal') + lineAmt('lodging') + lineAmt('bike') : siteCost + meals + lodging;
    const localMoney = Math.round(localBase * LOCAL_SHARE * people / 1000) * 1000;
    const thatSum = lines.reduce((s, l) => s + (l.src === 'that' ? l.amount : 0), 0);   // phần giá lấy từ phiếu giá thật của cơ sở

    return { tour, plan, people, from, days, access, lines, subtotal, discount, fee, perPerson, total, km: Math.round(kmTotal), real: !!real, thatSum, nguonGia: (real && real.nguon) || tour.nguonGia || '',
      co2: Math.round(co2 * 10) / 10, baseline: Math.round(baseline * 10) / 10, co2Saved: Math.round(co2Saved * 10) / 10,
      co2SavedPct: baseline ? Math.round(100 * co2Saved / baseline) : 0, localMoney };
  };
})(window);
