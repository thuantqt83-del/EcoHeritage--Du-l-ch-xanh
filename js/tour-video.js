/* «Video hành trình»: khách chọn tour → trình chiếu từng điểm dừng, có lời bình bằng giọng đọc, thanh tiến trình, tạm dừng, xem lại.
 *
 * Bản 22/12/2026:
 *  - Lời bình chỉ chạy CÙNG video: chưa bấm phát thì không có tiếng; tạm dừng thì tiếng dừng theo; tua thì tiếng nhảy theo (không còn tự đọc khi vừa chọn tour).
 *  - Điểm dừng có ảnh toàn cảnh 360° (assets/360) thì máy quay LIA TRONG ẢNH 360° theo từng câu lời bình (js/cam-360.js), kèm ánh nắng quét, bụi sáng, góc tối.
 *    Đồng hồ của máy quay là chính tiếng đọc (audio.currentTime) nên hình luôn khớp lời; máy không có WebGL thì dùng ảnh tĩnh chuyển động như cũ.
 *  - Tour có video thật (tour.video) thì phát đúng video đó, dùng chung thanh điều khiển; hết video hiện thẻ kết thúc và nút «Đặt tour này».
 * Ảnh: ưu tiên ảnh AI ở assets/anh-ai/<mã>.webp (khai báo trong window.ANH_AI), chưa có thì dùng hình vẽ minh hoạ của cảnh 360°.
 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = (window.Eco && window.Eco.siteById) || Object.fromEntries((window.HERITAGE || []).map((s) => [s.id, s]));   // gồm các điểm ở Hải Hậu/Trực Thắng
  /* chế độ «đứng yên» do khách tự bấm nút ✨ (nhớ cho lần sau). Cố ý KHÔNG theo cài đặt giảm chuyển động của máy: chuyển động là nội dung của video, khách tắt được bằng nút */
  let calm = false;
  try { calm = localStorage.getItem('eco-tv-calm') === '1'; } catch (e) { /* trình duyệt chặn lưu trữ */ }

  /* ---------- ảnh cho mỗi di sản: AI nếu có, không thì hình vẽ 360° ---------- */
  const cache = {};
  window.EcoImg = function (site, w, h) {
    if (!site) return Promise.resolve('');
    if (site.img) return Promise.resolve(site.img);   // điểm ở Hải Hậu: dùng khung hình video học sinh quay
    if ((window.ANH_AI || {})[site.id]) return Promise.resolve('assets/anh-ai/' + site.id + '.webp');
    const k = site.id + w;
    if (!cache[k]) cache[k] = window.Scenes ? window.Scenes.thumb(site, w || 960, h || 540).then((c) => c.toDataURL('image/jpeg', 0.85)) : Promise.resolve('');
    return cache[k];
  };
  window.EcoImgLabel = (site) => (site.img ? (site.imgLabel || 'Ảnh thực tế') : (window.ANH_AI || {})[site.id] ? 'Ảnh minh hoạ' : 'Hình vẽ minh hoạ');

  const DUR = { title: 3800, stop: 6000, end: 5200 };
  const LEAD = 3600;                                        // điểm dừng có ảnh 360°: máy quay xoay một vòng trước, rồi mới vào lời bình
  const TRANS = ['quet', 'lui', 'truot', 'mat', 'xoay'];    // kiểu chuyển cảnh, xoay vòng theo thứ tự cảnh (css/trang.css)
  const FX = ['kb', 'kb2', 'kb3', 'kb4'];   // bốn kiểu chuyển động cho ảnh điểm dừng (css/trang.css)

  /* ảnh ghép: lấy đều tối đa n điểm dừng của tour, mỗi ảnh một dải chéo trượt vào lần lượt */
  async function collage(n, cls) {
    const sts = scenes.filter((x) => x.kind === 'stop');
    if (!sts.length) return '';
    const pick = sts.length <= n ? sts : Array.from({ length: n }, (_, k) => sts[Math.round(k * (sts.length - 1) / (n - 1))]);
    const urls = (await Promise.all(pick.map((x) => window.EcoImg(x.site, 640, 360)))).filter(Boolean);
    return urls.length ? '<div class="tv-collage ' + (cls || '') + '">' + urls.map((u, k) => '<i style="--k:' + k + '"><img src="' + u + '" alt=""></i>').join('') + '</div>' : '';
  }

  let scenes = [], total = 0, elapsed = 0, playing = false, last = 0, cur = -1, raf = 0, camRaf = 0, voice = true, tour = null;
  let vid = null, curFrame = null, voiceKey = '', showTok = 0, voiceTok = 0, voicedScene = -1;
  const LB = () => window.LOI_BINH || { files: {}, text: {} };
  const CAM = () => window.CAM_360 || {};
  const audio = new Audio();
  audio.preload = 'auto';
  /* trình duyệt chặn tự phát tiếng (chưa bấm gì trên trang): dừng ở nút ▶ để khách bấm một lần là có tiếng */
  const blocked = (e) => { if (e && e.name === 'NotAllowedError') pause(); };
  const duck = (on) => document.dispatchEvent(new CustomEvent('eco:loibinh', { detail: !!on }));   // nhạc nền nhỏ lại khi có lời bình hoặc video
  audio.addEventListener('ended', () => duck(false));

  function build(t, q) {
    tour = t;
    if (t.video) {   // tour có video thật: một cảnh video + thẻ kết thúc
      const vd = Math.round((t.video.dur || 60) * 1000);
      scenes = [{ kind: 'video', key: 'video', start: 0, dur: vd }, { kind: 'end', q, key: 'ket-video', start: vd, dur: DUR.end }];
      total = vd + DUR.end;
      return;
    }
    scenes = [{ kind: 'title', key: 'tour-' + t.id }];
    let legBefore = null;
    q.days.forEach((d) => d.items.forEach((it) => {
      if (it.type === 'leg') legBefore = it;
      else { scenes.push({ kind: 'stop', site: byId[it.id], day: d.day, leg: legBefore, key: it.id, cam: usable(byId[it.id], CAM()[it.id]) }); legBefore = null; }
    }));
    scenes.push({ kind: 'end', q, key: 'ket-thuc' });
    let t0 = 0;
    scenes.forEach((s) => {
      const f = LB().files[s.key];
      s.lead = s.cam ? LEAD : 0;
      s.start = t0; s.dur = Math.max(DUR[s.kind] + s.lead, s.lead + (f ? Math.round(f.dur * 1000) + 900 : 0)); t0 += s.dur;
    });
    total = t0;
  }
  /* chỉ dùng đường đi máy quay khi điểm đó có ảnh 360° */
  const usable = (site, path) => (site && site.photo && Array.isArray(path) && path.length ? path : null);

  function routeStrip(activeIdx) {
    const stops = scenes.filter((s) => s.kind === 'stop');
    return '<ol class="tv-route">' + stops.map((s, i) => {
      const n = scenes.indexOf(s);
      return '<li class="' + (n < activeIdx ? 'done' : n === activeIdx ? 'now' : '') + '"><i></i><span>' + esc(s.site.short) + '</span></li>';
    }).join('') + '</ol>';
  }

  /* ---------- máy quay trong ảnh 360° ---------- */
  const ang = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const MIN_HFOV = 60;

  /* tư thế máy quay ở giây t của lời bình: đứng yên và trôi nhẹ ở mỗi điểm, rồi lia sang điểm kế tiếp để đến đúng lúc lời bình nhắc tới */
  function camAt(path, t, lead) {
    const W = path.map((w) => ({ t: w[0], y: w[1], p: w[2], h: Math.max(MIN_HFOV, w[3]), l: w[4] || '' }));
    const drift = (w, dt) => { const d = Math.min(Math.max(dt, 0), 6); return { y: w.y + 1.6 * d, p: w.p, h: Math.max(MIN_HFOV, w.h - 0.7 * d) }; };
    let pose, label = '';
    let i = -1;
    W.forEach((w, k) => { if (t >= w.t) i = k; });
    if (i >= 0 && W[i].l && t < W[i].t + 3.2) label = W[i].l;
    else if (i + 1 < W.length && W[i + 1].l && t >= W[i + 1].t - 0.5) label = W[i + 1].l;
    if (calm) { const w = W[Math.max(0, i)]; return { yaw: w.y, pitch: w.p, hfov: w.h, label }; }
    if (t < 0 && lead) {   // đoạn mở đầu: máy quay xoay gần một vòng quanh toàn cảnh 360°, chậm dần rồi dừng đúng chỗ bắt đầu của lời bình
      const w = W[0], u = smooth((t + lead / 1000) / (lead / 1000)), endH = w.h + 14;
      pose = { y: (w.y - 18) - 280 * (1 - u), p: lerp(w.p + 3 + 9, w.p + 3, u), h: lerp(Math.min(116, endH + 8), endH, u) };
      return { yaw: pose.y, pitch: pose.p, hfov: Math.max(MIN_HFOV, Math.min(118, pose.h)), label: '' };
    }
    if (i < 0) {   // trước điểm đầu: bắt đầu hơi rộng và lệch rồi đưa vào
      const w = W[0], k = smooth(t / w.t);
      pose = { y: lerp(w.y - 18, w.y, k), p: lerp(w.p + 3, w.p, k), h: lerp(w.h + 14, w.h, k) };
    } else if (i === W.length - 1) {
      pose = drift(W[i], t - W[i].t);
    } else {
      const a = W[i], b = W[i + 1], D = b.t - a.t;
      const dist = Math.hypot(ang(b.y - a.y), b.p - a.p);
      const mv = Math.min(D * 0.92, Math.max(1.3, dist / 40));      // đi xa thì lia lâu hơn, không quá 40 độ mỗi giây
      const t0 = b.t - mv;
      if (t < t0) pose = drift(a, t - a.t);
      else {
        const from = drift(a, t0 - a.t), k = smooth((t - t0) / mv);
        const pull = dist > 50 ? Math.min(38, 12 + (dist - 50) * 0.35) : 0;       // lia xa thì lùi ra một nhịp rồi đưa vào, đỡ chóng mặt
        pose = { y: from.y + ang(b.y - from.y) * k, p: lerp(from.p, b.p, k), h: Math.min(118, lerp(from.h, b.h, k) + pull * Math.sin(Math.PI * k)) };
      }
    }
    return { yaw: pose.y, pitch: pose.p, hfov: Math.max(MIN_HFOV, pose.h), label };
  }

  /* giây tính từ đầu lời bình của cảnh: theo chính tiếng đọc khi đang đọc, không thì theo đồng hồ video */
  function camTime(s) {
    if (voiceKey === s.key && !audio.paused && audio.currentTime > 0) return audio.currentTime;
    const now = playing ? elapsed + (performance.now() - last) : elapsed;
    return (now - s.start - (s.lead || 0)) / 1000;       // âm khi đang xoay mở đầu
  }
  function applyCam() {
    const f = curFrame, s = scenes[cur];
    if (!f || !f._pano || !s || f._scene !== s) return;
    const c = camAt(s.cam, camTime(s), s.lead);
    f._pano.set(c.yaw, c.pitch, c.hfov);
    const cap = f._cap;
    if (cap && cap._l !== c.label) {
      cap._l = c.label;
      if (c.label) { cap.textContent = c.label; cap.classList.add('on'); } else cap.classList.remove('on');
    }
  }
  function camLoop() { camRaf = 0; if (!playing) return; applyCam(); camRaf = requestAnimationFrame(camLoop); }

  function startPano(frame, s) {
    const box = frame.querySelector('.tv-pano');
    if (!box || !window.Pano || !s.site.photo) return;
    try {
      const p = window.Pano.create(box, {
        url: s.site.photo, yaw: 0, pitch: 0, hfov: 100, minHfov: 40, maxHfov: 120, autoRotate: 0,
        onLoad: () => { box.classList.add('on'); if (curFrame === frame) applyCam(); },
        onError: () => { /* giữ ảnh tĩnh chuyển động bên dưới */ }
      });
      frame._pano = p; frame._scene = s; frame._cap = frame.querySelector('.tv-cap');
    } catch (err) { /* máy không có WebGL: giữ ảnh tĩnh chuyển động */ }
  }
  function dropFrame(f) { try { if (f._pano) f._pano.destroy(); } catch (e) { /* bỏ qua */ } f._pano = null; f.remove(); }

  /* ---------- lời bình: tệp giọng đọc đã tạo nếu có, không thì giọng đọc của trình duyệt ---------- */
  function hush() {
    audio.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    duck(false);
  }
  function textOf(s) {
    if (s.kind === 'title') return 'Hành trình ' + tour.name + ', ' + window.Eco.durOf(tour) + ', ' + (scenes.length - 2) + ' điểm dừng. ' + tour.tagline;
    if (s.kind === 'stop') return 'Ngày ' + s.day + '. ' + s.site.name + '. ' + s.site.blurb;
    const q = s.q;
    return q.km > 0 ? 'Kết thúc hành trình. Theo ước tính, phát thải CO2 mỗi người thấp hơn đi ô tô riêng khoảng ' + Math.round(q.co2Saved) + ' ki lô gam.' : 'Kết thúc hành trình.';
  }
  /* bắt đầu đọc lời bình của cảnh i, từ giây offset (khi tua giữa chừng) */
  function startVoice(i, offset) {
    const s = scenes[i];
    if (!voice || !s || (tour && tour.video)) return;
    voicedScene = i;
    hush();
    const f = LB().files[s.key];
    if (f) {
      voiceKey = s.key;
      const vt = ++voiceTok;
      audio.src = f.src;
      const go = () => {
        if (vt !== voiceTok) return;                     // đã tua hoặc đổi cảnh trong lúc chờ nạp tiếng
        if (offset > 0.3 && offset < f.dur - 0.3) { try { audio.currentTime = offset; } catch (e) { /* chưa tua được */ } }
        audio.play().then(() => duck(true)).catch(blocked);
      };
      if (offset > 0.3) audio.addEventListener('loadedmetadata', go, { once: true }); else go();
      return;
    }
    voiceKey = '';
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(LB().text[s.key] || textOf(s));
    u.lang = 'vi-VN';
    const v = window.speechSynthesis.getVoices().find((x) => /^vi/i.test(x.lang));
    if (v) u.voice = v;
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }
  /* bấm phát lại sau khi tạm dừng: đọc tiếp đúng chỗ; chưa nạp tiếng của cảnh này thì đọc từ vị trí hiện tại của video */
  function resumeVoice(i) {
    const s = scenes[i];
    if (!voice || !s || (tour && tour.video)) return;
    if (voicedScene === i) {
      if (voiceKey === s.key) { if (audio.src && !audio.ended && audio.paused) audio.play().then(() => duck(true)).catch(blocked); return; }   // tệp tiếng: đọc tiếp đúng chỗ (đã đọc xong thì thôi)
      startVoice(i, 0);                                           // giọng trình duyệt không tiếp được: đọc lại từ đầu câu
      return;
    }
    voiceDue();
  }
  /* tới giờ vào lời bình của cảnh hiện tại (sau đoạn xoay mở đầu) mà chưa đọc thì bắt đầu đọc, tính cả khi vừa tua vào giữa cảnh */
  function voiceDue() {
    const s = scenes[cur];
    if (!playing || !voice || !s || s.kind === 'video' || voicedScene === cur) return;
    const off = (elapsed - s.start - (s.lead || 0)) / 1000;
    if (off >= 0) startVoice(cur, off);
  }
  const resetVoice = () => { voiceKey = ''; voiceTok++; voicedScene = -1; };

  /* ---------- dựng khung hình một cảnh ---------- */
  async function show(i) {
    cur = i;
    const s = scenes[i], stage = $('#tv-stage');
    if (!stage || !s) return;
    const tok = ++showTok;
    const frame = document.createElement('div');
    const olds = Array.from(stage.querySelectorAll('.tv-frame')).filter((f) => !f._gone);
    const trn = olds.length && !calm ? TRANS[(i + TRANS.length - 1) % TRANS.length] : '';   // lần dựng đầu thì chỉ mờ hiện, các lần sau có chuyển cảnh
    frame.className = 'tv-frame' + (trn ? ' tr-' + trn : '');
    const nx = scenes[i + 1];
    if (nx && nx.cam && nx.site.photo) { const pre = new Image(); pre.src = nx.site.photo; }   // nạp sẵn ảnh 360° của điểm sau cho máy quay khỏi khựng
    if (s.kind === 'title') {
      // Cảnh mở đầu: ghép ảnh các điểm dừng thành dải chéo, trượt vào lần lượt, kèm ánh nắng quét qua
      const pics = await collage(4);
      frame.innerHTML = pics +
        '<div class="tv-glow"></div><div class="tv-title"><img src="assets/thuong-hieu/logo-96.png" alt="" width="64" height="67"><small>Heritage Go · Hành trình xanh</small>' +
        '<h3>' + esc(tour.name) + '</h3><p>' + window.Eco.durOf(tour) + ' · ' + (scenes.length - 2) + ' điểm dừng</p><p class="tv-tagline">' + esc(tour.tagline) + '</p></div>';
    } else if (s.kind === 'stop') {
      const img = await window.EcoImg(s.site, 960, 540);
      const leg = s.leg ? '<span class="tv-leg">↳ ' + esc(s.leg.label) + (s.leg.km ? ' · ' + s.leg.km + ' km' : '') + '</span>' : '';
      // ảnh tĩnh chuyển động (zoom vào, zoom ra, lướt trái, lướt phải) nằm dưới; có ảnh 360° thì máy quay lia trong ảnh 360° phủ lên trên. Thêm ánh nắng quét, bụi sáng bay, góc tối nhẹ
      const next = scenes[i + 1] && scenes[i + 1].kind === 'stop' ? scenes[i + 1] : null;
      const nextImg = next ? await window.EcoImg(next.site, 360, 202) : '';
      const rest = Math.max(0, s.start + s.dur - elapsed);   // còn bao lâu nữa hết cảnh (tua giữa chừng cũng đúng)
      const nextHtml = next && nextImg && rest > 1500 ? '<figure class="tv-next" style="--t:' + Math.max(0.4, rest / 1000 - 3.4).toFixed(1) + 's"><img src="' + nextImg + '" alt=""><figcaption>Tiếp theo · ' + esc(next.site.short) + '</figcaption></figure>' : '';
      frame.innerHTML = '<img class="tv-bg ' + FX[i % FX.length] + '" style="animation-duration:' + (s.dur / 1000 + 1).toFixed(1) + 's" src="' + img + '" alt="' + esc(s.site.name) + '">' +
        (s.cam ? '<div class="tv-pano" aria-hidden="true"></div>' : '') +
        '<div class="tv-sweep"></div><div class="tv-dust"><b></b><b></b><b></b><b></b><b></b><b></b></div><div class="tv-vig"></div>' + nextHtml +
        (s.cam ? '<div class="tv-cap" aria-hidden="true"></div>' : '') +
        '<div class="tv-lower"><span class="tv-day">Ngày ' + s.day + '</span>' + leg + '<h4>' + esc(s.site.name) + '</h4><p>' + esc(s.site.blurb) + '</p></div>' +
        routeStrip(i);
    } else if (s.kind === 'video') {
      frame.innerHTML = '<video class="tv-media" playsinline preload="auto" poster="' + esc(tour.video.poster || '') + '" src="' + esc(tour.video.src) + '"></video>';
    } else {
      const q = s.q, share = q.total ? Math.round(100 * q.localMoney / q.total) : 0;
      frame.innerHTML = '<div class="tv-end">' + (await collage(6, 'tv-collage-end')) + '<h3>Kết thúc hành trình «' + esc(tour.name) + '»</h3>' +
        '<ul><li><b>' + q.km.toLocaleString('vi-VN') + ' km</b><span>quãng đường</span></li>' +
        (q.km > 0 ? '<li><b>≈ ' + q.co2Saved.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' kg</b><span>CO₂ ước tính thấp hơn đi ô tô riêng, mỗi người</span></li>' : '') +
        '<li><b>≈ ' + share + '%</b><span>tiền về cơ sở địa phương</span></li></ul>' +
        '<p class="tv-note">' + (q.real ? 'Giá thật lấy từ phiếu ghi giá của cơ sở, các dòng còn lại là giá minh hoạ; CO₂ theo hệ số DESNZ (Anh) 2026.' : 'Số ước tính theo phương án Xanh nhất, hệ số DESNZ (Anh) 2026; quãng đường và giá là số minh hoạ của bản demo.') + '</p>' +
        '<button class="btn btn-primary" type="button" data-book>Đặt tour này</button></div>' + routeStrip(scenes.length);
    }
    if (tok !== showTok) return;   // trong lúc chờ ảnh đã chuyển sang cảnh khác (tua nhanh): bỏ khung này
    stage.appendChild(frame);
    curFrame = frame;
    requestAnimationFrame(() => frame.classList.add('in'));
    olds.filter((f) => f !== frame).forEach((old) => {
      old._gone = true;
      if (trn) old.className = 'tv-frame tr-' + trn + ' out'; else old.classList.add('out');
      setTimeout(() => dropFrame(old), trn ? 1400 : 900);
    });
    if (trn && (trn === 'quet' || trn === 'lui' || trn === 'mat')) {          // vệt sáng, quầng sáng hoặc vòng sáng chạy cùng chuyển cảnh
      const fx = document.createElement('div');
      fx.className = 'tv-fx tv-fx-' + trn;
      stage.appendChild(fx);
      setTimeout(() => fx.remove(), 1400);
    }
    if (s.kind === 'stop' && s.cam) startPano(frame, s);
    if (s.kind === 'video') {
      vid = frame.querySelector('video');
      vid.addEventListener('loadedmetadata', () => { const off = (elapsed - s.start) / 1000; if (off > 0.3 && off < vid.duration - 0.3) vid.currentTime = off; }, { once: true });
      vid.addEventListener('ended', () => { elapsed = Math.max(elapsed, s.start + s.dur); });
      vid.addEventListener('error', () => {
        const stg = $('#tv-stage');
        if (stg && !stg.querySelector('.tv-vid-err')) stg.insertAdjacentHTML('beforeend', '<p class="tv-vid-err">Chưa phát được video này (mạng chậm hoặc trình duyệt không hỗ trợ). Bạn tải lại trang rồi thử lại nhé.</p>');
        pause();
      });
      if (playing) vid.play().then(() => duck(true)).catch(blocked);
    } else vid = null;
  }

  function sceneAt(t) { for (let i = scenes.length - 1; i >= 0; i--) if (t >= scenes[i].start) return i; return 0; }

  function tick(now) {
    if (!playing) return;
    const s0 = scenes[cur];
    if (s0 && s0.kind === 'video' && vid && !vid.paused && !vid.ended) elapsed = s0.start + vid.currentTime * 1000;   // đồng hồ theo video (đang nạp thì đứng)
    else elapsed += now - last;
    last = now;
    if (elapsed >= total) { elapsed = total; playing = false; if (vid) vid.pause(); duck(false); ui(); return; }
    const i = sceneAt(elapsed);
    if (i !== cur) show(i);
    voiceDue();
    ui();
    raf = setTimeout(() => tick(performance.now()), 60);
  }

  function ui() {
    const f = $('#tv-fill'), tm = $('#tv-time'), b = $('#tv-play'), big = $('#tv-big');
    if (f) f.style.width = (total ? 100 * elapsed / total : 0).toFixed(2) + '%';
    if (tm) tm.textContent = Math.floor(elapsed / 1000) + ' / ' + Math.round(total / 1000) + ' giây';
    if (b) { b.textContent = playing ? '❚❚' : '▶'; b.setAttribute('aria-label', playing ? 'Tạm dừng video' : 'Phát video'); }
    if (big) big.hidden = playing;
    const st = $('#tv-stage');
    if (st) st.classList.toggle('paused', !playing);
  }

  function play() {
    if (!scenes.length) return;
    if (elapsed >= total) { elapsed = 0; cur = -1; resetVoice(); }
    playing = true; last = performance.now();
    if (cur < 0) show(sceneAt(elapsed));
    const i = sceneAt(elapsed);
    if (scenes[i].kind === 'video') { if (vid) vid.play().then(() => duck(true)).catch(blocked); }
    else resumeVoice(i);
    clearTimeout(raf); raf = setTimeout(() => tick(performance.now()), 60);
    cancelAnimationFrame(camRaf); camRaf = requestAnimationFrame(camLoop);
    ui();
  }
  function pause() {
    playing = false; clearTimeout(raf);
    cancelAnimationFrame(camRaf); camRaf = 0;
    audio.pause();
    if (vid) vid.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    duck(false);
    applyCam();
    ui();
  }
  function clearStage() {
    const st = $('#tv-stage');
    if (st) { st.querySelectorAll('.tv-frame').forEach(dropFrame); st.querySelectorAll('.tv-vid-err').forEach((x) => x.remove()); }
    curFrame = null; vid = null; showTok++;
  }

  window.TourVideo = {
    load(t, q, autoplay) {
      pause();
      build(t, q);
      elapsed = 0; cur = -1; resetVoice();
      clearStage();
      show(0);        // chỉ dựng khung hình đầu; lời bình chỉ chạy khi bấm phát
      ui();
      if (autoplay) play();
    },
    pause
  };

  /* tua tới elapsed (mili giây): dựng lại cảnh đó, tiếng và máy quay nhảy theo */
  function seek(ms) {
    elapsed = Math.max(0, Math.min(total - 1, ms));
    const i = sceneAt(elapsed), s = scenes[i];
    hush(); resetVoice();
    if (s.kind === 'video' && cur === i && vid) vid.currentTime = (elapsed - s.start) / 1000;
    else { if (vid) vid.pause(); show(i); }
    last = performance.now();
    if (playing) { if (s.kind === 'video') { if (vid) vid.play().then(() => duck(true)).catch(blocked); } else voiceDue(); }
    applyCam(); ui();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const b = $('#tv-play');
    if (!b) return;
    b.addEventListener('click', () => (playing ? pause() : play()));
    $('#tv-big').addEventListener('click', play);
    const fxb = $('#tv-fxbtn'), stg = $('#tv-stage');
    const syncFx = () => {
      stg.classList.toggle('calm', calm);
      if (fxb) { fxb.setAttribute('aria-pressed', String(!calm)); fxb.setAttribute('aria-label', calm ? 'Hiệu ứng chuyển cảnh và lia máy: đang tắt, bấm để bật' : 'Hiệu ứng chuyển cảnh và lia máy: đang bật, bấm để tắt'); }
    };
    syncFx();
    if (fxb) fxb.addEventListener('click', () => { calm = !calm; try { localStorage.setItem('eco-tv-calm', calm ? '1' : '0'); } catch (e) { /* bỏ qua */ } syncFx(); applyCam(); });
    $('#tv-replay').addEventListener('click', () => { pause(); elapsed = 0; cur = -1; resetVoice(); clearStage(); show(0); play(); });
    $('#tv-prog').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      seek(total * (e.clientX - r.left) / r.width);
    });
    // bấm vào màn hình video: đang chạy thì dừng (lời bình dừng theo), đang dừng thì chạy tiếp
    $('#tv-stage').addEventListener('click', (e) => {
      if (e.target.closest('[data-book], #tv-big')) return;
      if (playing) pause(); else play();
    });
    document.addEventListener('eco:page', (e) => { if (e.detail !== 'eco-score-tour') pause(); });
    document.addEventListener('eco:tab', (e) => { if (e.detail !== 'est-chon') pause(); });   // sang mục Làng nghề hoặc Homestay: dừng video và lời bình
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing && tour && tour.video) pause(); });
  });
})();
