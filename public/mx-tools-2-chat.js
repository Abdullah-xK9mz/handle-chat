/* Message tools engine, part 2 of 3: chat, composer, message tools and writing helpers. */
window.__mx && window.__mx.module('media', function (MX) {
  var h = MX.h, T = MX.T;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------- photo editor ---------- */
  var FILTERS = [['none', T('بدون', 'None'), 'none'], ['gray', T('أبيض وأسود', 'B&W'), 'grayscale(1)'], ['sepia', T('سيبيا', 'Sepia'), 'sepia(.9)'], ['warm', T('دافئ', 'Warm'), 'saturate(1.4) sepia(.25) hue-rotate(-10deg)'], ['cool', T('بارد', 'Cool'), 'saturate(1.2) hue-rotate(15deg)'], ['bright', T('مضيء', 'Bright'), 'brightness(1.25) contrast(1.05)'], ['contrast', T('تباين', 'Contrast'), 'contrast(1.4)'], ['blur', T('تغبيش', 'Blur'), 'blur(3px)'], ['invert', T('معكوس', 'Invert'), 'invert(1)']];
  function photo(file0) {
    var st = { img: null, filter: 'none', rot: 0, flip: false, max: 1280, top: '', bottom: '' }, cv = h('canvas', { style: 'width:100%;height:auto;border-radius:12px;background:var(--muted,#2a2926);max-height:50dvh;object-fit:contain' });
    var fin = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function () { load(fin.files[0]); } });
    function load(f) { if (!f) return; var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { st.img = im; paint(); }; im.src = u; }
    function paint() {
      if (!st.img) { cv.width = 600; cv.height = 300; var x0 = cv.getContext('2d'); x0.fillStyle = '#888'; x0.font = '28px sans-serif'; x0.textAlign = 'center'; x0.fillText(T('اختار صورة', 'Choose a photo'), 300, 150); return; }
      var im = st.img, s = Math.min(1, st.max / Math.max(im.width, im.height)), w = Math.round(im.width * s), hh = Math.round(im.height * s), sw = st.rot % 180 ? hh : w, sh = st.rot % 180 ? w : hh;
      cv.width = sw; cv.height = sh; var x = cv.getContext('2d'); x.save(); x.translate(sw / 2, sh / 2); x.rotate(st.rot * Math.PI / 180); if (st.flip) x.scale(-1, 1);
      x.filter = FILTERS.filter(function (f) { return f[0] === st.filter; })[0][2]; x.drawImage(im, -w / 2, -hh / 2, w, hh); x.restore(); x.filter = 'none';
      var fs = Math.round(sw / 10); x.font = '900 ' + fs + 'px Impact, Tahoma, Arial, sans-serif'; x.textAlign = 'center'; x.lineWidth = fs / 7; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.lineJoin = 'round';
      if (st.top) { x.textBaseline = 'top'; x.strokeText(st.top, sw / 2, fs * .3, sw * .94); x.fillText(st.top, sw / 2, fs * .3, sw * .94); }
      if (st.bottom) { x.textBaseline = 'bottom'; x.strokeText(st.bottom, sw / 2, sh - fs * .3, sw * .94); x.fillText(st.bottom, sw / 2, sh - fs * .3, sw * .94); }
    }
    MX._photoState = st;
    function blob(type) { if (!st.img) { MX.toast(T('اختار صورة الأول', 'Choose a photo first')); return Promise.resolve(null); } return MX.canvasBlob(cv, type || 'image/jpeg', .9); }
    var fr = h('div', { class: 'mx-row' }, FILTERS.map(function (f) { return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { st.filter = f[0]; paint(); } }, f[1]); }));
    var sz = h('select', { class: 'mx-in', onchange: function (e) { st.max = +e.target.value; paint(); } }, [[640, T('صغيرة 640', 'Small 640')], [1280, T('متوسطة 1280', 'Medium 1280')], [1920, T('كبيرة 1920', 'Large 1920')]].map(function (o) { return h('option', { value: o[0], selected: o[0] === 1280 }, o[1]); }));
    var top = h('input', { class: 'mx-in', placeholder: T('كلام فوق', 'Top text'), oninput: function (e) { st.top = e.target.value; paint(); } }), bot = h('input', { class: 'mx-in', placeholder: T('كلام تحت', 'Bottom text'), oninput: function (e) { st.bottom = e.target.value; paint(); } });
    MX.modal(T('محرر الصور', 'Photo editor'), h('div', { class: 'mx-card-b' }, fin, cv,
      h('div', { class: 'mx-row' }, MX.btn(T('اختار صورة', 'Choose photo'), function () { fin.click(); }, 'pri'), MX.btn('⟳ 90°', function () { st.rot = (st.rot + 90) % 360; paint(); }), MX.btn(T('قلب', 'Flip'), function () { st.flip = !st.flip; paint(); }), sz),
      fr, h('div', { class: 'mx-row' }, top, bot),
      h('div', { class: 'mx-row' }, MX.btn(T('نزّل', 'Download'), function () { blob().then(function (b) { if (b) MX.download(b, 'photo.jpg'); }); }), MX.btn(T('ابعتها كصورة', 'Send as photo'), function () { blob().then(function (b) { if (b && MX.sendFile(new File([b], 'photo.jpg', { type: 'image/jpeg' }), 'media')) MX.toast(T('كمّل في شاشة الصورة', 'Finish in the photo dialog')); }); }, 'pri'))), { wide: true });
    paint(); if (file0) load(file0);
  }
  MX.photoEditor = photo;
  MX.addTool({ id: 'photo', group: 'tools', icon: '📷', ar: 'محرر صور: فلاتر، تدوير، تصغير، ميم', en: 'Photo editor: filters, rotate, resize, meme text', run: function () { photo(); } });
  MX.feature('photo', 'محرر صور: 9 فلاتر، تدوير، قلب، تصغير الحجم، كلام فوق وتحت للميمز، تنزيل أو إرسال كصورة', 'Photo editor: 9 filters, rotate, flip, resize, top/bottom meme text, download or send as photo');

  /* ---------- chat snapshot image ---------- */
  function snap() {
    var lis = MX.$$('[role=log] ol > li[id^=message-]'); if (!lis.length) return MX.toast(T('افتح محادثة الأول', 'Open a chat first'));
    var n = h('input', { type: 'range', min: 1, max: Math.min(30, lis.length), value: Math.min(8, lis.length), style: 'flex:1' }), nl = h('b', null, String(Math.min(8, lis.length))), hide = h('input', { type: 'checkbox' });
    var cv = h('canvas', { style: 'width:100%;height:auto;border-radius:12px;max-height:55dvh;object-fit:contain' });
    function rows() { return lis.slice(-n.value).map(function (li) { var t = li.querySelector('.chat-message-text'); return { mine: /justify-end/.test(li.className), text: t ? t.textContent.trim() : T('[وسائط]', '[media]') }; }); }
    function paint() {
      nl.textContent = n.value; var R = rows(), W = 900, pad = 36, maxW = 640, f = '32px Tahoma, Arial, sans-serif', y = pad, boxes = [], c0 = document.createElement('canvas').getContext('2d'); c0.font = f;
      R.forEach(function (r) { var lines = [], cur = ''; r.text.split('\n').forEach(function (p) { cur = ''; p.split(' ').forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (c0.measureText(t).width > maxW - 40 && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); }); var bw = Math.min(maxW, Math.max.apply(null, lines.map(function (l) { return c0.measureText(l).width; })) + 40), bh = lines.length * 44 + 28; boxes.push({ r: r, lines: lines, bw: bw, bh: bh, y: y }); y += bh + 18; });
      var title = hide.checked ? '' : MX.chatName(); var top = title ? 70 : 0; cv.width = W; cv.height = y + pad + top; var x = cv.getContext('2d');
      x.fillStyle = '#0f1115'; x.fillRect(0, 0, W, cv.height); x.font = f;
      if (title) { x.fillStyle = '#d4a84b'; x.font = '700 34px Tahoma, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(title, W / 2, 52); x.font = f; }
      boxes.forEach(function (b) { var bx = b.r.mine ? W - pad - b.bw : pad, by = b.y + top; x.fillStyle = b.r.mine ? '#7a5c14' : '#262b33'; x.beginPath(); if (x.roundRect) x.roundRect(bx, by, b.bw, b.bh, 22); else x.rect(bx, by, b.bw, b.bh); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
        var rtl = /[\u0600-\u06FF]/.test(b.r.text); x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; b.lines.forEach(function (l, i) { x.fillText(l, rtl ? bx + b.bw - 20 : bx + 20, by + 44 + i * 44 - 6); }); });
    }
    n.oninput = paint; hide.onchange = paint;
    MX.modal(T('صورة من المحادثة', 'Chat snapshot'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-lbl' }, T('بتحوّل آخر رسايل لصورة تتشارك. النص بس، والوسائط بتظهر [وسائط].', 'Turns the latest messages into a shareable image. Text only; media shows as [media].')),
      h('div', { class: 'mx-row' }, h('span', null, T('عدد الرسايل', 'Messages')), n, nl), h('label', { class: 'mx-row' }, hide, T('اخفي اسم المحادثة', 'Hide chat name')), cv,
      h('div', { class: 'mx-row' }, MX.btn(T('نزّل PNG', 'Download PNG'), function () { MX.canvasBlob(cv).then(function (b) { MX.download(b, 'chat.png'); }); }), MX.btn(T('انسخ كصورة', 'Copy image'), function () { MX.canvasBlob(cv).then(function (b) { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { MX.toast(T('اتنسخت', 'Copied')); }); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }); })))); paint();
  }
  MX.addTool({ id: 'snap', group: 'chat', icon: '📸', ar: 'صورة من المحادثة (لقطة)', en: 'Chat snapshot image', run: snap });
  MX.feature('snap', 'لقطة محادثة كصورة PNG (آخر 1 لـ 30 رسالة) مع إخفاء الاسم', 'Chat snapshot as a PNG image (last 1 to 30 messages) with optional name hiding');

  /* ---------- event countdowns ---------- */
  function events() {
    var body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('عدّاد الأحداث', 'Event countdowns'), body);
    function days(d) { var a = new Date(d + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((a - n) / 86400000); }
    function render() {
      var l = MX.get('events', []).sort(function (a, b) { return a.d < b.d ? -1 : 1; }); body.innerHTML = '';
      var nm = h('input', { class: 'mx-in', placeholder: T('اسم الحدث (عيد ميلاد، امتحان…)', 'Event name (birthday, exam…)'), style: 'flex:1;min-width:120px' }), dt = h('input', { class: 'mx-in', type: 'date' });
      body.append(h('div', { class: 'mx-row' }, nm, dt, MX.btn(T('إضافة', 'Add'), function () { if (!nm.value.trim() || !dt.value) return MX.toast(T('اكتب الاسم والتاريخ', 'Add a name and a date')); var a = MX.get('events', []); a.push({ id: uid(), n: nm.value.trim(), d: dt.value }); MX.set('events', a); render(); }, 'pri')));
      if (!l.length) body.append(h('div', { class: 'mx-lbl' }, T('مفيش أحداث', 'No events')));
      l.forEach(function (e) { var n = days(e.d), txt = n === 0 ? T('النهاردة!', 'Today!') : n > 0 ? T('فاضل ' + n + ' يوم', n + ' days left') : T('عدّى ' + (-n) + ' يوم', (-n) + ' days ago');
        body.append(h('div', { class: 'mx-row', style: 'justify-content:space-between;border:1px solid var(--border,#444);border-radius:12px;padding:8px 10px' }, h('div', { style: 'min-width:0;flex:1' }, h('b', null, e.n), h('div', { class: 'mx-lbl' }, e.d + ' · ' + txt)), MX.btn(T('أدخل', 'Insert'), function () { MX.insert(e.n + ': ' + txt); }, 'sm'), MX.btn('✕', function () { MX.set('events', MX.get('events', []).filter(function (y) { return y.id !== e.id; })); render(); }, 'sm'))); });
    }
    render();
  }
  MX.eventDays = function (d) { var a = new Date(d + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((a - n) / 86400000); };
  MX.addTool({ id: 'events', group: 'prod', icon: '🎂', ar: 'عدّاد الأحداث (أعياد ميلاد، امتحانات)', en: 'Event countdowns', run: events });
  MX.feature('events', 'عدّاد أيام لأحداثك (عيد ميلاد، امتحان، سفر) وإدخاله في الرسالة', 'Day countdowns for your events (birthday, exam, trip) with insert into message');

  /* ---------- bill split ---------- */
  function bill() {
    var tot = h('input', { class: 'mx-in', type: 'number', min: 0, placeholder: T('إجمالي الحساب', 'Bill total'), style: 'width:140px' }), ppl = h('input', { class: 'mx-in', type: 'number', min: 1, value: 2, style: 'width:80px' }), tip = h('input', { class: 'mx-in', type: 'number', min: 0, value: 0, style: 'width:80px' }), out = h('div', { style: 'font-size:20px;text-align:center' });
    function calc() { var t = +tot.value || 0, n = Math.max(1, Math.floor(+ppl.value || 1)), p = +tip.value || 0, all = t * (1 + p / 100); out.textContent = t ? T('الكل ' + all.toFixed(2) + ' · على الفرد ' + (all / n).toFixed(2), 'Total ' + all.toFixed(2) + ' · each ' + (all / n).toFixed(2)) : '—'; }
    [tot, ppl, tip].forEach(function (e) { e.oninput = calc; }); calc(); MX._billCalc = calc;
    MX.modal(T('قسّم الحساب', 'Split the bill'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, tot), h('div', { class: 'mx-row' }, h('span', null, T('عدد الأفراد', 'People')), ppl, h('span', null, T('بقشيش %', 'Tip %')), tip), out, MX.btn(T('حط النتيجة في الرسالة', 'Put result in message'), function () { if (out.textContent !== '—') MX.insert(out.textContent); }, 'pri')));
  }
  MX.addTool({ id: 'bill', group: 'tools', icon: '🧾', ar: 'قسّم الحساب', en: 'Split the bill', run: bill });
  MX.feature('bill', 'تقسيم الحساب على الأفراد مع بقشيش', 'Bill splitter with tip');

  /* ---------- currency converter (live rates) ---------- */
  var CUR = ['EGP', 'USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD', 'QAR', 'TRY', 'JPY'];
  function currency() {
    var amt = h('input', { class: 'mx-in', type: 'number', value: 100, style: 'width:110px' }), fa = h('select', { class: 'mx-in' }, CUR.map(function (c) { return h('option', { value: c, selected: c === 'USD' }, c); })), fb = h('select', { class: 'mx-in' }, CUR.map(function (c) { return h('option', { value: c, selected: c === 'EGP' }, c); })), out = h('div', { style: 'font-size:20px;text-align:center;direction:ltr' }, '…'), src = h('div', { class: 'mx-lbl' }), rates = null;
    function calc() { if (!rates) return; var a = +amt.value, r = rates[fb.value] / rates[fa.value]; out.textContent = isFinite(r) ? a + ' ' + fa.value + ' = ' + (Math.round(a * r * 100) / 100) + ' ' + fb.value : '—'; }
    [amt, fa, fb].forEach(function (e) { e.oninput = calc; e.onchange = calc; });
    fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); }).then(function (j) { if (!j.rates) throw 0; rates = j.rates; src.textContent = T('أسعار من open.er-api.com · آخر تحديث: ', 'Rates from open.er-api.com · updated: ') + (j.time_last_update_utc || '').slice(0, 16); calc(); }).catch(function () { out.textContent = T('معرفتش أجيب الأسعار. اتأكد من الإنترنت.', 'Could not load rates. Check your connection.'); });
    MX.modal(T('محوّل العملات', 'Currency converter'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, amt, fa, h('span', null, '→'), fb), out, src, MX.btn(T('حط النتيجة في الرسالة', 'Put result in message'), function () { if (rates) MX.insert(out.textContent); }, 'pri'), h('div', { class: 'mx-lbl' }, T('أسعار تقريبية للمعلومة، مش أسعار بنك.', 'Indicative rates, not bank rates.'))));
  }
  MX.addTool({ id: 'currency', group: 'tools', icon: '💱', ar: 'محوّل العملات (أسعار مباشرة)', en: 'Currency converter (live rates)', run: currency });
  MX.feature('currency', 'محوّل عملات بأسعار مباشرة (جنيه، دولار، يورو، ريال، درهم…)', 'Currency converter with live rates (EGP, USD, EUR, SAR, AED…)');
});
window.__mx && window.__mx.module('calc', function (MX) {
  var h = MX.h, T = MX.T;
  MX._mini = {};
  /* generic mini-tool: fields -> live output, with copy + insert-into-chat */
  function mini(o) {
    MX._mini[o.id] = o;
    function open() {
      var ins = [], out = h('textarea', { class: 'mx-in', readonly: true, rows: o.rows || 4, style: 'width:100%;font-family:inherit' });
      function run() { var v = ins.map(function (i) { return i.value; }), r; try { r = o.fn.apply(null, v); } catch (e) { r = T('خطأ: ', 'Error: ') + e.message; } out.value = r == null ? '' : String(r); }
      var fields = o.fields.map(function (f, i) {
        var el = f.type === 'area' ? h('textarea', { class: 'mx-in', rows: 3, style: 'width:100%' }) : f.type === 'select' ? h('select', { class: 'mx-in' }, f.opts.map(function (p) { return h('option', { value: p[0] }, p[1]); })) : h('input', { class: 'mx-in', type: f.type || 'text', style: 'width:100%' });
        if (f.def !== undefined) el.value = f.def; if (f.ph) el.placeholder = f.ph; el.oninput = run; el.onchange = run; ins.push(el);
        return h('label', { class: 'mx-lbl' }, f.label, el);
      });
      MX.modal(o.title, h('div', { class: 'mx-card-b' }, fields, h('div', { class: 'mx-lbl' }, T('النتيجة', 'Result')), out,
        h('div', { class: 'mx-row' }, MX.btn(T('انسخ', 'Copy'), function () { try { navigator.clipboard.writeText(out.value); MX.toast(T('اتنسخ', 'Copied')); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }), MX.btn(T('حطها في الرسالة', 'Insert in message'), function () { MX.insert(out.value); MX.toast(T('اتضافت', 'Inserted')); }, 'pri'))));
      run();
    }
    MX.addTool({ id: o.id, group: o.group || 'tools', icon: o.icon, ar: o.ar, en: o.en, run: open });
    MX.feature(o.id, o.ar, o.en);
  }
  MX.mini = mini; MX.rd = null;
  var F = function (ar, en, type, def, extra) { var r = { label: T(ar, en), type: type, def: def }; for (var k in (extra || {})) r[k] = extra[k]; return r; };
  function rd(v) { return Math.round(v * 1e6) / 1e6; }
  MX.rd = rd;
  function n(x) { var v = parseFloat(x); if (isNaN(v)) throw new Error(T('ادخل رقم', 'Enter a number')); return v; }

  MX.F = F; MX.num = n;
  mini({ id: 'b64', icon: '🔐', title: T('Base64 وروابط', 'Base64 and URL encode'), ar: 'تشفير وفك Base64 والروابط', en: 'Base64 and URL encode/decode',
    fields: [F('النص', 'Text', 'area', 'مرحبا'), F('العملية', 'Operation', 'select', 'b64e', { opts: [['b64e', T('Base64 تشفير', 'Base64 encode')], ['b64d', T('Base64 فك', 'Base64 decode')], ['ue', T('رابط تشفير', 'URL encode')], ['ud', T('رابط فك', 'URL decode')]] })],
    fn: function (t, op) { if (op === 'b64e') return btoa(unescape(encodeURIComponent(t))); if (op === 'b64d') return decodeURIComponent(escape(atob(t.trim()))); if (op === 'ue') return encodeURIComponent(t); return decodeURIComponent(t); } });

  mini({ id: 'json', icon: '🧾', title: T('منسّق JSON', 'JSON formatter'), ar: 'تنسيق والتحقق من JSON', en: 'JSON format and validate', rows: 8,
    fields: [F('JSON', 'JSON', 'area', '{"a":1,"b":[1,2]}'), F('الشكل', 'Mode', 'select', 'p', { opts: [['p', T('منسّق', 'Pretty')], ['m', T('مضغوط', 'Minified')]] })],
    fn: function (t, m) { var o = JSON.parse(t); return m === 'p' ? JSON.stringify(o, null, 2) : JSON.stringify(o); } });

  mini({ id: 'color', icon: '🎨', title: T('محوّل الألوان', 'Color converter'), ar: 'محوّل ألوان HEX وRGB وHSL', en: 'Color converter HEX / RGB / HSL',
    fields: [F('اللون', 'Color', 'color', '#d4a84b')],
    fn: function (hex) { var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16), R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, s = 0, hh = 0, d = mx - mn;
      if (d) { s = d / (1 - Math.abs(2 * l - 1)); hh = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; hh = Math.round(hh * 60); if (hh < 0) hh += 360; }
      return hex.toUpperCase() + '\nrgb(' + r + ', ' + g + ', ' + b + ')\nhsl(' + hh + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)'; } });

  mini({ id: 'uuid', icon: '🆔', title: T('مولّد معرفات', 'UUID and random ID'), ar: 'مولّد UUID وأرقام عشوائية', en: 'UUID and random number generator',
    fields: [F('عدد', 'Count', 'number', 3), F('نوع', 'Type', 'select', 'u', { opts: [['u', 'UUID'], ['n6', T('رقم 6 خانات', '6-digit code')], ['hex', 'Hex 16']] })],
    fn: function (c, t) { c = Math.min(20, Math.max(1, n(c))); var o = []; for (var i = 0; i < c; i++) { if (t === 'u') o.push(crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (k) { var r = Math.random() * 16 | 0; return (k === 'x' ? r : r & 3 | 8).toString(16); })); else if (t === 'n6') o.push(String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000)); else o.push(Array.from(crypto.getRandomValues(new Uint8Array(8))).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('')); } return o.join('\n'); } });

  mini({ id: 'age', icon: '🎂', title: T('حاسبة العمر', 'Age calculator'), ar: 'حاسبة العمر والأيام لعيد الميلاد', en: 'Age calculator and days to birthday',
    fields: [F('تاريخ الميلاد', 'Birth date', 'date', '2000-05-04')],
    fn: function (d) { var b = new Date(d), t = new Date(); if (isNaN(b)) throw new Error(T('تاريخ غلط', 'Bad date')); var y = t.getFullYear() - b.getFullYear(), m = t.getMonth() - b.getMonth(), dd = t.getDate() - b.getDate(); if (dd < 0) { m--; dd += new Date(t.getFullYear(), t.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
      var nx = new Date(t.getFullYear(), b.getMonth(), b.getDate()); if (nx < new Date(t.getFullYear(), t.getMonth(), t.getDate())) nx.setFullYear(t.getFullYear() + 1); var left = Math.round((nx - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5), days = Math.floor((t - b) / 864e5);
      return T(y + ' سنة و' + m + ' شهر و' + dd + ' يوم\nعدّى ' + days + ' يوم\nفاضل ' + left + ' يوم على عيد الميلاد', y + ' years, ' + m + ' months, ' + dd + ' days\n' + days + ' days lived\n' + left + ' days to next birthday'); } });

  mini({ id: 'datediff', icon: '📆', title: T('الفرق بين تاريخين', 'Date difference'), ar: 'الفرق بين تاريخين وإضافة أيام', en: 'Date difference and add days',
    fields: [F('من', 'From', 'date', '2026-12-03'), F('إلى', 'To', 'date', '2027-01-01'), F('أضف أيام لتاريخ "من"', 'Add days to "From"', 'number', 30)],
    fn: function (a, b, add) { var A = new Date(a), B = new Date(b); if (isNaN(A) || isNaN(B)) throw new Error(T('تاريخ غلط', 'Bad date')); var d = Math.round((B - A) / 864e5), x = new Date(A); x.setDate(x.getDate() + (parseInt(add) || 0));
      return T('الفرق: ' + d + ' يوم (' + (d / 7).toFixed(1) + ' أسبوع)\nبعد ' + (parseInt(add) || 0) + ' يوم: ' + x.toISOString().slice(0, 10), 'Difference: ' + d + ' days (' + (d / 7).toFixed(1) + ' weeks)\nAfter ' + (parseInt(add) || 0) + ' days: ' + x.toISOString().slice(0, 10)); } });

  mini({ id: 'bmi', icon: '⚖️', title: T('حاسبة BMI', 'BMI calculator'), ar: 'حاسبة كتلة الجسم BMI', en: 'BMI calculator',
    fields: [F('الوزن كجم', 'Weight kg', 'number', 70), F('الطول سم', 'Height cm', 'number', 175)],
    fn: function (w, hh) { w = n(w); hh = n(hh) / 100; var b = w / (hh * hh), c = b < 18.5 ? T('نحافة', 'Underweight') : b < 25 ? T('طبيعي', 'Normal') : b < 30 ? T('وزن زايد', 'Overweight') : T('سمنة', 'Obese'); return b.toFixed(1) + ' : ' + c; } });

  mini({ id: 'percent', icon: '％', title: T('حاسبة النسبة', 'Percentage calculator'), ar: 'حاسبة النسبة المئوية والخصم', en: 'Percentage and discount calculator',
    fields: [F('الرقم', 'Number', 'number', 200), F('النسبة %', 'Percent %', 'number', 15)],
    fn: function (a, p) { a = n(a); p = n(p); return T(p + '% من ' + a + ' = ' + rd(a * p / 100) + '\nبعد خصم ' + p + '%: ' + rd(a * (1 - p / 100)) + '\nبعد زيادة ' + p + '%: ' + rd(a * (1 + p / 100)), p + '% of ' + a + ' = ' + rd(a * p / 100) + '\nAfter ' + p + '% off: ' + rd(a * (1 - p / 100)) + '\nAfter ' + p + '% increase: ' + rd(a * (1 + p / 100))); } });

  var MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' }, RM = {}; Object.keys(MORSE).forEach(function (k) { RM[MORSE[k]] = k; });
  mini({ id: 'morse', icon: '📡', title: T('كود مورس', 'Morse code'), ar: 'كود مورس: تشفير وفك', en: 'Morse code encode/decode',
    fields: [F('النص (إنجليزي) أو مورس', 'Text (English) or Morse', 'area', 'sos hello')],
    fn: function (t) { t = t.trim(); if (/^[.\-\/\s]+$/.test(t)) return t.split(/\s*\/\s*/).map(function (w) { return w.split(/\s+/).map(function (c) { return RM[c] || '?'; }).join(''); }).join(' '); return t.toLowerCase().split(/\s+/).map(function (w) { return w.split('').map(function (c) { return MORSE[c] || ''; }).filter(Boolean).join(' '); }).join(' / '); } });

  mini({ id: 'caesar', icon: '🗝️', title: T('شفرة قيصر', 'Caesar cipher'), ar: 'شفرة قيصر بإزاحة', en: 'Caesar cipher with shift',
    fields: [F('النص', 'Text', 'area', 'Hello World'), F('الإزاحة', 'Shift', 'number', 3)],
    fn: function (t, s) { s = ((parseInt(s) || 0) % 26 + 26) % 26; return t.replace(/[a-z]/gi, function (c) { var b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + s) % 26 + b); }); } });

  mini({ id: 'roman', icon: 'Ⅷ', title: T('أرقام رومانية', 'Roman numerals'), ar: 'تحويل أرقام رومانية وعربية', en: 'Roman numeral converter',
    fields: [F('رقم أو روماني', 'Number or Roman', 'text', '2026')],
    fn: function (t) { t = t.trim().toUpperCase(); var M = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      if (/^\d+$/.test(t)) { var v = +t; if (v < 1 || v > 3999) throw new Error('1-3999'); return M.reduce(function (s, p) { while (v >= p[0]) { s += p[1]; v -= p[0]; } return s; }, ''); }
      if (!/^[MDCLXVI]+$/.test(t)) throw new Error(T('مش صالح', 'Invalid')); var tot = 0; for (var i = 0; i < t.length; i++) { var a = M.filter(function (p) { return p[1] === t[i]; })[0][0], b = t[i + 1] ? M.filter(function (p) { return p[1] === t[i + 1]; })[0][0] : 0; tot += a < b ? -a : a; } return String(tot); } });

  mini({ id: 'digits', icon: '٣', title: T('أرقام عربي وإنجليزي', 'Arabic-Indic digits'), ar: 'تحويل الأرقام بين ١٢٣ و123', en: 'Convert digits between ١٢٣ and 123',
    fields: [F('النص', 'Text', 'area', 'رقمي 0123456789 و ٠١٢٣٤٥٦٧٨٩'), F('إلى', 'To', 'select', 'ar', { opts: [['ar', '١٢٣'], ['en', '123']] })],
    fn: function (t, to) { return to === 'ar' ? t.replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : t.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); } });

  mini({ id: 'bin', icon: '💾', title: T('محوّل الأنظمة العددية', 'Number base converter'), ar: 'تحويل بين ثنائي وعشري وست عشري', en: 'Binary / decimal / hex converter',
    fields: [F('الرقم', 'Number', 'text', '255'), F('من نظام', 'From base', 'select', '10', { opts: [['2', 'Binary 2'], ['8', 'Octal 8'], ['10', 'Decimal 10'], ['16', 'Hex 16']] })],
    fn: function (t, b) { var v = parseInt(t.trim(), +b); if (isNaN(v)) throw new Error(T('رقم غلط', 'Invalid number')); return 'BIN ' + v.toString(2) + '\nOCT ' + v.toString(8) + '\nDEC ' + v.toString(10) + '\nHEX ' + v.toString(16).toUpperCase(); } });

  mini({ id: 'ts', icon: '⏱️', title: T('محوّل التوقيت Unix', 'Unix timestamp'), ar: 'محوّل Unix timestamp لتاريخ', en: 'Unix timestamp converter',
    fields: [F('رقم Unix أو تاريخ', 'Unix number or date', 'text', '1764777600')],
    fn: function (t) { t = t.trim(); var d = /^\d{9,13}$/.test(t) ? new Date(t.length > 11 ? +t : t * 1000) : new Date(t); if (isNaN(d)) throw new Error(T('مش مفهوم', 'Not recognized')); return 'UTC ' + d.toISOString() + '\n' + T('محلي ', 'Local ') + d.toLocaleString() + '\nUnix ' + Math.floor(d / 1000); } });

  mini({ id: 'slug', icon: '🔗', title: T('رابط نظيف Slug', 'Slug maker'), ar: 'تحويل النص لرابط نظيف', en: 'Text to URL slug',
    fields: [F('النص', 'Text', 'text', 'My First Post! 2026')],
    fn: function (t) { return t.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, ''); } });

  mini({ id: 'lorem', icon: '📄', title: T('نص تجريبي', 'Placeholder text'), ar: 'مولّد نص تجريبي عربي وإنجليزي', en: 'Placeholder text generator',
    fields: [F('عدد الجمل', 'Sentences', 'number', 3), F('اللغة', 'Language', 'select', 'ar', { opts: [['ar', 'العربية'], ['en', 'English']] })],
    fn: function (c, l) { c = Math.min(30, Math.max(1, n(c))); var A = ['هذا نص تجريبي', 'يمكن استبداله بأي كلام', 'لتجربة الشكل والمساحة', 'الخط والتباعد مهمين', 'كل شيء جاهز للاختبار', 'نص طويل شوية للتجربة'], E = ['The quick brown fox jumps over the lazy dog.', 'Lorem ipsum dolor sit amet.', 'Sample text for layout testing.', 'Spacing and fonts matter.', 'Everything is ready to test.', 'A slightly longer line of text.'], s = l === 'ar' ? A : E, o = []; for (var i = 0; i < c; i++) o.push(s[i % s.length] + (l === 'ar' ? '.' : '')); return o.join(' '); } });

  /* SHA hash is async: handle separately */
  var hashTool = { id: 'hash', icon: '#️⃣', title: T('بصمة SHA', 'SHA hash'), ar: 'بصمة SHA-256 للنص', en: 'SHA-256 text hash' };
  function sha(t, algo) { return crypto.subtle.digest(algo || 'SHA-256', new TextEncoder().encode(t)).then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  MX.sha = sha;
  MX.addTool({ id: 'hash', group: 'tools', icon: hashTool.icon, ar: hashTool.ar, en: hashTool.en, run: function () {
    var i = h('textarea', { class: 'mx-in', rows: 3, style: 'width:100%' }), a = h('select', { class: 'mx-in' }, ['SHA-256', 'SHA-1', 'SHA-512'].map(function (x) { return h('option', null, x); })), o = h('textarea', { class: 'mx-in', readonly: true, rows: 3, style: 'width:100%' });
    function go() { sha(i.value, a.value).then(function (r) { o.value = r; }); } i.oninput = go; a.onchange = go;
    MX.modal(hashTool.title, h('div', { class: 'mx-card-b' }, i, a, o, h('div', { class: 'mx-row' }, MX.btn(T('انسخ', 'Copy'), function () { navigator.clipboard.writeText(o.value); MX.toast(T('اتنسخ', 'Copied')); })))); go(); } });
  MX.feature('hash', hashTool.ar, hashTool.en);

  /* drawing pad */
  MX.addTool({ id: 'draw', group: 'tools', icon: '✏️', ar: 'لوحة رسم: ارسم ونزّل أو ابعت', en: 'Drawing pad: sketch, download or send', run: function () {
    var cv = h('canvas', { width: 800, height: 520, style: 'width:100%;height:auto;border-radius:12px;background:#fff;touch-action:none;cursor:crosshair' }), x = cv.getContext('2d'), col = h('input', { type: 'color', value: '#111111', class: 'mx-in' }), sz = h('input', { type: 'range', min: 1, max: 40, value: 6 }), er = false, dn = false, lp = null, dots = 0;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 520); x.lineCap = 'round'; x.lineJoin = 'round';
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 800 / r.width, (e.clientY - r.top) * 520 / r.height]; }
    cv.onpointerdown = function (e) { dn = true; lp = pos(e); cv.setPointerCapture(e.pointerId); x.fillStyle = er ? '#fff' : col.value; x.beginPath(); x.arc(lp[0], lp[1], sz.value / 2, 0, 7); x.fill(); dots++; };
    cv.onpointermove = function (e) { if (!dn) return; var p = pos(e); x.strokeStyle = er ? '#fff' : col.value; x.lineWidth = sz.value; x.beginPath(); x.moveTo(lp[0], lp[1]); x.lineTo(p[0], p[1]); x.stroke(); lp = p; dots++; };
    cv.onpointerup = cv.onpointercancel = function () { dn = false; };
    MX._draw = { cv: cv, dots: function () { return dots; } };
    var eb = MX.btn(T('ممحاة', 'Eraser'), function () { er = !er; eb.style.opacity = er ? 1 : .6; }); eb.style.opacity = .6;
    MX.modal(T('لوحة الرسم', 'Drawing pad'), h('div', { class: 'mx-card-b' }, cv, h('div', { class: 'mx-row' }, col, sz, eb, MX.btn(T('امسح الكل', 'Clear'), function () { x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 520); })),
      h('div', { class: 'mx-row' }, MX.btn(T('نزّل PNG', 'Download PNG'), function () { MX.canvasBlob(cv).then(function (b) { MX.download(b, 'drawing.png'); }); }), MX.btn(T('ابعتها كصورة', 'Send as photo'), function () { MX.canvasBlob(cv).then(function (b) { if (MX.sendFile(new File([b], 'drawing.png', { type: 'image/png' }), 'media')) MX.toast(T('كمّل في شاشة الصورة', 'Finish in the photo dialog')); }); }, 'pri'))), { wide: true }); } });
  MX.feature('draw', 'لوحة رسم بالإصبع أو الماوس: لون، حجم، ممحاة، تنزيل أو إرسال كصورة', 'Drawing pad with finger or mouse: color, size, eraser, download or send as photo');

  /* regex tester */
  mini({ id: 'regex', icon: '🔍', title: T('اختبار Regex', 'Regex tester'), ar: 'اختبار التعبيرات النمطية Regex', en: 'Regex tester', rows: 6,
    fields: [F('النمط', 'Pattern', 'text', '\\d+'), F('الأعلام', 'Flags', 'text', 'g'), F('النص', 'Text', 'area', 'room 12, floor 3')],
    fn: function (p, f, t) { var r = new RegExp(p, f), m = t.match(r); if (!m) return T('مفيش تطابق', 'No match'); return T(m.length + ' تطابق:\n', m.length + ' match(es):\n') + m.slice(0, 50).join('\n'); } });

  mini({ id: 'wc', icon: '🔢', title: T('عدّاد كلمات ووقت قراءة', 'Word counter and reading time'), ar: 'عدّاد الكلمات والحروف ووقت القراءة', en: 'Word counter and reading time',
    fields: [F('النص', 'Text', 'area', 'اكتب أو الصق نص هنا للعد')],
    fn: function (t) { var w = (t.trim().match(/\S+/g) || []).length, c = t.length, m = Math.max(1, Math.ceil(w / 200)); return T('كلمات: ' + w + '\nحروف: ' + c + '\nبدون مسافات: ' + t.replace(/\s/g, '').length + '\nجمل: ' + (t.match(/[.!?؟]+/g) || []).length + '\nوقت القراءة: ' + (w ? m : 0) + ' دقيقة', 'Words: ' + w + '\nCharacters: ' + c + '\nNo spaces: ' + t.replace(/\s/g, '').length + '\nSentences: ' + (t.match(/[.!?؟]+/g) || []).length + '\nReading time: ' + (w ? m : 0) + ' min'); } });

  mini({ id: 'loan', icon: '🏦', title: T('حاسبة قسط', 'Loan installment calculator'), ar: 'حاسبة القسط الشهري للقرض', en: 'Monthly loan installment calculator',
    fields: [F('المبلغ', 'Amount', 'number', 100000), F('الفايدة السنوية %', 'Yearly rate %', 'number', 15), F('المدة بالشهور', 'Months', 'number', 36)],
    fn: function (a, r, m) { a = n(a); r = n(r) / 1200; m = n(m); var p = r ? a * r / (1 - Math.pow(1 + r, -m)) : a / m; return T('القسط الشهري: ' + p.toFixed(2) + '\nالإجمالي: ' + (p * m).toFixed(2) + '\nالفايدة: ' + (p * m - a).toFixed(2), 'Monthly: ' + p.toFixed(2) + '\nTotal: ' + (p * m).toFixed(2) + '\nInterest: ' + (p * m - a).toFixed(2)); } });

  mini({ id: 'avg', icon: '📊', title: T('إحصاء أرقام', 'Number statistics'), ar: 'مجموع ومتوسط ووسيط لأرقام', en: 'Sum, average and median of numbers',
    fields: [F('الأرقام (مفصولة بمسافة أو فاصلة)', 'Numbers (space or comma separated)', 'area', '5, 8, 12, 3, 9')],
    fn: function (t) { var a = (t.match(/-?\d+(\.\d+)?/g) || []).map(Number); if (!a.length) throw new Error(T('ادخل أرقام', 'Enter numbers')); var s = a.reduce(function (x, y) { return x + y; }, 0), b = a.slice().sort(function (x, y) { return x - y; }), md = b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; return T('العدد ' + a.length + '\nالمجموع ' + s + '\nالمتوسط ' + (s / a.length).toFixed(2) + '\nالوسيط ' + md + '\nأصغر ' + b[0] + ' وأكبر ' + b[b.length - 1], 'Count ' + a.length + '\nSum ' + s + '\nAverage ' + (s / a.length).toFixed(2) + '\nMedian ' + md + '\nMin ' + b[0] + ' Max ' + b[b.length - 1]); } });

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  mini({ id: 'gcd', icon: '➗', title: T('القاسم والمضاعف المشترك', 'GCD and LCM'), ar: 'القاسم المشترك الأكبر والمضاعف المشترك الأصغر', en: 'GCD and LCM of numbers',
    fields: [F('الأرقام', 'Numbers', 'text', '12, 18, 30')],
    fn: function (t) { var a = (t.match(/\d+/g) || []).map(Number).filter(Boolean); if (a.length < 2) throw new Error(T('ادخل رقمين على الأقل', 'Enter at least two numbers')); var g = a.reduce(gcd), l = a.reduce(function (x, y) { return x / gcd(x, y) * y; }); return 'GCD ' + g + '\nLCM ' + l; } });
  mini({ id: 'prime', icon: '🧮', title: T('الأعداد الأولية', 'Prime check and factors'), ar: 'فحص العدد الأولي وتحليله لعوامل', en: 'Prime check and prime factors',
    fields: [F('العدد', 'Number', 'number', 360)],
    fn: function (v) { var x = Math.floor(n(v)); if (x < 2 || x > 1e12) throw new Error('2 - 1e12'); var f = [], y = x; for (var d = 2; d * d <= y; d++) while (y % d === 0) { f.push(d); y /= d; } if (y > 1) f.push(y); return (f.length === 1 ? T('عدد أولي', 'Prime') : T('مش أولي', 'Not prime')) + '\n' + f.join(' × '); } });
  mini({ id: 'speed', icon: '🚗', title: T('سرعة ومسافة ووقت', 'Speed, distance, time'), ar: 'حاسبة السرعة والمسافة والوقت', en: 'Speed, distance and time calculator',
    fields: [F('المسافة كم', 'Distance km', 'number', 150), F('السرعة كم/س', 'Speed km/h', 'number', 90)],
    fn: function (d, v) { d = n(d); v = n(v); if (!v) throw new Error(T('السرعة صفر', 'Speed is zero')); var m = Math.round(d / v * 60); return T('الوقت: ' + Math.floor(m / 60) + ' ساعة و' + m % 60 + ' دقيقة', 'Time: ' + Math.floor(m / 60) + ' h ' + m % 60 + ' min'); } });
  mini({ id: 'gpa', icon: '🎓', title: T('حاسبة المعدل', 'GPA / average grade'), ar: 'حاسبة المعدل من درجات وساعات', en: 'GPA / weighted grade average',
    fields: [F('الدرجات (درجة:وزن) مثال 90:3, 80:2', 'Grades (grade:weight) e.g. 90:3, 80:2', 'text', '90:3, 80:2, 70:1')],
    fn: function (t) { var p = t.split(/[,،\n]/).map(function (x) { return x.trim().split(':').map(Number); }).filter(function (x) { return x[0] === x[0]; }), w = 0, s = 0; p.forEach(function (x) { var k = x[1] === undefined || isNaN(x[1]) ? 1 : x[1]; s += x[0] * k; w += k; }); if (!w) throw new Error(T('ادخل درجات', 'Enter grades')); return T('المعدل: ', 'Average: ') + (s / w).toFixed(2); } });
  mini({ id: 'fuel', icon: '⛽', title: T('استهلاك البنزين', 'Fuel cost'), ar: 'تكلفة البنزين لرحلة', en: 'Trip fuel cost',
    fields: [F('المسافة كم', 'Distance km', 'number', 200), F('لتر/100كم', 'L/100km', 'number', 8), F('سعر اللتر', 'Price per liter', 'number', 17.5)],
    fn: function (d, c, p) { d = n(d); c = n(c); p = n(p); var l = d * c / 100; return T('اللترات: ' + l.toFixed(1) + '\nالتكلفة: ' + (l * p).toFixed(2), 'Liters: ' + l.toFixed(1) + '\nCost: ' + (l * p).toFixed(2)); } });
  mini({ id: 'dedupe', icon: '🧹', title: T('ترتيب وحذف المكرر', 'Sort and dedupe lines'), ar: 'ترتيب السطور وحذف المكرر', en: 'Sort lines and remove duplicates', rows: 6,
    fields: [F('السطور', 'Lines', 'area', 'b\na\nb\nc'), F('العملية', 'Mode', 'select', 'su', { opts: [['su', T('ترتيب + حذف مكرر', 'Sort + dedupe')], ['d', T('حذف مكرر فقط', 'Dedupe only')], ['s', T('ترتيب فقط', 'Sort only')], ['r', T('عكس الترتيب', 'Reverse')]] })],
    fn: function (t, m) { var l = t.split('\n').filter(function (x) { return x.trim() !== ''; }); if (m === 'su' || m === 'd') l = l.filter(function (x, i) { return l.indexOf(x) === i; }); if (m === 'su' || m === 's') l.sort(function (a, b) { return a.localeCompare(b); }); if (m === 'r') l.reverse(); return l.join('\n'); } });
});
window.__mx && window.__mx.module('calc2', function (MX) {
  var T = MX.T, mini = MX.mini, F = MX.F, n = MX.num, rd = MX.rd;
  var ON = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'], TN = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], HN = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function b1000(x) { var h = Math.floor(x / 100), r = x % 100, p = []; if (h) p.push(HN[h]); if (r) { if (r < 20) p.push(ON[r]); else { var u = r % 10, t = Math.floor(r / 10); p.push(u ? ON[u] + ' و' + TN[t] : TN[t]); } } return p.join(' و'); }
  function scale(x, s, d, pl) { return x === 1 ? s : x === 2 ? d : x <= 10 ? b1000(x) + ' ' + pl : b1000(x) + ' ' + s; }
  function arWords(x) { if (x === 0) return 'صفر'; var p = [], m = Math.floor(x / 1e6), k = Math.floor(x % 1e6 / 1000), r = x % 1000; if (m) p.push(scale(m, 'مليون', 'مليونان', 'ملايين')); if (k) p.push(scale(k, 'ألف', 'ألفان', 'آلاف')); if (r) p.push(b1000(r)); return p.join(' و'); }
  var EO = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], ET = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function e1000(x) { var p = []; if (x >= 100) { p.push(EO[Math.floor(x / 100)] + ' hundred'); x %= 100; } if (x) p.push(x < 20 ? EO[x] : ET[Math.floor(x / 10)] + (x % 10 ? '-' + EO[x % 10] : '')); return p.join(' '); }
  function enWords(x) { if (x === 0) return 'zero'; var p = [], b = Math.floor(x / 1e9), m = Math.floor(x % 1e9 / 1e6), k = Math.floor(x % 1e6 / 1000), r = x % 1000; if (b) p.push(e1000(b) + ' billion'); if (m) p.push(e1000(m) + ' million'); if (k) p.push(e1000(k) + ' thousand'); if (r) p.push(e1000(r)); return p.join(' '); }
  MX.arWords = arWords; MX.enWords = enWords;
  mini({ id: 'num2w', icon: '🔤', title: T('رقم بالحروف', 'Number to words'), ar: 'تحويل الرقم لكلام بالعربي والإنجليزي', en: 'Number to words in Arabic and English',
    fields: [F('الرقم', 'Number', 'number', 12345)], fn: function (v) { var x = Math.floor(n(v)); if (x < 0 || x > 999999999) throw new Error('0 - 999,999,999'); return arWords(x) + '\n' + enWords(x); } });
  mini({ id: 'zakat', icon: '🕌', title: T('حاسبة الزكاة', 'Zakat calculator'), ar: 'حاسبة زكاة المال 2.5%', en: 'Zakat calculator (2.5%)',
    fields: [F('إجمالي المال', 'Total savings', 'number', 100000), F('قيمة النصاب', 'Nisab value', 'number', 300000)],
    fn: function (a, ns) { a = n(a); ns = n(ns); return a >= ns ? T('الزكاة الواجبة: ' + rd(a * 0.025), 'Zakat due: ' + rd(a * 0.025)) : T('المال أقل من النصاب، مفيش زكاة', 'Below nisab, no zakat due'); } });
  mini({ id: 'vat', icon: '🧾', title: T('حاسبة الضريبة', 'VAT calculator'), ar: 'حاسبة ضريبة القيمة المضافة', en: 'VAT calculator',
    fields: [F('المبلغ', 'Amount', 'number', 1000), F('نسبة الضريبة %', 'VAT %', 'number', 14), F('المبلغ', 'Amount is', 'select', 'ex', { opts: [['ex', T('قبل الضريبة', 'Before VAT')], ['in', T('شامل الضريبة', 'Including VAT')]] })],
    fn: function (a, v, m) { a = n(a); v = n(v) / 100; var base = m === 'ex' ? a : a / (1 + v), t = base * v; return T('الأصل: ' + rd(base) + '\nالضريبة: ' + rd(t) + '\nالإجمالي: ' + rd(base + t), 'Base: ' + rd(base) + '\nVAT: ' + rd(t) + '\nTotal: ' + rd(base + t)); } });
  mini({ id: 'compound', icon: '📈', title: T('فايدة مركبة', 'Compound interest'), ar: 'حاسبة الفايدة المركبة والادخار', en: 'Compound interest calculator',
    fields: [F('المبلغ', 'Principal', 'number', 10000), F('الفايدة السنوية %', 'Yearly rate %', 'number', 12), F('السنين', 'Years', 'number', 5)],
    fn: function (p, r, y) { p = n(p); r = n(r) / 100; y = n(y); var t = p * Math.pow(1 + r, y); return T('الإجمالي: ' + t.toFixed(2) + '\nالربح: ' + (t - p).toFixed(2), 'Total: ' + t.toFixed(2) + '\nProfit: ' + (t - p).toFixed(2)); } });
  mini({ id: 'tashkeel', icon: 'ـَ', title: T('حذف التشكيل', 'Remove diacritics'), ar: 'حذف التشكيل والتطويل من النص العربي', en: 'Remove Arabic diacritics and tatweel',
    fields: [F('النص', 'Text', 'area', 'السَّلامُ عَلَيْكُم')], fn: function (t) { return t.replace(/[\u064B-\u065F\u0670\u0640]/g, ''); } });
  var EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,./", AR = 'ضصثقفغعهخحجدشسيبلاتنمكطئءؤرىةوزظ', M1 = {}, M2 = {}; for (var i = 0; i < EN.length; i++) { M1[EN[i]] = AR[i]; M2[AR[i]] = EN[i]; }
  MX.layoutFix = function (t, to) { var m = to === 'ar' ? M1 : M2; return t.split('').map(function (c) { return m[c.toLowerCase()] || c; }).join(''); };
  mini({ id: 'layout', icon: '⌨️', title: T('صلّح لغة الكيبورد', 'Fix keyboard layout'), ar: 'تصليح الكلام المكتوب بلغة كيبورد غلط', en: 'Fix text typed in the wrong keyboard layout',
    fields: [F('النص', 'Text', 'area', 'hguvfd'), F('إلى', 'To', 'select', 'ar', { opts: [['ar', 'العربية'], ['en', 'English']] })], fn: function (t, to) { return MX.layoutFix(t, to); } });
  mini({ id: 'teams', icon: '👥', title: T('قسّم فرق', 'Team maker'), ar: 'تقسيم الأسماء لفرق عشوائي', en: 'Random team splitter',
    fields: [F('الأسماء (سطر لكل اسم)', 'Names (one per line)', 'area', 'Ali\nOmar\nSara\nMona\nKhaled'), F('عدد الفرق', 'Teams', 'number', 2)],
    fn: function (t, k) { var a = t.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); k = Math.max(1, Math.min(a.length, Math.floor(n(k)))); if (!a.length) throw new Error(T('ادخل أسماء', 'Enter names')); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } var tm = []; for (i = 0; i < k; i++) tm.push([]); a.forEach(function (x, i) { tm[i % k].push(x); }); return tm.map(function (g, i) { return T('فريق ', 'Team ') + (i + 1) + ': ' + g.join('، '); }).join('\n'); } });
  mini({ id: 'hhmm', icon: '🕐', title: T('جمع أوقات', 'Time adder'), ar: 'جمع مدد زمنية ساعات ودقايق', en: 'Add durations (h:mm)', rows: 3,
    fields: [F('المدد (سطر لكل مدة h:mm)', 'Durations (h:mm per line)', 'area', '1:30\n2:45\n0:50')],
    fn: function (t) { var m = 0; t.split('\n').forEach(function (l) { l = l.trim(); if (!l) return; var p = l.split(':'); if (p.length !== 2 || isNaN(p[0]) || isNaN(p[1])) throw new Error(T('صيغة غلط: ', 'Bad format: ') + l); m += (+p[0]) * 60 + (+p[1]); }); return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2) + ' (' + m + T(' دقيقة)', ' min)'); } });
  mini({ id: 'datasize', icon: '💽', title: T('محوّل حجم البيانات', 'Data size converter'), ar: 'تحويل MB وGB وKB', en: 'Data size converter (KB, MB, GB)',
    fields: [F('القيمة', 'Value', 'number', 1.5), F('الوحدة', 'Unit', 'select', '3', { opts: [['0', 'B'], ['1', 'KB'], ['2', 'MB'], ['3', 'GB'], ['4', 'TB']] })],
    fn: function (v, u) { var b = n(v) * Math.pow(1024, +u); return ['B', 'KB', 'MB', 'GB', 'TB'].map(function (x, i) { return rd(b / Math.pow(1024, i)) + ' ' + x; }).join('\n'); } });
  mini({ id: 'html', icon: '🏷️', title: T('HTML escape', 'HTML escape'), ar: 'تحويل رموز HTML وفكها', en: 'HTML escape / unescape',
    fields: [F('النص', 'Text', 'area', '<b>"a" & b</b>'), F('العملية', 'Mode', 'select', 'e', { opts: [['e', 'Escape'], ['u', 'Unescape']] })],
    fn: function (t, m) { return m === 'e' ? t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); } });
  mini({ id: 'txtbin', icon: '🧬', title: T('نص لثنائي وHex', 'Text to binary/hex'), ar: 'تحويل النص لثنائي أو Hex والعكس', en: 'Text to binary / hex and back',
    fields: [F('النص', 'Text', 'area', 'Hi'), F('العملية', 'Mode', 'select', 'tb', { opts: [['tb', T('نص لثنائي', 'Text to binary')], ['bt', T('ثنائي لنص', 'Binary to text')], ['th', T('نص لـ Hex', 'Text to hex')], ['ht', T('Hex لنص', 'Hex to text')]] })],
    fn: function (t, m) { var enc = new TextEncoder(), dec = new TextDecoder(); if (m === 'tb') return Array.from(enc.encode(t)).map(function (b) { return ('0000000' + b.toString(2)).slice(-8); }).join(' '); if (m === 'th') return Array.from(enc.encode(t)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(' '); var base = m === 'bt' ? 2 : 16, a = t.trim().split(/\s+/).map(function (x) { var v = parseInt(x, base); if (isNaN(v)) throw new Error(T('قيمة غلط', 'Bad value')); return v; }); return dec.decode(new Uint8Array(a)); } });
  mini({ id: 'pwstr', icon: '🛡️', title: T('قوة كلمة السر', 'Password strength'), ar: 'فحص قوة كلمة السر', en: 'Password strength checker',
    fields: [F('كلمة السر', 'Password', 'text', 'Abc123!xyz789')],
    fn: function (p) { var s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^\w]/.test(p)) s++; if (/^(.)\1+$/.test(p) || /^(123456|12345678|password|qwerty|abc123|111111)$/i.test(p)) s = Math.min(s, 1); var L = [T('ضعيفة جدًا', 'Very weak'), T('ضعيفة', 'Weak'), T('متوسطة', 'Fair'), T('كويسة', 'Good'), T('قوية', 'Strong'), T('قوية جدًا', 'Very strong')]; return L[s] + ' (' + s + '/5)'; } });
  mini({ id: 'shuffle', icon: '🔀', title: T('خلط الحروف والكلمات', 'Shuffle text'), ar: 'خلط ترتيب الكلمات أو الحروف', en: 'Shuffle words or letters',
    fields: [F('النص', 'Text', 'text', 'one two three four'), F('الوضع', 'Mode', 'select', 'w', { opts: [['w', T('كلمات', 'Words')], ['c', T('حروف', 'Letters')]] })],
    fn: function (t, m) { var a = m === 'w' ? t.split(/\s+/) : t.split(''); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a.join(m === 'w' ? ' ' : ''); } });
  mini({ id: 'findrep', icon: '🔁', title: T('بحث واستبدال', 'Find and replace'), ar: 'بحث واستبدال في النص', en: 'Find and replace in text',
    fields: [F('النص', 'Text', 'area', 'cat sat on the cat mat'), F('ابحث عن', 'Find', 'text', 'cat'), F('استبدل بـ', 'Replace with', 'text', 'dog')],
    fn: function (t, a, b) { if (!a) throw new Error(T('اكتب كلمة البحث', 'Enter text to find')); return t.split(a).join(b); } });
  mini({ id: 'listmk', icon: '📝', title: T('صانع القوائم', 'List maker'), ar: 'تحويل السطور لقائمة نقط أو أرقام', en: 'Turn lines into a bullet or numbered list', rows: 5,
    fields: [F('السطور', 'Lines', 'area', 'milk\neggs\nbread'), F('الشكل', 'Style', 'select', 'n', { opts: [['n', '1. 2. 3.'], ['b', '• نقط'], ['d', '- شرطة'], ['c', '☐ checklist']] })],
    fn: function (t, m) { var i = 0; return t.split('\n').filter(function (x) { return x.trim(); }).map(function (x) { i++; return (m === 'n' ? i + '. ' : m === 'b' ? '• ' : m === 'd' ? '- ' : '☐ ') + x.trim(); }).join('\n'); } });
  mini({ id: 'aspect', icon: '🖼️', title: T('نسبة العرض للارتفاع', 'Aspect ratio'), ar: 'حاسبة أبعاد الصورة والنسبة', en: 'Aspect ratio and resize calculator',
    fields: [F('العرض', 'Width', 'number', 1920), F('الارتفاع', 'Height', 'number', 1080), F('عرض جديد', 'New width', 'number', 1280)],
    fn: function (w, h, nw) { w = n(w); h = n(h); nw = n(nw); var g = (function f(a, b) { return b ? f(b, a % b) : a; })(w, h); return w / g + ':' + h / g + '\n' + T('الارتفاع الجديد: ', 'New height: ') + Math.round(nw * h / w); } });
  var CK = { flour: 125, sugar: 200, butter: 227, rice: 185, milk: 240, honey: 340, oats: 90, water: 237 };
  mini({ id: 'cook', icon: '🍳', title: T('محوّل مقادير الطبخ', 'Cooking converter'), ar: 'تحويل كوب وملعقة لجرامات', en: 'Cooking cups/spoons to grams',
    fields: [F('الكمية', 'Amount', 'number', 2), F('الوحدة', 'Unit', 'select', 'cup', { opts: [['cup', T('كوب', 'Cup')], ['tbsp', T('معلقة كبيرة', 'Tablespoon')], ['tsp', T('معلقة صغيرة', 'Teaspoon')]] }), F('المكوّن', 'Ingredient', 'select', 'flour', { opts: [['flour', T('دقيق', 'Flour')], ['sugar', T('سكر', 'Sugar')], ['butter', T('زبدة', 'Butter')], ['rice', T('أرز', 'Rice')], ['milk', T('لبن', 'Milk')], ['honey', T('عسل', 'Honey')], ['oats', T('شوفان', 'Oats')], ['water', T('مياه', 'Water')]] })],
    fn: function (a, u, i) { var c = n(a) * (u === 'cup' ? 1 : u === 'tbsp' ? 1 / 16 : 1 / 48); return Math.round(c * CK[i]) + T(' جرام تقريبًا', ' g approx.'); } });
  var Z0 = '\u200b', Z1 = '\u200c';
  MX.zwEnc = function (cover, secret) { var bits = Array.from(new TextEncoder().encode(secret)).map(function (b) { return ('0000000' + b.toString(2)).slice(-8); }).join(''); return cover + bits.replace(/0/g, Z0).replace(/1/g, Z1); };
  MX.zwDec = function (t) { var b = (t.match(/[\u200b\u200c]/g) || []).join('').replace(/\u200b/g, '0').replace(/\u200c/g, '1'); if (!b) return ''; var a = []; for (var i = 0; i + 8 <= b.length; i += 8) a.push(parseInt(b.slice(i, i + 8), 2)); return new TextDecoder().decode(new Uint8Array(a)); };
  mini({ id: 'secret', icon: '🕵️', title: T('رسالة مخفية', 'Hidden message'), ar: 'إخفاء رسالة سرية داخل نص عادي', en: 'Hide a secret message inside normal text',
    fields: [F('النص الظاهر', 'Cover text', 'text', 'مرحبا'), F('السر', 'Secret', 'text', 'سر 123'), F('فك: الصق النص هنا', 'Decode: paste text', 'area', '')],
    fn: function (c, s, d) { return d && d.trim() ? T('السر: ', 'Secret: ') + (MX.zwDec(d) || T('مفيش سر', 'none found')) : MX.zwEnc(c, s); } });
  mini({ id: 'acro', icon: '🔠', title: T('اختصار الحروف', 'Acronym maker'), ar: 'عمل اختصار من أول حرف في الكلمات', en: 'Make an acronym from words',
    fields: [F('العبارة', 'Phrase', 'text', 'as soon as possible')], fn: function (t) { return t.trim().split(/\s+/).map(function (w) { return w[0] ? w[0].toUpperCase() : ''; }).join(''); } });
  mini({ id: 'palin', icon: '🪞', title: T('فحص المتناظرات', 'Palindrome check'), ar: 'فحص الكلمة المتناظرة وعكس النص', en: 'Palindrome check and reverse',
    fields: [F('النص', 'Text', 'text', 'A man a plan a canal Panama')], fn: function (t) { var c = t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); return (c && c === c.split('').reverse().join('') ? T('متناظر ✓', 'Palindrome ✓') : T('مش متناظر', 'Not a palindrome')) + '\n' + t.split('').reverse().join(''); } });
  mini({ id: 'repeat', icon: '🔂', title: T('تكرار النص', 'Repeat text'), ar: 'تكرار نص عدد مرات', en: 'Repeat text N times',
    fields: [F('النص', 'Text', 'text', 'ha'), F('المرات', 'Times', 'number', 5), F('الفاصل', 'Separator', 'text', ' ')], fn: function (t, k, s) { k = Math.min(500, Math.max(1, Math.floor(n(k)))); return Array(k).fill(t).join(s); } });
  mini({ id: 'ascii', icon: '🔡', title: T('أكواد الحروف', 'Character codes'), ar: 'كود Unicode لكل حرف', en: 'Unicode code point of each character',
    fields: [F('النص', 'Text', 'text', 'Aع😀')], fn: function (t) { return Array.from(t).map(function (c) { return c + '  U+' + c.codePointAt(0).toString(16).toUpperCase() + '  ' + c.codePointAt(0); }).join('\n'); } });
});
window.__mx && window.__mx.module('calc3', function (MX) {
  var T = MX.T, mini = MX.mini, F = MX.F, n = MX.num, rd = MX.rd;
  function pad(x) { return ('0' + x).slice(-2); }
  mini({ id: 'margin', icon: '🏷️', title: T('هامش الربح', 'Profit margin'), ar: 'حاسبة الربح وهامش الربح', en: 'Profit and margin calculator',
    fields: [F('التكلفة', 'Cost', 'number', 80), F('سعر البيع', 'Selling price', 'number', 100)],
    fn: function (c, s) { c = n(c); s = n(s); return T('الربح: ' + rd(s - c) + '\nهامش الربح: ' + rd((s - c) / s * 100) + '%\nنسبة الزيادة على التكلفة: ' + rd((s - c) / c * 100) + '%', 'Profit: ' + rd(s - c) + '\nMargin: ' + rd((s - c) / s * 100) + '%\nMarkup: ' + rd((s - c) / c * 100) + '%'); } });
  mini({ id: 'pchange', icon: '📉', title: T('نسبة التغيير', 'Percentage change'), ar: 'نسبة الزيادة أو النقص بين رقمين', en: 'Percentage change between two numbers',
    fields: [F('من', 'From', 'number', 50), F('إلى', 'To', 'number', 65)],
    fn: function (a, b) { a = n(a); b = n(b); if (!a) throw new Error(T('الرقم الأول صفر', 'First number is zero')); var p = (b - a) / Math.abs(a) * 100; return (p >= 0 ? '+' : '') + rd(p) + '%'; } });
  mini({ id: 'disc2', icon: '🛍️', title: T('خصمين فوق بعض', 'Stacked discounts'), ar: 'حاسبة خصمين متتاليين', en: 'Two stacked discounts',
    fields: [F('السعر', 'Price', 'number', 1000), F('الخصم الأول %', 'First %', 'number', 20), F('الخصم الثاني %', 'Second %', 'number', 10)],
    fn: function (p, a, b) { p = n(p); a = n(a); b = n(b); var f = p * (1 - a / 100) * (1 - b / 100); return T('السعر النهائي: ' + rd(f) + '\nإجمالي الخصم: ' + rd(p - f) + ' (' + rd((1 - f / p) * 100) + '%)', 'Final: ' + rd(f) + '\nTotal off: ' + rd(p - f) + ' (' + rd((1 - f / p) * 100) + '%)'); } });
  mini({ id: 'unitprice', icon: '⚖️', title: T('أيهما أرخص', 'Which is cheaper'), ar: 'مقارنة سعر الوحدة بين منتجين', en: 'Unit price comparison',
    fields: [F('سعر ١', 'Price 1', 'number', 30), F('كمية ١', 'Quantity 1', 'number', 500), F('سعر ٢', 'Price 2', 'number', 50), F('كمية ٢', 'Quantity 2', 'number', 900)],
    fn: function (p1, q1, p2, q2) { var a = n(p1) / n(q1), b = n(p2) / n(q2); return T('وحدة ١: ' + a.toFixed(4) + '\nوحدة ٢: ' + b.toFixed(4) + '\nالأرخص: ' + (a === b ? 'متساويين' : a < b ? 'الأول' : 'الثاني'), 'Unit 1: ' + a.toFixed(4) + '\nUnit 2: ' + b.toFixed(4) + '\nCheaper: ' + (a === b ? 'same' : a < b ? 'first' : 'second')); } });
  mini({ id: 'salary', icon: '💼', title: T('تحويل المرتب', 'Salary converter'), ar: 'تحويل المرتب بين شهري وسنوي وبالساعة', en: 'Salary: monthly, yearly, hourly',
    fields: [F('المرتب الشهري', 'Monthly salary', 'number', 12000), F('ساعات الأسبوع', 'Hours per week', 'number', 40)],
    fn: function (m, h) { m = n(m); h = n(h); return T('سنوي: ' + rd(m * 12) + '\nأسبوعي: ' + rd(m * 12 / 52) + '\nباليوم (٢٢ يوم): ' + rd(m / 22) + '\nبالساعة: ' + rd(m * 12 / 52 / h), 'Yearly: ' + rd(m * 12) + '\nWeekly: ' + rd(m * 12 / 52) + '\nDaily (22d): ' + rd(m / 22) + '\nHourly: ' + rd(m * 12 / 52 / h)); } });
  mini({ id: 'sleep', icon: '😴', title: T('حاسبة النوم', 'Sleep calculator'), ar: 'أوقات النوم والصحيان بدورات 90 دقيقة', en: 'Sleep cycles: best bed or wake times',
    fields: [F('وقت الصحيان', 'Wake time', 'time', '07:00')],
    fn: function (t) { var p = t.split(':').map(Number); if (p.length < 2 || isNaN(p[0])) throw new Error(T('ادخل وقت', 'Enter a time')); var w = p[0] * 60 + p[1], o = []; [6, 5, 4].forEach(function (c) { var b = ((w - c * 90 - 15) % 1440 + 1440) % 1440; o.push(pad(Math.floor(b / 60)) + ':' + pad(b % 60) + ' = ' + c + T(' دورات (' + c * 1.5 + ' ساعة)', ' cycles (' + c * 1.5 + ' h)')); }); return T('نام الساعة (بعد ١٥ دقيقة نوم):\n', 'Go to bed at (15 min to fall asleep):\n') + o.join('\n'); } });
  mini({ id: 'water', icon: '💧', title: T('احتياج المياه', 'Daily water need'), ar: 'حاسبة المياه اللي تشربها يوميًا', en: 'Daily water intake estimate',
    fields: [F('الوزن كجم', 'Weight kg', 'number', 70), F('نشاط رياضي (دقيقة/يوم)', 'Exercise min/day', 'number', 30)],
    fn: function (w, e) { var l = n(w) * 0.033 + n(e) / 30 * 0.35; return T(l.toFixed(1) + ' لتر في اليوم تقريبًا (' + Math.round(l * 1000 / 250) + ' كوب)', l.toFixed(1) + ' L per day approx. (' + Math.round(l * 1000 / 250) + ' cups)'); } });
  mini({ id: 'bmr', icon: '🔥', title: T('حاسبة السعرات', 'Calorie calculator'), ar: 'السعرات اليومية BMR وTDEE', en: 'Daily calories BMR / TDEE',
    fields: [F('الوزن كجم', 'Weight kg', 'number', 70), F('الطول سم', 'Height cm', 'number', 175), F('السن', 'Age', 'number', 20), F('النوع', 'Sex', 'select', 'm', { opts: [['m', T('ذكر', 'Male')], ['f', T('أنثى', 'Female')]] }), F('النشاط', 'Activity', 'select', '1.55', { opts: [['1.2', T('قليل', 'Low')], ['1.375', T('خفيف', 'Light')], ['1.55', T('متوسط', 'Moderate')], ['1.725', T('عالي', 'High')]] })],
    fn: function (w, h, a, s, k) { var b = 10 * n(w) + 6.25 * n(h) - 5 * n(a) + (s === 'm' ? 5 : -161); return 'BMR ' + Math.round(b) + '\nTDEE ' + Math.round(b * k) + '\n' + T('للتنشيف ', 'Cut ') + Math.round(b * k - 500) + T(' / للتضخيم ', ' / Bulk ') + Math.round(b * k + 300); } });
  mini({ id: 'idealw', icon: '🏋️', title: T('الوزن المثالي', 'Ideal weight'), ar: 'الوزن المثالي التقريبي بالطول', en: 'Approximate ideal weight by height',
    fields: [F('الطول سم', 'Height cm', 'number', 175), F('النوع', 'Sex', 'select', 'm', { opts: [['m', T('ذكر', 'Male')], ['f', T('أنثى', 'Female')]] })],
    fn: function (h, s) { var inch = n(h) / 2.54, w = (s === 'm' ? 50 : 45.5) + 2.3 * (inch - 60); return T('الوزن المثالي تقريبًا: ' + rd(w) + ' كجم\nالمدى الصحي (BMI 18.5-24.9): ' + rd(18.5 * Math.pow(n(h) / 100, 2)) + ' - ' + rd(24.9 * Math.pow(n(h) / 100, 2)), 'Ideal approx.: ' + rd(w) + ' kg\nHealthy range (BMI 18.5-24.9): ' + rd(18.5 * Math.pow(n(h) / 100, 2)) + ' - ' + rd(24.9 * Math.pow(n(h) / 100, 2))); } });
  mini({ id: 'tzconv', icon: '🌍', title: T('محوّل التوقيت بين المدن', 'City time converter'), ar: 'تحويل ساعة من مدينة لمدينة', en: 'Convert a time between cities',
    fields: [F('التاريخ', 'Date', 'date', '2026-12-03'), F('الوقت', 'Time', 'time', '18:00'), F('من', 'From', 'select', 'Africa/Cairo', { opts: [['Africa/Cairo', 'Cairo'], ['Asia/Riyadh', 'Riyadh'], ['Asia/Dubai', 'Dubai'], ['Europe/London', 'London'], ['Europe/Paris', 'Paris'], ['America/New_York', 'New York'], ['America/Los_Angeles', 'Los Angeles'], ['Asia/Tokyo', 'Tokyo']] }), F('إلى', 'To', 'select', 'America/New_York', { opts: [['Africa/Cairo', 'Cairo'], ['Asia/Riyadh', 'Riyadh'], ['Asia/Dubai', 'Dubai'], ['Europe/London', 'London'], ['Europe/Paris', 'Paris'], ['America/New_York', 'New York'], ['America/Los_Angeles', 'Los Angeles'], ['Asia/Tokyo', 'Tokyo']] })],
    fn: function (d, t, from, to) { if (!d || !t) throw new Error(T('ادخل تاريخ ووقت', 'Enter date and time')); function off(z, ms) { var f = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms)), g = {}; f.forEach(function (p) { g[p.type] = +p.value; }); return Date.UTC(g.year, g.month - 1, g.day, g.hour, g.minute, g.second) - ms; }
      var p = d.split('-').map(Number), q = t.split(':').map(Number), naive = Date.UTC(p[0], p[1] - 1, p[2], q[0], q[1]), utc = naive - off(from, naive); utc = naive - off(from, utc); var out = new Intl.DateTimeFormat('en-GB', { timeZone: to, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(utc)); return out; } });
  mini({ id: 'hijri', icon: '🌙', title: T('تحويل هجري وميلادي', 'Hijri converter'), ar: 'تحويل التاريخ الميلادي لهجري', en: 'Gregorian to Hijri date converter',
    fields: [F('التاريخ الميلادي', 'Gregorian date', 'date', '2026-12-03')],
    fn: function (d) { var x = new Date(d + 'T12:00:00'); if (isNaN(x)) throw new Error(T('تاريخ غلط', 'Bad date')); return new Intl.DateTimeFormat(MX.T('ar-EG', 'en-US') + '-u-ca-islamic-umalqura', { dateStyle: 'full' }).format(x); } });
  mini({ id: 'dow', icon: '📅', title: T('يوم الأسبوع لتاريخ', 'Day of week'), ar: 'اليوم ورقم الأسبوع وسنة كبيسة', en: 'Day of week, week number, leap year',
    fields: [F('التاريخ', 'Date', 'date', '2026-12-03')],
    fn: function (d) { var x = new Date(d + 'T00:00:00'); if (isNaN(x)) throw new Error(T('تاريخ غلط', 'Bad date')); var y = x.getFullYear(), st = new Date(y, 0, 1), doy = Math.floor((x - st) / 864e5) + 1, wk = Math.ceil((doy + st.getDay()) / 7), leap = new Date(y, 1, 29).getMonth() === 1; return new Intl.DateTimeFormat(T('ar-EG', 'en-US'), { weekday: 'long' }).format(x) + '\n' + T('اليوم رقم ', 'Day ') + doy + T(' في السنة\nالأسبوع ', ' of the year\nWeek ') + wk + '\n' + (leap ? T('سنة كبيسة', 'Leap year') : T('مش كبيسة', 'Not a leap year')); } });
  mini({ id: 'bizdays', icon: '🏢', title: T('أيام العمل', 'Business days'), ar: 'إضافة أيام عمل (بدون الجمعة والسبت)', en: 'Add business days (skip Fri and Sat)',
    fields: [F('من تاريخ', 'From date', 'date', '2026-12-03'), F('أيام عمل', 'Business days', 'number', 10)],
    fn: function (d, k) { var x = new Date(d + 'T12:00:00'), c = Math.floor(n(k)); if (isNaN(x)) throw new Error(T('تاريخ غلط', 'Bad date')); while (c > 0) { x.setDate(x.getDate() + 1); if (x.getDay() !== 5 && x.getDay() !== 6) c--; } return x.toISOString().slice(0, 10); } });
  mini({ id: 'thousands', icon: '💲', title: T('تنسيق الأرقام', 'Number formatter'), ar: 'فواصل الآلاف وصيغة علمية وتقريب', en: 'Number format: thousands, scientific, rounding',
    fields: [F('الرقم', 'Number', 'number', 1234567.891), F('الخانات العشرية', 'Decimals', 'number', 2)],
    fn: function (v, d) { v = n(v); d = Math.max(0, Math.min(10, Math.floor(n(d)))); return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '\n' + v.toLocaleString('ar-EG', { minimumFractionDigits: d, maximumFractionDigits: d }) + '\n' + v.toExponential(d); } });
  mini({ id: 'fraction', icon: '½', title: T('كسر وعشري', 'Fraction converter'), ar: 'تحويل العشري لكسر مبسّط', en: 'Decimal to simplified fraction',
    fields: [F('الرقم العشري', 'Decimal', 'number', 0.375)],
    fn: function (v) { v = n(v); var s = 1e6, num = Math.round(v * s), g = (function f(a, b) { return b ? f(b, a % b) : a; })(Math.abs(num), s); return (num / g) + '/' + (s / g); } });
  mini({ id: 'quad', icon: '📐', title: T('معادلة الدرجة الثانية', 'Quadratic solver'), ar: 'حل معادلة من الدرجة الثانية', en: 'Quadratic equation solver',
    fields: [F('a', 'a', 'number', 1), F('b', 'b', 'number', -3), F('c', 'c', 'number', 2)],
    fn: function (a, b, c) { a = n(a); b = n(b); c = n(c); if (!a) throw new Error(T('a لازم مش صفر', 'a must not be zero')); var d = b * b - 4 * a * c; if (d < 0) return T('مفيش جذور حقيقية (Δ = ' + d + ')', 'No real roots (Δ = ' + d + ')'); var s = Math.sqrt(d); return 'x₁ = ' + rd((-b + s) / (2 * a)) + '\nx₂ = ' + rd((-b - s) / (2 * a)) + '\nΔ = ' + d; } });
  mini({ id: 'pyth', icon: '📏', title: T('فيثاغورث', 'Pythagorean theorem'), ar: 'حساب الوتر أو ضلع من فيثاغورث', en: 'Pythagorean theorem',
    fields: [F('ضلع a', 'Side a', 'number', 3), F('ضلع b', 'Side b', 'number', 4)], fn: function (a, b) { return T('الوتر = ', 'Hypotenuse = ') + rd(Math.sqrt(n(a) * n(a) + n(b) * n(b))); } });
  mini({ id: 'shapes', icon: '⭕', title: T('مساحات ومحيطات', 'Area and perimeter'), ar: 'مساحة ومحيط دائرة ومستطيل ومثلث', en: 'Area and perimeter of circle, rectangle, triangle',
    fields: [F('الشكل', 'Shape', 'select', 'c', { opts: [['c', T('دائرة (نق)', 'Circle (radius)')], ['r', T('مستطيل (طول وعرض)', 'Rectangle (w, h)')], ['t', T('مثلث (قاعدة وارتفاع)', 'Triangle (base, h)')]] }), F('القيمة الأولى', 'First value', 'number', 5), F('القيمة الثانية', 'Second value', 'number', 3)],
    fn: function (s, a, b) { a = n(a); b = n(b); if (s === 'c') return T('المساحة ', 'Area ') + rd(Math.PI * a * a) + T('\nالمحيط ', '\nPerimeter ') + rd(2 * Math.PI * a); if (s === 'r') return T('المساحة ', 'Area ') + rd(a * b) + T('\nالمحيط ', '\nPerimeter ') + rd(2 * (a + b)); return T('المساحة ', 'Area ') + rd(a * b / 2); } });
  mini({ id: 'ratio', icon: '🔗', title: T('التناسب', 'Proportion solver'), ar: 'حل التناسب أ:ب = ج:؟', en: 'Proportion solver a:b = c:?',
    fields: [F('أ', 'a', 'number', 2), F('ب', 'b', 'number', 5), F('ج', 'c', 'number', 8)], fn: function (a, b, c) { a = n(a); if (!a) throw new Error(T('أ صفر', 'a is zero')); return T('؟ = ', '? = ') + rd(n(b) * n(c) / a); } });
  mini({ id: 'rand', icon: '🎰', title: T('أرقام عشوائية', 'Random numbers'), ar: 'أرقام عشوائية في مدى بدون تكرار', en: 'Random numbers in a range (unique)',
    fields: [F('من', 'Min', 'number', 1), F('إلى', 'Max', 'number', 50), F('كام رقم', 'How many', 'number', 6)],
    fn: function (a, b, k) { a = Math.floor(n(a)); b = Math.floor(n(b)); k = Math.floor(n(k)); if (b < a || k < 1 || k > b - a + 1) throw new Error(T('المدى لا يكفي', 'Range too small')); var s = {}, o = []; while (o.length < k) { var x = a + Math.floor(Math.random() * (b - a + 1)); if (!s[x]) { s[x] = 1; o.push(x); } } return o.sort(function (x, y) { return x - y; }).join(', '); } });
  mini({ id: 'clean', icon: '🧽', title: T('تنظيف النص', 'Text cleaner'), ar: 'حذف المسافات والأسطر الزايدة', en: 'Remove extra spaces and blank lines',
    fields: [F('النص', 'Text', 'area', 'a   b\n\n\n  c  d  ')], fn: function (t) { return t.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n'); } });
  mini({ id: 'extract', icon: '🧲', title: T('استخراج من النص', 'Extract from text'), ar: 'استخراج الروابط والإيميلات والأرقام', en: 'Extract links, emails, numbers',
    fields: [F('النص', 'Text', 'area', 'mail a@b.com and https://x.org/p 0100 555'), F('النوع', 'Type', 'select', 'u', { opts: [['u', T('روابط', 'Links')], ['e', T('إيميلات', 'Emails')], ['n', T('أرقام', 'Numbers')], ['h', '#hashtags']] })],
    fn: function (t, k) { var r = { u: /https?:\/\/[^\s]+/g, e: /[\w.+-]+@[\w-]+\.[\w.]+/g, n: /\d+(?:\.\d+)?/g, h: /#[\p{L}\p{N}_]+/gu }[k]; var m = t.match(r); return m ? m.join('\n') : T('مفيش نتائج', 'Nothing found'); } });
  mini({ id: 'occur', icon: '🔎', title: T('عدّاد تكرار كلمة', 'Word frequency'), ar: 'أكتر الكلمات تكرارًا في نص', en: 'Most frequent words in text',
    fields: [F('النص', 'Text', 'area', 'a b a c b a')], fn: function (t) { var c = {}; (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).forEach(function (w) { c[w] = (c[w] || 0) + 1; }); var a = Object.keys(c).sort(function (x, y) { return c[y] - c[x]; }).slice(0, 10); return a.length ? a.map(function (w) { return w + ' : ' + c[w]; }).join('\n') : T('مفيش كلمات', 'No words'); } });
  mini({ id: 'prefix', icon: '➕', title: T('إضافة بداية ونهاية للسطور', 'Prefix/suffix lines'), ar: 'إضافة كلام قبل وبعد كل سطر', en: 'Add a prefix and suffix to every line',
    fields: [F('السطور', 'Lines', 'area', 'a\nb'), F('قبل', 'Prefix', 'text', '- '), F('بعد', 'Suffix', 'text', ';')], fn: function (t, p, s) { return t.split('\n').map(function (l) { return p + l + s; }).join('\n'); } });
  mini({ id: 'csvmd', icon: '📋', title: T('CSV لجدول', 'CSV to table'), ar: 'تحويل CSV لجدول Markdown', en: 'CSV to Markdown table', rows: 6,
    fields: [F('CSV', 'CSV', 'area', 'name,age\nAli,20\nSara,22')], fn: function (t) { var r = t.trim().split('\n').map(function (l) { return l.split(',').map(function (c) { return c.trim(); }); }); if (!r.length || !r[0].length) throw new Error('CSV'); var h = r[0], o = ['| ' + h.join(' | ') + ' |', '|' + h.map(function () { return ' --- '; }).join('|') + '|']; r.slice(1).forEach(function (x) { o.push('| ' + x.join(' | ') + ' |'); }); return o.join('\n'); } });
  mini({ id: 'urlp', icon: '🌐', title: T('تحليل الرابط', 'URL parser'), ar: 'تفكيك الرابط ومعاملاته', en: 'Parse a URL and its parameters',
    fields: [F('الرابط', 'URL', 'text', 'https://example.com/a/b?x=1&y=two#top')], fn: function (t) { var u = new URL(t.trim()), o = ['host: ' + u.host, 'path: ' + u.pathname, 'hash: ' + u.hash]; u.searchParams.forEach(function (v, k) { o.push(k + ' = ' + v); }); return o.join('\n'); } });
  function lum(hex) { var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  mini({ id: 'contrast', icon: '◐', title: T('تباين الألوان', 'Contrast checker'), ar: 'فحص تباين لونين WCAG', en: 'Color contrast checker (WCAG)',
    fields: [F('لون النص', 'Text color', 'color', '#ffffff'), F('لون الخلفية', 'Background', 'color', '#d4a84b')],
    fn: function (a, b) { var x = lum(a), y = lum(b), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); return r.toFixed(2) + ':1\nAA ' + (r >= 4.5 ? '✓' : '✗') + '   AAA ' + (r >= 7 ? '✓' : '✗'); } });
  mini({ id: 'shades', icon: '🌈', title: T('درجات اللون', 'Color shades'), ar: 'توليد درجات فاتحة وغامقة من لون', en: 'Generate light and dark shades of a color',
    fields: [F('اللون', 'Color', 'color', '#d4a84b')], fn: function (hex) { return [-60, -40, -20, 0, 20, 40, 60].map(function (k) { var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.slice(i, i + 2), 16); v = k < 0 ? v * (1 + k / 100) : v + (255 - v) * k / 100; return pad(Math.round(v).toString(16)); }); return '#' + c.join('').toUpperCase(); }).join('\n'); } });
  mini({ id: 'gradient', icon: '🎞️', title: T('مولّد تدرج CSS', 'CSS gradient'), ar: 'كود تدرج لوني CSS', en: 'CSS gradient code',
    fields: [F('لون ١', 'Color 1', 'color', '#d4a84b'), F('لون ٢', 'Color 2', 'color', '#1a1a2e'), F('الزاوية', 'Angle', 'number', 135)], fn: function (a, b, d) { return 'background: linear-gradient(' + Math.round(n(d)) + 'deg, ' + a + ', ' + b + ');'; } });
  mini({ id: 'pace', icon: '🏃', title: T('حاسبة الجري', 'Running pace'), ar: 'سرعة الجري والوقت للمسافة', en: 'Running pace calculator',
    fields: [F('المسافة كم', 'Distance km', 'number', 5), F('الوقت بالدقايق', 'Time (min)', 'number', 30)], fn: function (d, t) { d = n(d); t = n(t); if (!d) throw new Error(T('المسافة صفر', 'Distance is zero')); var p = t / d, s = Math.round(p * 60); return T('الوتيرة: ', 'Pace: ') + Math.floor(s / 60) + ':' + pad(s % 60) + T(' دقيقة/كم\nالسرعة: ', ' min/km\nSpeed: ') + rd(d / t * 60) + ' km/h'; } });
  mini({ id: 'untilclock', icon: '⏳', title: T('كام ساعة لحد وقت', 'Time until'), ar: 'الوقت المتبقي لحد ساعة معينة', en: 'Time left until a clock time',
    fields: [F('الساعة', 'Clock time', 'time', '18:00')], fn: function (t) { var p = t.split(':').map(Number); if (p.length < 2 || isNaN(p[0])) throw new Error(T('ادخل وقت', 'Enter a time')); var now = new Date(), x = new Date(now); x.setHours(p[0], p[1], 0, 0); if (x < now) x.setDate(x.getDate() + 1); var m = Math.round((x - now) / 60000); return Math.floor(m / 60) + T(' ساعة و', ' h ') + m % 60 + T(' دقيقة', ' min'); } });
});
window.__mx && window.__mx.module('msgx', function (MX) {
  var h = MX.h, T = MX.T, A = MX.msgActions, X = (MX.msgx = {});
  function copy(s, ok) { try { if (MX.tpl && MX.get('clipOn', true)) MX.tpl.addClip(s); } catch (e) {} try { navigator.clipboard.writeText(s).then(function () { MX.toast(ok || T('اتنسخ', 'Copied')); }, function () { fallback(s, ok); }); } catch (e) { fallback(s, ok); } }
  function fallback(s, ok) { var t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); MX.toast(ok || T('اتنسخ', 'Copied')); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } t.remove(); }
  X.codes = function (t) { return (t.replace(/(\d)[\s-](?=\d)/g, '$1').match(/\b\d{4,8}\b/g) || []); };
  X.wa = function (t) { return 'https://wa.me/?text=' + encodeURIComponent(t.slice(0, 1500)); };
  X.search = function (t) { return 'https://duckduckgo.com/?q=' + encodeURIComponent(t.slice(0, 200)); };
  X.digits = function (t) { var a = /[٠-٩]/.test(t); return a ? t.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }) : t.replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  X.ics = function (title, start, mins) {
    function f(d) { return d.getUTCFullYear() + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2) + 'T' + ('0' + d.getUTCHours()).slice(-2) + ('0' + d.getUTCMinutes()).slice(-2) + '00Z'; }
    var e = new Date(start.getTime() + mins * 60000), clean = title.replace(/[\r\n]+/g, ' ').replace(/([,;\\])/g, '\\$1').slice(0, 200);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Message//EN', 'BEGIN:VEVENT', 'UID:' + start.getTime() + '@message', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(start), 'DTEND:' + f(e), 'SUMMARY:' + clean, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };
  X.translate = function (t, to) { return fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(t.slice(0, 450)) + '&langpair=' + (to === 'ar' ? 'en|ar-EG' : 'ar-EG|en')).then(function (r) { return r.json(); }).then(function (j) { if (!j.responseData || !j.responseData.translatedText) throw new Error('no result'); return j.responseData.translatedText; }); };
  function txt(i) { return i.text || ''; }
  function need(i) { if (!txt(i)) { MX.toast(T('الرسالة مفيهاش نص', 'This message has no text')); return false; } return true; }
  A.push({ icon: '🔐', label: function () { return T('انسخ الكود (OTP)', 'Copy code (OTP)'); }, run: function (i, close) { if (!need(i)) return; var c = X.codes(txt(i)); if (!c.length) return MX.toast(T('مفيش كود في الرسالة', 'No code in this message')); copy(c[0], T('اتنسخ الكود ', 'Copied code ') + c[0]); close(); } });
  A.push({ icon: '🔤', label: function () { return T('ترجمة هنا (عربي/إنجليزي)', 'Translate here (AR/EN)'); }, run: function (i) { if (!need(i)) return; var t = txt(i), to = /[\u0600-\u06FF]/.test(t) ? 'en' : 'ar', out = h('div', { class: 'mx-quote', dir: 'auto' }, T('بترجم...', 'Translating...'));
    MX.modal(T('الترجمة', 'Translation'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-quote', dir: 'auto' }, t), out, h('div', { class: 'mx-row' }, MX.btn(T('انسخ الترجمة', 'Copy translation'), function () { copy(out.textContent); }), MX.btn(T('حطها في الرسالة', 'Insert in message'), function () { MX.insert(out.textContent); MX.toast(T('اتضافت', 'Inserted')); }, 'pri'))));
    X.translate(t, to).then(function (r) { out.textContent = r; }, function () { out.textContent = T('الترجمة فشلت، جرب تاني', 'Translation failed, try again'); }); } });
  A.push({ icon: '🟢', label: function () { return T('شاركها على واتساب', 'Share on WhatsApp'); }, run: function (i) { if (need(i)) window.open(X.wa(txt(i)), '_blank', 'noopener'); } });
  A.push({ icon: '🔎', label: function () { return T('ابحث عنها في الويب', 'Search the web'); }, run: function (i) { if (need(i)) window.open(X.search(txt(i)), '_blank', 'noopener'); } });
  A.push({ icon: '📄', label: function () { return T('احفظها ملف نصي', 'Save as .txt file'); }, run: function (i) { if (!need(i)) return; MX.download(new Blob([txt(i)], { type: 'text/plain;charset=utf-8' }), 'message.txt'); } });
  A.push({ icon: '🔢', label: function () { return T('بدّل الأرقام ١٢٣ ⇄ 123 وانسخ', 'Swap digits ١٢٣ ⇄ 123 and copy'); }, run: function (i) { if (need(i)) copy(X.digits(txt(i))); } });
  A.push({ icon: '⌨️', label: function () { return T('صلّح لغة الكيبورد وانسخ', 'Fix keyboard layout and copy'); }, run: function (i) { if (!need(i)) return; var t = txt(i), to = /[\u0600-\u06FF]/.test(t) ? 'en' : 'ar'; copy(MX.layoutFix(t, to)); } });
  A.push({ icon: '📆', label: function () { return T('ضيفها كحدث في التقويم (ICS)', 'Add to calendar (ICS)'); }, run: function (i) { var t = txt(i) || MX.chatName(); var d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); var iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    var ti = h('input', { class: 'mx-in', value: t.slice(0, 80), style: 'width:100%' }), dt = h('input', { class: 'mx-in', type: 'datetime-local', value: iso, style: 'width:100%' }), du = h('input', { class: 'mx-in', type: 'number', value: 60, style: 'width:100%' });
    MX.modal(T('حدث تقويم', 'Calendar event'), h('div', { class: 'mx-card-b' }, h('label', { class: 'mx-lbl' }, T('العنوان', 'Title'), ti), h('label', { class: 'mx-lbl' }, T('الوقت', 'When'), dt), h('label', { class: 'mx-lbl' }, T('المدة بالدقايق', 'Minutes'), du),
      h('div', { class: 'mx-row' }, MX.btn(T('نزّل ملف ICS', 'Download ICS'), function () { var s = new Date(dt.value); if (isNaN(s)) return MX.toast(T('اختار وقت', 'Pick a time')); MX.download(new Blob([X.ics(ti.value || 'Event', s, Math.max(1, +du.value || 60))], { type: 'text/calendar' }), 'event.ics'); }, 'pri')))); } });
  ['codes', 'wa', 'search', 'digits', 'ics', 'translate'].forEach(function () {});
  MX.feature('msg-otp', 'نسخ كود التحقق (OTP) من الرسالة بضغطة', 'Copy a verification code (OTP) from a message in one tap');
  MX.feature('msg-translate', 'ترجمة الرسالة جوا التطبيق عربي/إنجليزي مع إدراج الترجمة في الرد', 'In-app message translation AR/EN with insert-into-reply');
  MX.feature('msg-wa', 'مشاركة الرسالة على واتساب', 'Share a message to WhatsApp');
  MX.feature('msg-search', 'البحث عن نص الرسالة في الويب', 'Search the web for a message text');
  MX.feature('msg-txt', 'حفظ الرسالة كملف نصي', 'Save a message as a .txt file');
  MX.feature('msg-digits', 'تبديل الأرقام العربي والإنجليزي في الرسالة ونسخها', 'Swap Arabic/English digits in a message and copy');
  MX.feature('msg-layout', 'تصليح لغة الكيبورد لرسالة واتكتبت غلط ونسخها', 'Fix a wrongly typed keyboard layout and copy');
  MX.feature('msg-ics', 'تحويل الرسالة لحدث تقويم (ملف ICS) بوقت ومدة', 'Turn a message into a calendar event (ICS file) with time and duration');
});
window.__mx && window.__mx.module('compose', function (MX) {
  var h = MX.h, T = MX.T, C = (MX.compose = {});
  function val() { var c = MX.composer(); return c ? c.value : ''; }
  function need() { if (!MX.composer()) { MX.toast(T('افتح محادثة الأول', 'Open a chat first')); return false; } return true; }
  function tool(id, icon, ar, en, run, group) { MX.addTool({ id: id, group: group || 'chat', icon: icon, ar: ar, en: en, run: run }); MX.feature(id, ar, en); }
  var EMO = { love: '❤️', happy: '😊', sad: '😢', fire: '🔥', cool: '😎', lol: '😂', thanks: '🙏', thank: '🙏', ok: '👌', yes: '✅', no: '❌', party: '🎉', sleep: '😴', food: '🍕', money: '💰', sun: '☀️', moon: '🌙', star: '⭐', heart: '❤️', hello: '👋', hi: '👋', bye: '👋', gift: '🎁', phone: '📱', car: '🚗', home: '🏠', book: '📚', music: '🎵', time: '⏰', coffee: '☕', cake: '🎂',
    'حب': '❤️', 'قلب': '❤️', 'سعيد': '😊', 'حزين': '😢', 'نار': '🔥', 'شكرا': '🙏', 'شكراً': '🙏', 'تمام': '👌', 'اه': '✅', 'لا': '❌', 'مبروك': '🎉', 'نوم': '😴', 'اكل': '🍕', 'فلوس': '💰', 'شمس': '☀️', 'قمر': '🌙', 'نجمة': '⭐', 'مرحبا': '👋', 'اهلا': '👋', 'هدية': '🎁', 'موبايل': '📱', 'عربية': '🚗', 'بيت': '🏠', 'كتاب': '📚', 'موسيقى': '🎵', 'قهوة': '☕', 'تورتة': '🎂', 'ضحك': '😂' };
  C.emojify = function (t) { return t.replace(/[\p{L}\p{N}']+/gu, function (w) { var e = EMO[w.toLowerCase()]; return e ? w + ' ' + e : w; }); };
  C.clean = function (t) { return t.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim(); };
  C.wrap = function (t, a, b) { return a + t + b; };
  function replaceWith(fn, okMsg) { if (!need()) return; var t = val(); if (!t.trim()) return MX.toast(T('اكتب حاجة في الرسالة الأول', 'Type something in the message first')); var r = fn(t); MX.setText(r); MX.toast(okMsg); }
  tool('fixcomp', '⌨️', 'صلّح لغة الكيبورد لنص الرسالة', 'Fix keyboard layout of the message text', function () { replaceWith(function (t) { return MX.layoutFix(t, /[\u0600-\u06FF]/.test(t) ? 'en' : 'ar'); }, T('اتصلّح', 'Fixed')); });
  tool('cleancomp', '🧽', 'نضّف مسافات نص الرسالة', 'Clean extra spaces in the message text', function () { replaceWith(C.clean, T('اتنضّف', 'Cleaned')); });
  tool('digcomp', '🔢', 'بدّل أرقام نص الرسالة ١٢٣ ⇄ 123', 'Swap digits in the message text', function () { replaceWith(MX.msgx.digits, T('اتبدّلت', 'Swapped')); });
  tool('emojify', '😀', 'حط إيموجي جنب الكلمات', 'Add emoji next to known words', function () { replaceWith(C.emojify, T('اتضافت الإيموجي', 'Emoji added')); });
  tool('transcomp', '🔤', 'ترجمة نص الرسالة (عربي/إنجليزي)', 'Translate the message text (AR/EN)', function () { if (!need()) return; var t = val(); if (!t.trim()) return MX.toast(T('اكتب حاجة الأول', 'Type something first')); MX.toast(T('بترجم...', 'Translating...')); MX.msgx.translate(t, /[\u0600-\u06FF]/.test(t) ? 'en' : 'ar').then(function (r) { MX.setText(r); MX.toast(T('اتترجمت', 'Translated')); }, function () { MX.toast(T('الترجمة فشلت', 'Translation failed')); }); });
  tool('wraptool', '❝', 'حط نص الرسالة بين علامات', 'Wrap the message text in marks', function () { if (!need()) return; var t = val(); if (!t.trim()) return MX.toast(T('اكتب حاجة الأول', 'Type something first'));
    var m = MX.modal(T('لف النص', 'Wrap text'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, [['« ', ' »'], ['"', '"'], ['( ', ' )'], ['[ ', ' ]'], ['*', '*'], ['~', '~'], ['✨ ', ' ✨'], ['🔥 ', ' 🔥']].map(function (p) { return MX.btn(p[0] + '…' + p[1], function () { MX.setText(C.wrap(val(), p[0], p[1])); m.close(); }); })))); });
  var KAO = ['¯\\_(ツ)_/¯', '(╯°□°)╯︵ ┻━┻', '┬─┬ ノ( ゜-゜ノ)', '(ᵔᴥᵔ)', '(ㆆ _ ㆆ)', '(づ｡◕‿‿◕｡)づ', 'ʕ•ᴥ•ʔ', '(•_•) ( •_•)>⌐■-■ (⌐■_■)', '٩(◕‿◕)۶', '(｡♥‿♥｡)', '(ノಠ益ಠ)ノ', '( ͡° ͜ʖ ͡°)', '(T_T)', '^_^', '(¬‿¬)', '\\(^o^)/', '(⊙_⊙)', '(눈_눈)', '(☞ﾟヮﾟ)☞', '(´･_･`)'];
  tool('kaomoji', '(ᵔᴥᵔ)', 'وجوه كاموجي جاهزة', 'Kaomoji faces', function () { var m = MX.modal(T('كاموجي', 'Kaomoji'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, KAO.map(function (k) { return MX.btn(k, function () { MX.insert(k); m.close(); }); })))); }, 'emoji');
  C.stamp = function (kind, d) { d = d || new Date(); var dt = d.toLocaleDateString(T('ar-EG', 'en-GB'), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), tm = d.toLocaleTimeString(T('ar-EG', 'en-GB'), { hour: '2-digit', minute: '2-digit' }), hj = new Intl.DateTimeFormat(T('ar-EG', 'en-US') + '-u-ca-islamic-umalqura', { dateStyle: 'long' }).format(d); return kind === 'd' ? dt : kind === 't' ? tm : kind === 'h' ? hj : dt + ' - ' + tm; };
  tool('stamp', '🕒', 'حط التاريخ أو الوقت في الرسالة', 'Insert date or time into the message', function () { var m = MX.modal(T('تاريخ ووقت', 'Date and time'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-col' }, [['d', T('التاريخ', 'Date')], ['t', T('الوقت', 'Time')], ['dt', T('التاريخ والوقت', 'Date and time')], ['h', T('التاريخ الهجري', 'Hijri date')]].map(function (k) { return MX.btn(k[1] + ': ' + C.stamp(k[0]), function () { MX.insert(C.stamp(k[0])); m.close(); }); })))); });
  var DIV = ['━━━━━━━━━━━━', '✦ ✦ ✦ ✦ ✦', '• • • • • •', '▬▬▬▬▬▬▬▬', '──── ⋆ ────', '〰️〰️〰️〰️', '⋯⋯⋯⋯⋯⋯', '❖ ❖ ❖ ❖'];
  tool('dividers', '➖', 'فواصل زخرفية للرسالة', 'Decorative dividers', function () { var m = MX.modal(T('فواصل', 'Dividers'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-col' }, DIV.map(function (d) { return MX.btn(d, function () { MX.insert('\n' + d + '\n'); m.close(); }); })))); });
  var QR0 = ['تمام', 'شكرا', 'ثواني وأرد عليك', 'أنا في الطريق', 'مش فاضي دلوقتي', 'ممكن بعدين؟', 'تحت أمرك', 'أكيد'];
  tool('quickrep', '⚡', 'ردود سريعة قابلة للتعديل', 'Editable quick replies', function () {
    var body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('ردود سريعة', 'Quick replies'), body);
    function draw() { var l = MX.get('qr', QR0); body.innerHTML = '';
      body.appendChild(h('div', { class: 'mx-row' }, l.map(function (s, i) { return h('span', { class: 'mx-row', style: 'gap:4px' }, MX.btn(s, function () { MX.insert(s); m.close(); }), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'delete', onclick: function () { var a = MX.get('qr', QR0).slice(); a.splice(i, 1); MX.set('qr', a); draw(); } }, '✕')); })));
      var inp = h('input', { class: 'mx-in', placeholder: T('رد جديد', 'New reply'), style: 'flex:1' }); body.appendChild(h('div', { class: 'mx-row' }, inp, MX.btn(T('أضف', 'Add'), function () { if (!inp.value.trim()) return; var a = MX.get('qr', QR0).slice(); a.push(inp.value.trim()); MX.set('qr', a); draw(); }, 'pri'), MX.btn(T('رجّع الأصلي', 'Reset'), function () { MX.set('qr', QR0); draw(); }))); }
    draw(); });
});
window.__mx && window.__mx.module('auto', function (MX) {
  var h = MX.h, T = MX.T, AC = (MX.auto = {});
  var DEF = { teh: 'the', dont: "don't", im: "I'm", cant: "can't", wont: "won't", thx: 'thanks', pls: 'please', omw: 'on my way', brb: 'be right back', 'انشاءالله': 'إن شاء الله', 'مشاءالله': 'ما شاء الله', 'اللة': 'الله', 'انا': 'أنا', 'اذا': 'إذا', 'الى': 'إلى' };
  AC.dict = function () { return Object.assign({}, DEF, MX.get('acd', {})); };
  AC.apply = function (text, caret) {
    var before = text.slice(0, caret), m = before.match(/([^\s]+)\s$/); if (!m) return null; var w = m[1], d = AC.dict(), rep = d[w] || d[w.toLowerCase()];
    if (MX.get('ac', false) && rep && rep !== w) { var start = before.length - m[0].length, out = text.slice(0, start) + rep + ' ' + text.slice(caret); return { text: out, caret: start + rep.length + 1 }; }
    return null;
  };
  AC.cap = function (text, caret) {
    var before = text.slice(0, caret), m = before.match(/(^|[.!?]\s+|\n)([a-z])([a-z']*)\s$/); if (!m || !MX.get('acap', false)) return null; if (!/^[a-z']*$/.test(m[3])) return null;
    var start = before.length - (m[2] + m[3]).length - 1, out = text.slice(0, start) + m[2].toUpperCase() + m[3] + ' ' + text.slice(caret); return { text: out, caret: caret };
  };
  document.addEventListener('input', function (e) {
    if (MX._guard || !e.target || e.target.id !== 'message') return; if (e.data !== ' ' && e.inputType !== 'insertText') return;
    var ta = e.target, c = ta.selectionStart; if (c == null) return; var r = AC.apply(ta.value, c) || AC.cap(ta.value, c); if (r) MX.setText(r.text, r.caret);
  }, true);
  function sw(key, ar, en) { var cb = h('input', { type: 'checkbox', checked: !!MX.get(key, false), onchange: function () { MX.set(key, cb.checked); MX.toast(cb.checked ? T('اتفعّل', 'Enabled') : T('اتقفل', 'Disabled')); } }); return h('label', { class: 'mx-row' }, cb, T(ar, en)); }
  MX.addTool({ id: 'autocorrect', group: 'chat', icon: '✍️', ar: 'تصحيح وتوسيع تلقائي وانت بتكتب', en: 'Auto-correct and expand while typing', run: function () {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('تصحيح تلقائي', 'Auto-correct'), body);
    function draw() { body.innerHTML = ''; var cu = MX.get('acd', {}), all = AC.dict();
      body.appendChild(sw('ac', 'فعّل التصحيح التلقائي (بيشتغل لما تكتب مسافة بعد الكلمة)', 'Enable auto-correct (runs when you type a space after the word)'));
      body.appendChild(sw('acap', 'حرف كبير أول الجملة (إنجليزي)', 'Capitalize sentence start (English)'));
      body.appendChild(h('div', { class: 'mx-lbl' }, T('الكلمات (اضغط ✕ لمسح كلماتك المضافة)', 'Words (tap ✕ to remove your own entries)')));
      body.appendChild(h('div', { class: 'mx-row' }, Object.keys(all).map(function (k) { return h('span', { class: 'mx-b sm', dir: 'auto' }, k + ' → ' + all[k], cu[k] !== undefined ? h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'remove', onclick: function () { var o = MX.get('acd', {}); delete o[k]; MX.set('acd', o); draw(); } }, '✕') : null); })));
      var a = h('input', { class: 'mx-in', placeholder: T('الكلمة', 'Word'), style: 'flex:1' }), b = h('input', { class: 'mx-in', placeholder: T('تتحول لـ', 'Becomes'), style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row' }, a, b, MX.btn(T('أضف', 'Add'), function () { var k = a.value.trim(), v = b.value.trim(); if (!k || !v || /\s/.test(k)) return MX.toast(T('الكلمة لازم تكون من غير مسافات', 'The word must have no spaces')); var o = MX.get('acd', {}); o[k] = v; MX.set('acd', o); draw(); }, 'pri'))); }
    draw(); } });
  MX.feature('autocorrect', 'تصحيح وتوسيع تلقائي: كلماتك المختصرة بتتحول وانت بتكتب، وحرف كبير أول الجملة، وقاموسك الخاص', 'Auto-correct and expand while typing: your shortcuts turn into full words, sentence capitalization, your own dictionary (off by default)');
});
window.__mx && window.__mx.module('templates', function (MX) {
  var h = MX.h, T = MX.T, TP = (MX.tpl = {});
  var CATS = {
    'صباح ومساء': ['صباح الخير ☀️ يومك جميل ومليان نجاح', 'صباح الورد 🌹 ربنا يجعل يومك أحلى من اللي فات', 'مساء الخير 🌙 تمسي على خير ومرتاح', 'مساء النور ✨ يارب ليلتك تكون هادية وجميلة', 'تصبح على خير 😴 أحلام سعيدة'],
    'تهنئة': ['مبروك 🎉 من قلبي ألف مبروك وربنا يتمم لك على خير', 'ألف مبروك النجاح 🎓 كنت متأكد إنك هتعملها', 'كل سنة وانت طيب 🎂 وعقبال مية سنة', 'عيد سعيد 🌙 كل سنة وانت وأهلك بخير', 'رمضان كريم 🌙 تقبل الله منا ومنكم الصيام والقيام', 'جمعة مباركة 🤲 اللهم اغفر لنا وارحمنا'],
    'شكر': ['شكرًا جدًا 🙏 مش هنسى وقفتك معايا', 'تسلم ايدك 🌹 ربنا يخليك', 'جزاك الله خير 🤲 فعلا ساعدتني كتير', 'ميرسي ليك 💛 ده من ذوقك'],
    'اعتذار': ['آسف جدًا 🙏 مكنش قصدي خالص', 'معلش اتأخرت عليك، الدنيا زحمة 🙏', 'حقك عليا، وهحاول ما أكررهاش', 'آسف على التأخير في الرد، كنت مشغول'],
    'ردود يومية': ['ثواني وأرد عليك 🙂', 'أنا في الطريق 🚗', 'مش فاضي دلوقتي، هكلمك بعدين', 'تمام، اتفقنا 👍', 'ممكن نأجلها شوية؟', 'ابعتلي التفاصيل لو سمحت', 'هراجع وأرجعلك', 'وصلت بالسلامة ✅'],
    'عزاء ومواساة': ['البقاء لله، وإنا لله وإنا إليه راجعون 🤍 ربنا يرحمه ويصبركم', 'ربنا يشفيه ويقومه بالسلامة 🤲', 'ألف سلامة عليك 🌿 ربنا يعافيك']
  };
  TP.cats = CATS;
  TP.count = function () { return Object.keys(CATS).reduce(function (s, k) { return s + CATS[k].length; }, 0); };
  MX.addTool({ id: 'templates', group: 'chat', icon: '💌', ar: 'رسايل جاهزة للمناسبات (تهنئة، شكر، اعتذار...)', en: 'Ready messages for occasions (greetings, thanks, apology...)', run: function () {
    var keys = Object.keys(CATS), cur = keys[0], body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('رسايل جاهزة', 'Ready messages'), body);
    function draw() { body.innerHTML = ''; body.appendChild(h('div', { class: 'mx-row' }, keys.map(function (k) { return MX.btn(k, function () { cur = k; draw(); }, k === cur ? 'pri' : ''); })));
      body.appendChild(h('div', { class: 'mx-col' }, CATS[cur].map(function (t) { return h('button', { type: 'button', class: 'mx-b', dir: 'auto', style: 'text-align:start;white-space:normal;height:auto;padding:10px 14px', onclick: function () { MX.insert(t); m.close(); } }, t); }))); }
    draw(); } });
  MX.feature('templates', 'رسايل جاهزة للمناسبات: صباح ومساء، تهنئة، شكر، اعتذار، ردود يومية، مواساة (' + TP.count() + ' رسالة) بضغطة تتضاف', 'Ready messages for occasions: greetings, thanks, apology, daily replies, condolences (' + TP.count() + ' messages) insert in one tap');

  var WIS = ['اللي ملوش كبير يشتري له كبير.', 'العلم في الصغر كالنقش على الحجر.', 'الصبر مفتاح الفرج.', 'من جدّ وجد ومن زرع حصد.', 'اطلبوا العلم من المهد إلى اللحد.', 'الوقت كالسيف، إن لم تقطعه قطعك.', 'جبر الخواطر عبادة.', 'القناعة كنز لا يفنى.', 'خير الكلام ما قل ودل.', 'ما ضاع حق وراءه مطالب.', 'الابتسامة صدقة.', 'اتأنّى تسلم.', 'رب أخ لك لم تلده أمك.', 'الصديق وقت الضيق.', 'اللي يخاف من العفريت يطلع له.', 'يوم لك ويوم عليك.', 'كل تأخيرة فيها خيرة.', 'الصحة تاج على رؤوس الأصحاء.', 'Be the change you wish to see.', 'Small steps every day.', 'Do it now, not later.', 'Stay curious.'];
  TP.wis = WIS;
  MX.addTool({ id: 'wisdom', group: 'chat', icon: '📜', ar: 'حكمة أو مثل عشوائي للرسالة', en: 'Random proverb or quote for a message', run: function () {
    var cur = WIS[Math.floor(Math.random() * WIS.length)], out = h('div', { class: 'mx-quote', dir: 'auto' }, cur);
    MX.modal(T('حكمة', 'Proverb'), h('div', { class: 'mx-card-b' }, out, h('div', { class: 'mx-row' }, MX.btn(T('غيّر', 'Another'), function () { var n; do { n = WIS[Math.floor(Math.random() * WIS.length)]; } while (n === cur && WIS.length > 1); cur = n; out.textContent = n; }), MX.btn(T('حطها في الرسالة', 'Insert in message'), function () { MX.insert(cur); MX.toast(T('اتضافت', 'Inserted')); }, 'pri')))); } });
  MX.feature('wisdom', 'حكمة أو مثل عشوائي (' + WIS.length + ') تضيفه لرسالتك', 'Random proverb or quote (' + WIS.length + ') to add to your message');

  /* clipboard history: remembers text copied on this page */
  TP.clip = function () { return MX.get('clip', []); };
  TP.addClip = function (t) { t = (t || '').trim(); if (!t) return; var l = TP.clip().filter(function (x) { return x !== t; }); l.unshift(t.slice(0, 500)); MX.set('clip', l.slice(0, 20)); };
  document.addEventListener('copy', function () { if (!MX.get('clipOn', true)) return; try { var s = window.getSelection().toString(); if (!s) { var a = document.activeElement; if (a && a.value != null && a.selectionStart != null) s = a.value.slice(a.selectionStart, a.selectionEnd); } TP.addClip(s); } catch (e) {} }, true);
  MX.addTool({ id: 'clip', group: 'tools', icon: '📋', ar: 'سجل النسخ: آخر 20 نص نسختهم', en: 'Copy history: your last 20 copied texts', run: function () {
    var body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('سجل النسخ', 'Copy history'), body);
    function draw() { body.innerHTML = ''; var l = TP.clip(), cb = h('input', { type: 'checkbox', checked: MX.get('clipOn', true), onchange: function () { MX.set('clipOn', cb.checked); } });
      body.appendChild(h('label', { class: 'mx-row' }, cb, T('سجّل اللي بنسخه (على جهازي بس)', 'Record what I copy (on this device only)')));
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش حاجة منسوخة لسه', 'Nothing copied yet')));
      body.appendChild(h('div', { class: 'mx-col' }, l.map(function (t) { return h('button', { type: 'button', class: 'mx-b', dir: 'auto', style: 'text-align:start;white-space:normal;height:auto;padding:10px 14px', onclick: function () { MX.insert(t); m.close(); } }, t.slice(0, 160)); })));
      body.appendChild(MX.btn(T('امسح السجل', 'Clear history'), function () { MX.set('clip', []); draw(); })); }
    draw(); } });
  MX.feature('clip', 'سجل النسخ: آخر 20 نص نسخته وإدراج أي واحد في الرسالة', 'Copy history: last 20 texts you copied, insert any into the message');

  /* typing speed test */
  TP.wpm = function (text, target, ms) { var words = text.trim().split(/\s+/).filter(Boolean).length, mins = ms / 60000, ok = 0, a = text.split(''), b = target.split(''); for (var i = 0; i < a.length; i++) if (a[i] === b[i]) ok++; return { wpm: mins ? Math.round(words / mins) : 0, acc: a.length ? Math.round(ok / a.length * 100) : 0 }; };
  var SENT = ['سرعة الكتابة تتحسن بالتدريب كل يوم شوية', 'the quick brown fox jumps over the lazy dog', 'الصبر مفتاح الفرج والعلم نور', 'practice makes perfect so keep typing'];
});
window.__mx && window.__mx.module('life', function (MX) {
  var h = MX.h, T = MX.T, LF = (MX.life = {});
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function day(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function tool(id, icon, ar, en, run, group) { MX.addTool({ id: id, group: group || 'prod', icon: icon, ar: ar, en: en, run: run }); }
  function ins(t) { return h('div', { class: 'mx-row' }, MX.btn(T('حطها في الرسالة', 'Insert in message'), function () { MX.insert(t()); MX.toast(T('اتضافت', 'Inserted')); }, 'pri')); }

  /* ---- expenses ---- */
  var CAT = [['food', T('أكل', 'Food')], ['transport', T('مواصلات', 'Transport')], ['bills', T('فواتير', 'Bills')], ['fun', T('ترفيه', 'Fun')], ['shop', T('تسوق', 'Shopping')], ['health', T('صحة', 'Health')], ['other', T('أخرى', 'Other')]];
  LF.exp = function () { return MX.get('exp', []); };
  LF.addExp = function (amt, cat, note) { amt = parseFloat(amt); if (!(amt > 0)) throw new Error('amount'); var l = LF.exp(); l.unshift({ id: uid(), amt: amt, cat: cat, note: (note || '').slice(0, 80), ts: Date.now() }); MX.set('exp', l.slice(0, 500)); };
  LF.expTotals = function (list, monthKey) { var t = { all: 0, by: {} }; list.forEach(function (e) { if (monthKey && day(new Date(e.ts)).slice(0, 7) !== monthKey) return; t.all += e.amt; t.by[e.cat] = (t.by[e.cat] || 0) + e.amt; }); t.all = Math.round(t.all * 100) / 100; return t; };
  LF.expCsv = function (list) { return 'date,category,amount,note\n' + list.map(function (e) { return [day(new Date(e.ts)), e.cat, e.amt, '"' + (e.note || '').replace(/"/g, '""') + '"'].join(','); }).join('\n'); };
  tool('expenses', '💸', 'مصاريفي: سجّل وشوف الإجمالي بالفئات', 'Expense tracker with category totals', function () {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('مصاريفي', 'Expenses'), body, { wide: true });
    function draw() { body.innerHTML = ''; var l = LF.exp(), mk = day().slice(0, 7), tot = LF.expTotals(l, mk);
      var a = h('input', { class: 'mx-in', type: 'number', placeholder: T('المبلغ', 'Amount'), style: 'width:110px' }), c = h('select', { class: 'mx-in' }, CAT.map(function (x) { return h('option', { value: x[0] }, x[1]); })), n = h('input', { class: 'mx-in', placeholder: T('ملاحظة', 'Note'), style: 'flex:1;min-width:100px' });
      body.appendChild(h('div', { class: 'mx-row' }, a, c, n, MX.btn(T('أضف', 'Add'), function () { try { LF.addExp(a.value, c.value, n.value); draw(); } catch (e) { MX.toast(T('اكتب مبلغ صحيح', 'Enter a valid amount')); } }, 'pri')));
      body.appendChild(h('div', { class: 'mx-quote' }, T('إجمالي الشهر: ', 'This month: ') + tot.all + '  |  ' + CAT.filter(function (x) { return tot.by[x[0]]; }).map(function (x) { return x[1] + ' ' + Math.round(tot.by[x[0]] * 100) / 100; }).join('، ')));
      body.appendChild(h('div', { class: 'mx-col' }, l.slice(0, 15).map(function (e) { return h('div', { class: 'mx-row' }, h('span', { style: 'flex:1' }, day(new Date(e.ts)) + '  ' + e.amt + '  ' + (CAT.filter(function (x) { return x[0] === e.cat; })[0] || [0, e.cat])[1] + (e.note ? '  ' + e.note : '')), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'delete', onclick: function () { MX.set('exp', LF.exp().filter(function (x) { return x.id !== e.id; })); draw(); } }, '✕')); })));
      body.appendChild(h('div', { class: 'mx-row' }, MX.btn(T('تنزيل CSV', 'Download CSV'), function () { MX.download(new Blob([LF.expCsv(LF.exp())], { type: 'text/csv;charset=utf-8' }), 'expenses.csv'); }), MX.btn(T('ملخص للرسالة', 'Summary to message'), function () { MX.insert(T('مصاريف الشهر: ', 'This month: ') + tot.all); })));
    }
    draw(); });
  MX.feature('expenses', 'مصاريفي: تسجيل بالفئات وإجمالي الشهر وتنزيل CSV', 'Expense tracker: categories, monthly total, CSV download');

  /* ---- habits ---- */
  LF.habits = function () { return MX.get('hab', []); };
  LF.streak = function (days, today) { var d = new Date(today || new Date()), n = 0; if (!days[day(d)]) d.setDate(d.getDate() - 1); while (days[day(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
  tool('habits', '🔥', 'متابعة العادات اليومية والسلسلة', 'Daily habit tracker with streaks', function () {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('عاداتي', 'Habits'), body);
    function draw() { body.innerHTML = ''; var l = LF.habits(), td = day();
      body.appendChild(h('div', { class: 'mx-col' }, l.map(function (x) { var done = !!x.days[td]; return h('div', { class: 'mx-row' }, MX.btn((done ? '✅ ' : '⬜ ') + x.name, function () { var a = LF.habits(); a.forEach(function (y) { if (y.id === x.id) { if (y.days[td]) delete y.days[td]; else y.days[td] = 1; } }); MX.set('hab', a); draw(); }, done ? 'pri' : ''), h('span', null, '🔥 ' + LF.streak(x.days)), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'delete', onclick: function () { MX.set('hab', LF.habits().filter(function (y) { return y.id !== x.id; })); draw(); } }, '✕')); })));
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش عادات. أضف أول عادة', 'No habits yet. Add one')));
      var i = h('input', { class: 'mx-in', placeholder: T('عادة جديدة (مثلا: مياه)', 'New habit'), style: 'flex:1' }); body.appendChild(h('div', { class: 'mx-row' }, i, MX.btn(T('أضف', 'Add'), function () { if (!i.value.trim()) return; var a = LF.habits(); a.push({ id: uid(), name: i.value.trim().slice(0, 40), days: {} }); MX.set('hab', a); draw(); }, 'pri'))); }
    draw(); });
  MX.feature('habits', 'متابعة العادات اليومية مع سلسلة الأيام المتتالية', 'Daily habit tracker with consecutive-day streaks');

  /* ---- multiple lists ---- */
  LF.lists = function () { return MX.get('lists', { [T('مشتريات', 'Shopping')]: [] }); };
  LF.listText = function (name, items) { return name + '\n' + items.map(function (x) { return (x.d ? '✅ ' : '☐ ') + x.t; }).join('\n'); };
  tool('lists', '🛒', 'قوايم متعددة (مشتريات، سفر...) وإرسالها كنص', 'Multiple lists (shopping, travel...) shareable as text', function () {
    var cur = null, body = h('div', { class: 'mx-card-b' }); MX.modal(T('قوايمي', 'My lists'), body);
    function draw() { body.innerHTML = ''; var L = LF.lists(), names = Object.keys(L); if (!cur || !L[cur]) cur = names[0]; if (!cur) { cur = T('قايمة', 'List'); L[cur] = []; MX.set('lists', L); }
      body.appendChild(h('div', { class: 'mx-row' }, Object.keys(L).map(function (k) { return MX.btn(k, function () { cur = k; draw(); }, k === cur ? 'pri' : ''); })));
      body.appendChild(h('div', { class: 'mx-col' }, L[cur].map(function (x, i) { return h('div', { class: 'mx-row' }, MX.btn((x.d ? '✅ ' : '☐ ') + x.t, function () { var M2 = LF.lists(); M2[cur][i].d = !M2[cur][i].d; MX.set('lists', M2); draw(); }), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'delete', onclick: function () { var M2 = LF.lists(); M2[cur].splice(i, 1); MX.set('lists', M2); draw(); } }, '✕')); })));
      var it = h('input', { class: 'mx-in', placeholder: T('عنصر جديد', 'New item'), style: 'flex:1' }); body.appendChild(h('div', { class: 'mx-row' }, it, MX.btn(T('أضف', 'Add'), function () { if (!it.value.trim()) return; var M2 = LF.lists(); M2[cur].push({ t: it.value.trim().slice(0, 80), d: false }); MX.set('lists', M2); draw(); }, 'pri')));
      var nl = h('input', { class: 'mx-in', placeholder: T('اسم قايمة جديدة', 'New list name'), style: 'flex:1' }); body.appendChild(h('div', { class: 'mx-row' }, nl, MX.btn(T('قايمة جديدة', 'New list'), function () { var k = nl.value.trim(); if (!k) return; var M2 = LF.lists(); if (!M2[k]) M2[k] = []; MX.set('lists', M2); cur = k; draw(); }), MX.btn(T('امسح القايمة', 'Delete list'), function () { var M2 = LF.lists(); delete M2[cur]; MX.set('lists', M2); cur = null; draw(); })));
      body.appendChild(ins(function () { return LF.listText(cur, LF.lists()[cur]); })); }
    draw(); });
  MX.feature('lists', 'قوايم متعددة (مشتريات، سفر...) بتعليم المنجز وإرسالها كنص للرسالة', 'Multiple lists (shopping, travel...) with checkmarks, insert as text into a message');

  /* ---- counters ---- */
  tool('counters', '🔢', 'عدّادات: اضغط + و- لأي حاجة', 'Tally counters: tap + and - for anything', function () {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('العدّادات', 'Counters'), body);
    function draw() { body.innerHTML = ''; var l = MX.get('ctr', []);
      body.appendChild(h('div', { class: 'mx-col' }, l.map(function (c) { function bump(d) { var a = MX.get('ctr', []); a.forEach(function (x) { if (x.id === c.id) x.n = Math.max(0, x.n + d); }); MX.set('ctr', a); draw(); } return h('div', { class: 'mx-row' }, h('b', { style: 'flex:1' }, c.name + ': ' + c.n), MX.btn('−', function () { bump(-1); }), MX.btn('+', function () { bump(1); }, 'pri'), MX.btn('0', function () { var a = MX.get('ctr', []); a.forEach(function (x) { if (x.id === c.id) x.n = 0; }); MX.set('ctr', a); draw(); }), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'delete', onclick: function () { MX.set('ctr', MX.get('ctr', []).filter(function (x) { return x.id !== c.id; })); draw(); } }, '✕')); })));
      var i = h('input', { class: 'mx-in', placeholder: T('اسم العدّاد', 'Counter name'), style: 'flex:1' }); body.appendChild(h('div', { class: 'mx-row' }, i, MX.btn(T('أضف', 'Add'), function () { if (!i.value.trim()) return; var a = MX.get('ctr', []); a.push({ id: uid(), name: i.value.trim().slice(0, 30), n: 0 }); MX.set('ctr', a); draw(); }, 'pri'))); }
    draw(); });
  MX.feature('counters', 'عدّادات متعددة بأزرار + و − وتصفير', 'Multiple tally counters with + / − and reset');

  /* ---- text poll ---- */
  var NUMS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];
  LF.pollText = function (q, opts) { opts = opts.map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6); if (!q.trim() || opts.length < 2) throw new Error('need 2'); return '📊 ' + q.trim() + '\n' + opts.map(function (o, i) { return NUMS[i] + ' ' + o; }).join('\n') + '\n' + T('رد برقم اختيارك 👆', 'Reply with your choice number 👆'); };
  tool('textpoll', '📊', 'استطلاع نصي بإيموجي لأي محادثة', 'Text poll with emoji numbers for any chat', function () {
    var q = h('input', { class: 'mx-in', placeholder: T('السؤال', 'Question'), style: 'width:100%' }), o = h('textarea', { class: 'mx-in', rows: 4, placeholder: T('الاختيارات، سطر لكل اختيار (2 لـ 6)', 'Options, one per line (2 to 6)'), style: 'width:100%' });
    MX.modal(T('استطلاع نصي', 'Text poll'), h('div', { class: 'mx-card-b' }, q, o, h('div', { class: 'mx-row' }, MX.btn(T('حطه في الرسالة', 'Insert in message'), function () { try { MX.insert(LF.pollText(q.value, o.value.split('\n'))); } catch (e) { MX.toast(T('اكتب سؤال واختيارين على الأقل', 'Enter a question and at least 2 options')); } }, 'pri')))); }, 'chat');
  MX.feature('textpoll', 'استطلاع نصي بإيموجي أرقام يشتغل في أي محادثة', 'Text poll with emoji numbers that works in any chat');
});
/* games: xo, rps, memory, guess, reaction, quiz */
window.__mx && window.__mx.module('games', function (MX) {
  var h = MX.h, T = MX.T;
  var G = MX.games = {};

  /* ---------- XO vs computer ---------- */
  function xoWinner(b) {
    var L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (var i = 0; i < L.length; i++) { var a = L[i]; if (b[a[0]] && b[a[0]] === b[a[1]] && b[a[1]] === b[a[2]]) return b[a[0]]; }
    for (var j = 0; j < 9; j++) if (!b[j]) return null;
    return 'D';
  }
  function xoAi(b, me, you) {
    function win(p) { for (var i = 0; i < 9; i++) if (!b[i]) { b[i] = p; var w = xoWinner(b); b[i] = null; if (w === p) return i; } return -1; }
    var i = win(me); if (i < 0) i = win(you);
    if (i < 0 && !b[4]) i = 4;
    if (i < 0) { var c = [0, 2, 6, 8].filter(function (x) { return !b[x]; }); if (c.length) i = c[Math.floor(Math.random() * c.length)]; }
    if (i < 0) { var e = []; for (var j = 0; j < 9; j++) if (!b[j]) e.push(j); i = e[Math.floor(Math.random() * e.length)]; }
    return i;
  }
  G.xoWinner = xoWinner; G.xoAi = xoAi;
  function xo() {
    var sc = MX.get('games.xo', { w: 0, l: 0, d: 0 });
    var b = [], over = false;
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center;font-weight:700' });
    var scl = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function score() { MX.set('games.xo', sc); scl.textContent = '🏆 ' + sc.w + ' · ❌ ' + sc.l + ' · 🤝 ' + sc.d; }
    var cells = [];
    function draw() { cells.forEach(function (c, i) { c.textContent = b[i] || ''; }); }
    function fin(w) {
      over = true;
      if (w === 'X') { sc.w++; st.textContent = T('كسبت! 🎉', 'You win! 🎉'); }
      else if (w === 'O') { sc.l++; st.textContent = T('الكمبيوتر كسب 🤖', 'Computer wins 🤖'); }
      else { sc.d++; st.textContent = T('تعادل 🤝', 'Draw 🤝'); }
      score();
    }
    function play(i) {
      if (over || b[i]) return;
      b[i] = 'X'; draw();
      var w = xoWinner(b); if (w) return fin(w);
      var j = xoAi(b, 'O', 'X'); b[j] = 'O'; draw();
      w = xoWinner(b); if (w) fin(w); else st.textContent = T('دورك (X)', 'Your turn (X)');
    }
    function again() { b = []; over = false; draw(); st.textContent = T('دورك (X)', 'Your turn (X)'); }
    var grid = h('div', { style: 'display:grid;grid-template-columns:repeat(3,64px);gap:6px;justify-content:center;margin:8px 0' });
    for (var i = 0; i < 9; i++) (function (i) {
      var c = h('button', { type: 'button', class: 'mx-b', style: 'height:64px;font-size:26px;padding:0', onclick: function () { play(i); } });
      cells.push(c); grid.appendChild(c);
    })(i);
    st.textContent = T('دورك (X)', 'Your turn (X)'); score();
    MX.modal('XO ✕⭕', h('div', { class: 'mx-col' }, grid, st, scl, h('button', { type: 'button', class: 'mx-b', onclick: again }, T('جولة جديدة', 'New round'))));
  }
  MX.addTool({ id: 'xo', group: 'tools', icon: '✕', ar: 'لعبة XO ضد الكمبيوتر', en: 'Tic-tac-toe vs computer', run: xo });
  MX.feature('xo', 'لعبة XO ضد كمبيوتر بيعيد وبيصد، مع عدّاد فوز وتعادل وخسارة محفوظ', 'Tic-tac-toe against a blocking computer, with a saved win/draw/loss tally');

  /* ---------- rock paper scissors ---------- */
  function rps() {
    var sc = MX.get('games.rps', { w: 0, l: 0, d: 0 });
    var opts = [[T('حجرة', 'Rock'), '🪨'], [T('ورقة', 'Paper'), '📄'], [T('مقص', 'Scissors'), '✂️']];
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:18px;min-height:26px' });
    var scl = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function score() { MX.set('games.rps', sc); scl.textContent = '🏆 ' + sc.w + ' · ❌ ' + sc.l + ' · 🤝 ' + sc.d; }
    function pick(i) {
      var j = Math.floor(Math.random() * 3), r;
      if (i === j) { sc.d++; r = T('تعادل!', 'Draw!'); }
      else if ((i + 1) % 3 === j) { sc.l++; r = T('خسرت!', 'You lose!'); }
      else { sc.w++; r = T('كسبت!', 'You win!'); }
      st.textContent = opts[i][1] + ' × ' + opts[j][1] + ' → ' + r; score();
    }
    score();
    MX.modal(T('حجرة ورقة مقص', 'Rock paper scissors'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:8px' }, opts.map(function (o, i) {
        return h('button', { type: 'button', class: 'mx-b', style: 'font-size:24px;height:52px;flex:1', onclick: function () { pick(i); } }, o[1] + ' ' + o[0]);
      })), st, scl));
  }
  MX.addTool({ id: 'rps', group: 'tools', icon: '✂️', ar: 'حجرة ورقة مقص', en: 'Rock paper scissors', run: rps });
  MX.feature('rps', 'حجرة ورقة مقص ضد الكمبيوتر مع نتيجة محفوظة', 'Rock-paper-scissors against the computer with a saved score');

  /* ---------- memory match ---------- */
  var memEmo = ['🍉', '⚽', '🚗', '🐱', '🌙', '🎈', '🍕', '🎧'];
  var mem = G.mem = {
    state: null,
    newGame: function () {
      var d = memEmo.concat(memEmo);
      for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
      mem.state = { deck: d, open: [], got: [], moves: 0, lock: false };
      return mem.state;
    },
    flip: function (i) {
      var s = mem.state; if (!s || s.lock || s.got.indexOf(i) > -1 || s.open.indexOf(i) > -1) return null;
      s.open.push(i);
      if (s.open.length === 2) {
        s.moves++;
        if (s.deck[s.open[0]] === s.deck[s.open[1]]) { s.got.push(s.open[0], s.open[1]); s.open = []; if (s.got.length === 16) return 'win'; return 'match'; }
        s.lock = true; return 'miss';
      }
      return 'open';
    },
    close: function () { if (mem.state) { mem.state.open = []; mem.state.lock = false; } }
  };
  function memUi() {
    mem.newGame();
    var best = MX.get('games.mem.best', 0);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var cells = [];
    function lbl() { var s = mem.state; st.textContent = T('محاولات: ', 'Moves: ') + s.moves + (best ? ' · ' + T('أحسن: ', 'Best: ') + best : ''); }
    function draw() {
      var s = mem.state;
      cells.forEach(function (c, i) {
        var shown = s.open.indexOf(i) > -1 || s.got.indexOf(i) > -1;
        c.textContent = shown ? s.deck[i] : '❓';
        c.disabled = s.got.indexOf(i) > -1;
      });
      lbl();
    }
    function click(i) {
      var r = mem.flip(i); draw();
      if (r === 'miss') setTimeout(function () { mem.close(); draw(); }, 700);
      if (r === 'win') {
        var s = mem.state;
        if (!best || s.moves < best) { best = s.moves; MX.set('games.mem.best', best); }
        st.textContent = T('خلصت في ', 'Done in ') + s.moves + T(' محاولة! 🎉', ' moves! 🎉');
      }
    }
    var grid = h('div', { style: 'display:grid;grid-template-columns:repeat(4,56px);gap:6px;justify-content:center;margin:8px 0' });
    for (var i = 0; i < 16; i++) (function (i) {
      var c = h('button', { type: 'button', class: 'mx-b', style: 'height:56px;font-size:22px;padding:0', onclick: function () { click(i); } });
      cells.push(c); grid.appendChild(c);
    })(i);
    draw();
    MX.modal(T('لعبة الذاكرة', 'Memory match'), h('div', { class: 'mx-col' }, grid, st,
      h('button', { type: 'button', class: 'mx-b', onclick: function () { mem.newGame(); draw(); } }, T('لعبة جديدة', 'New game'))));
  }

  /* ---------- guess the number ---------- */
  var gs = G.guess = {
    s: null,
    start: function () { gs.s = { n: 1 + Math.floor(Math.random() * 100), tries: 0, done: false }; return gs.s; },
    try: function (x) {
      var s = gs.s; if (!s || s.done) return null;
      s.tries++;
      if (x === s.n) { s.done = true; return { r: 'win', tries: s.tries }; }
      return { r: x < s.n ? 'up' : 'down', tries: s.tries };
    }
  };
  function guessUi() {
    gs.start();
    var best = MX.get('games.guess.best', 0);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('خمّن رقم من 1 لـ 100', 'Guess a number from 1 to 100'));
    var inp = h('input', { class: 'mx-in', type: 'number', min: '1', max: '100', placeholder: '1-100' });
    function go() {
      var x = parseInt(inp.value, 10); if (!x) return;
      var r = gs.try(x); if (!r) return;
      if (r.r === 'win') {
        if (!best || r.tries < best) { best = r.tries; MX.set('games.guess.best', best); }
        st.textContent = T('صح! في ', 'Correct! In ') + r.tries + T(' محاولة 🎉', ' tries 🎉');
      } else st.textContent = (r.r === 'up' ? T('أعلى ⬆️', 'Higher ⬆️') : T('أقل ⬇️', 'Lower ⬇️')) + ' · ' + r.tries;
      inp.value = ''; inp.focus();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    MX.modal(T('خمّن الرقم', 'Guess the number'), h('div', { class: 'mx-col' }, st,
      h('div', { class: 'mx-row' }, inp, h('button', { type: 'button', class: 'mx-b', onclick: go }, T('جرّب', 'Try'))),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { gs.start(); st.textContent = T('رقم جديد، خمّن', 'New number, guess'); } }, T('رقم جديد', 'New number'))));
  }
  MX.addTool({ id: 'guess', group: 'tools', icon: '🔢', ar: 'خمّن الرقم من 1 لـ 100', en: 'Guess the number 1-100', run: guessUi });
  MX.feature('guess', 'لعبة تخمين الرقم مع تلميح أعلى/أقل وأحسن نتيجة', 'Number guessing game with higher/lower hints and best score');

  /* ---------- reaction test ---------- */
  var react = G.react = {
    st: 'idle', t0: 0, timer: 0,
    start: function () {
      react.st = 'wait';
      clearTimeout(react.timer);
      react.timer = setTimeout(function () { react.st = 'go'; react.t0 = Date.now(); if (react.onchange) react.onchange(); }, 800 + Math.random() * 1800);
      if (react.onchange) react.onchange();
    },
    hit: function () {
      if (react.st === 'wait') { clearTimeout(react.timer); react.st = 'early'; if (react.onchange) react.onchange(); return -1; }
      if (react.st === 'go') { var ms = Date.now() - react.t0; react.st = 'done'; react.last = ms; if (react.onchange) react.onchange(); return ms; }
      return null;
    }
  };
  function reactUi() {
    var best = MX.get('games.react.best', 0);
    var box = h('button', { type: 'button', class: 'mx-b', style: 'height:120px;font-size:18px;background:#c0392b;color:#fff' }, T('اضغط واستنى الأخضر…', 'Tap and wait for green…'));
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, best ? T('أحسن وقت: ', 'Best: ') + best + 'ms' : '');
    function paint() {
      if (react.st === 'wait') { box.style.background = '#c0392b'; box.textContent = T('استنى…', 'Wait…'); }
      else if (react.st === 'go') { box.style.background = '#27ae60'; box.textContent = T('دوس دلوقتي!', 'Tap NOW!'); }
      else if (react.st === 'early') { box.style.background = '#c0392b'; box.textContent = T('بدري! اضغط تاني', 'Too early! Tap again'); }
      else if (react.st === 'done') {
        box.style.background = '#2980b9'; box.textContent = react.last + 'ms · ' + T('اضغط للإعادة', 'Tap to retry');
        if (!best || react.last < best) { best = react.last; MX.set('games.react.best', best); }
        st.textContent = T('أحسن وقت: ', 'Best: ') + best + 'ms';
      }
    }
    react.onchange = paint;
    box.addEventListener('click', function () {
      if (react.st === 'idle' || react.st === 'done' || react.st === 'early') react.start();
      else react.hit();
      paint();
    });
    MX.modal(T('اختبار سرعة رد الفعل', 'Reaction time test'), h('div', { class: 'mx-col' }, box, st));
  }

  /* ---------- math quiz ---------- */
  var quiz = G.quiz = {
    s: null,
    start: function (n) {
      var qs = [];
      for (var i = 0; i < (n || 5); i++) {
        var a = 2 + Math.floor(Math.random() * 12), b = 2 + Math.floor(Math.random() * 12), op = ['+', '-', '×'][Math.floor(Math.random() * 3)];
        if (op === '-' && b > a) { var t = a; a = b; b = t; }
        qs.push({ q: a + ' ' + op + ' ' + b, a: op === '+' ? a + b : op === '-' ? a - b : a * b });
      }
      quiz.s = { qs: qs, i: 0, ok: 0, done: false };
      return quiz.s;
    },
    answer: function (x) {
      var s = quiz.s; if (!s || s.done) return null;
      var right = x === s.qs[s.i].a;
      if (right) s.ok++;
      s.i++;
      if (s.i >= s.qs.length) s.done = true;
      return { right: right, left: s.qs.length - s.i, done: s.done, score: s.ok };
    }
  };
  function quizUi() {
    quiz.start(5);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:20px;font-weight:700' });
    var pr = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var inp = h('input', { class: 'mx-in', type: 'number', placeholder: '؟' });
    function show() {
      var s = quiz.s;
      if (s.done) { st.textContent = T('خلصت! نتيجتك ', 'Done! Score ') + s.ok + '/' + s.qs.length; inp.disabled = true; return; }
      st.textContent = s.qs[s.i].q + ' = ؟';
      pr.textContent = T('سؤال ', 'Q ') + (s.i + 1) + '/' + s.qs.length + ' · ' + T('صح: ', 'Right: ') + s.ok;
      inp.value = ''; inp.focus();
    }
    function go() { var x = parseInt(inp.value, 10); if (inp.value === '' || isNaN(x)) return; quiz.answer(x); show(); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    show();
    MX.modal(T('كويز حساب سريع', 'Quick math quiz'), h('div', { class: 'mx-col' }, st, pr,
      h('div', { class: 'mx-row' }, inp, h('button', { type: 'button', class: 'mx-b', onclick: go }, T('جاوب', 'Answer'))),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { quiz.start(5); inp.disabled = false; show(); } }, T('كويز جديد', 'New quiz'))));
  }
});
/* guard: archive seen messages, flag deleted ones */
window.__mx && window.__mx.module('guard', function (MX) {
  var h = MX.h, T = MX.T;
  var store = MX.get('guard', {});
  var logObs = null, bodyObs = null, curLog = null;
  function save() {
    var keys = Object.keys(store);
    if (keys.length > 20) { keys.sort(function (a, b) { return (store[a][0] && store[a][0].ts || 0) - (store[b][0] && store[b][0].ts || 0); }); while (keys.length > 20) { delete store[keys.shift()]; } }
    MX.set('guard', store);
  }
  function chatKey() { return (MX.chatName && MX.chatName()) || null; }
  function rec(li) {
    if (!MX.msgInfo || !li || !li.id) return;
    var x = MX.msgInfo(li); if (!x) return;
    var txt = x.text || x.attach; if (!txt) return;
    var c = chatKey(); if (!c) return;
    var a = store[c] || (store[c] = []);
    var old = null;
    for (var i = 0; i < a.length; i++) if (a[i].id === x.id) { old = a[i]; break; }
    if (old) { old.del = 0; old.t = txt; return; }
    a.push({ id: x.id, t: txt, me: x.mine ? 1 : 0, ts: Date.now(), del: 0 });
    if (a.length > 300) a.splice(0, a.length - 300);
    save();
  }
  function scanAll() { MX.$$('li[id^=message-]').forEach(rec); }
  function flagRemoved(li) {
    if (!li || !li.id || li.id.indexOf('message-') !== 0) return;
    var c = chatKey(); if (!c) return;
    var a = store[c]; if (!a) return;
    for (var i = 0; i < a.length; i++) if (a[i].id === li.id && !a[i].del) { a[i].del = 1; save(); MX.toast(T('اتمسحت رسالة — محفوظة في الحارس 🛡', 'A message was deleted — kept in Guard 🛡')); return; }
  }
  function attach(log) {
    if (log === curLog) return;
    if (logObs) logObs.disconnect();
    curLog = log;
    scanAll();
    logObs = new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { if (n.id && n.id.indexOf('message-') === 0) rec(n); n.querySelectorAll && n.querySelectorAll('li[id^=message-]').forEach(rec); } });
        Array.prototype.forEach.call(m.removedNodes, function (n) { if (n.nodeType === 1) flagRemoved(n); });
      });
    });
    logObs.observe(log, { childList: true, subtree: true });
  }
  function boot() {
    var log = MX.$('[role=log]');
    if (log) attach(log);
    if (!bodyObs) bodyObs = new MutationObserver(function () { var l = MX.$('[role=log]'); if (l && l !== curLog) attach(l); if (!l) curLog = null; });
    bodyObs.observe(document.body, { childList: true, subtree: true });
  }
  boot();

  MX.guard = {
    get: function (c) { return store[c] || []; },
    chats: function () { return Object.keys(store); },
    clear: function (c) { if (c) delete store[c]; else MX.set('guard', {}), store = {}; save(); },
    scan: scanAll
  };

  function viewer() {
    var chats = MX.guard.chats();
    if (!chats.length) return MX.toast(T('لسه مفيش رسايل متسجلة. افتح محادثة الأول.', 'Nothing archived yet. Open a chat first.'));
    var list = h('div', { class: 'mx-col' });
    var body = h('div', { class: 'mx-col', style: 'max-height:46vh;overflow:auto' });
    function show(c) {
      body.innerHTML = '';
      var a = MX.guard.get(c);
      body.appendChild(h('div', { class: 'mx-lbl' }, c + ' · ' + a.length + T(' رسالة مسجلة · ', ' archived · ') + a.filter(function (m) { return m.del; }).length + T(' محذوفة', ' deleted')));
      a.slice(-120).reverse().forEach(function (m) {
        var row = h('div', { class: 'mx-row', style: 'border-bottom:1px solid var(--border,#444);padding:5px 2px;gap:6px' },
          h('span', { style: 'opacity:.6;font-size:11px;min-width:14px' }, m.me ? '📤' : '📥'),
          h('span', { style: 'flex:1;word-break:break-word;' + (m.del ? 'text-decoration:line-through;opacity:.75' : '') }, m.t),
          m.del ? h('span', { style: 'color:#e74c3c;font-size:11px;white-space:nowrap' }, T('اتمسحت', 'deleted')) : null);
        body.appendChild(row);
      });
    }
    chats.forEach(function (c) {
      list.appendChild(h('button', { type: 'button', class: 'mx-b sm', onclick: function () { show(c); } }, c + ' (' + MX.guard.get(c).length + ')'));
    });
    MX.modal(T('الحارس: أرشيف الرسايل', 'Guard: message archive'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بيسجل الرسايل اللي بتشوفها على جهازك بس، وبيحتفظ بأي رسالة اتمسحت.', 'Archives messages you see, on this device only, and keeps any deleted one.')),
      h('div', { class: 'mx-row', style: 'flex-wrap:wrap;gap:6px' }, list.children ? Array.prototype.slice.call(list.children) : []),
      body,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.guard.clear(); MX.toast(T('اتمسح الأرشيف', 'Archive cleared')); } }, T('مسح الأرشيف كله', 'Clear whole archive'))));
    show(chats[chats.length - 1]);
  }
  MX.addTool({ id: 'guard', group: 'privacy', icon: '🛡', ar: 'الحارس: أرشيف ورسايل محذوفة', en: 'Guard: archive & deleted messages', run: viewer });
  MX.feature('guard', 'الحارس: أرشيف تلقائي للرسايل اللي تشوفها، وبيحتفظ بالرسايل المحذوفة ويبلغك لما رسالة تتمسح', 'Guard: auto-archive of messages you see; keeps deleted ones and alerts you when a message is deleted');
});
/* study & life pack: flashcards, mood, goals, reading log, homework */
window.__mx && window.__mx.module('study', function (MX) {
  var h = MX.h, T = MX.T;
  function today() { return new Date().toISOString().slice(0, 10); }
  function esc(s) { return String(s == null ? '' : s); }
  var S = MX.study = {};

  /* ---------- flashcards ---------- */
  var fc = S.fc = {
    decks: function () { return MX.get('fc.decks', {}); },
    save: function (d) { MX.set('fc.decks', d); },
    add: function (deck, front, back) {
      var d = fc.decks(); (d[deck] = d[deck] || []).push({ f: esc(front), b: esc(back) }); fc.save(d);
      return d[deck].length;
    },
    del: function (deck, i) { var d = fc.decks(); if (d[deck]) { d[deck].splice(i, 1); if (!d[deck].length) delete d[deck]; fc.save(d); } },
    review: function (deck) {
      var d = fc.decks(); var cards = (d[deck] || []).slice();
      for (var i = cards.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = cards[i]; cards[i] = cards[j]; cards[j] = t; }
      return cards;
    }
  };
  function fcUi() {
    var d = fc.decks(), names = Object.keys(d);
    var body = h('div', { class: 'mx-col' });
    function home() {
      body.innerHTML = ''; d = fc.decks(); names = Object.keys(d);
      var nameIn = h('input', { class: 'mx-in', placeholder: T('اسم مجموعة جديدة (مثال: كلمات إنجليزي)', 'New deck name (e.g. English words)') });
      body.appendChild(h('div', { class: 'mx-row' }, nameIn, h('button', { type: 'button', class: 'mx-b', onclick: function () { if (nameIn.value.trim()) { fc.add(nameIn.value.trim(), T('كارت أول: عدّله', 'First card: edit me'), '—'); home(); } } }, T('أنشئ', 'Create'))));
      if (!names.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش مجموعات لسه', 'No decks yet')));
      names.forEach(function (n) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', null, n + ' (' + d[n].length + ')'),
          h('span', { style: 'display:flex;gap:6px' },
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { manage(n); } }, T('الكروت', 'Cards')),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { review(n); } }, T('راجع ▶', 'Review ▶')))));
      });
    }
    function manage(n) {
      body.innerHTML = ''; d = fc.decks();
      body.appendChild(h('div', { class: 'mx-lbl' }, n));
      var f = h('input', { class: 'mx-in', placeholder: T('السؤال / الكلمة', 'Front / word') }), b = h('input', { class: 'mx-in', placeholder: T('الإجابة / المعنى', 'Back / meaning') });
      body.appendChild(h('div', { class: 'mx-col', style: 'gap:6px' }, f, b, h('button', { type: 'button', class: 'mx-b', onclick: function () { if (f.value.trim()) { fc.add(n, f.value.trim(), b.value.trim() || '—'); manage(n); } } }, T('ضيف كارت', 'Add card'))));
      (d[n] || []).forEach(function (c, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, c.f + ' → ' + c.b),
          h('button', { type: 'button', class: 'mx-b sm', onclick: function () { fc.del(n, i); manage(n); } }, '🗑')));
      });
      body.appendChild(h('button', { type: 'button', class: 'mx-b sm', onclick: home }, T('رجوع', 'Back')));
    }
    function review(n) {
      var cards = fc.review(n), i = 0, flip = false, ok = 0;
      var card = h('button', { type: 'button', class: 'mx-b', style: 'min-height:110px;font-size:19px;white-space:pre-wrap' });
      var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
      function show() {
        if (i >= cards.length) { card.textContent = T('خلصت المراجعة! عرفت ', 'Review done! Knew ') + ok + '/' + cards.length + ' 🎉'; st.textContent = ''; return; }
        card.textContent = flip ? cards[i].b : cards[i].f;
        st.textContent = (i + 1) + '/' + cards.length + (flip ? '' : ' · ' + T('اضغط الكارت للإجابة', 'Tap card for answer'));
      }
      card.addEventListener('click', function () { if (i < cards.length) { if (!flip) flip = true; else { flip = false; i++; } show(); } });
      var knew = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { ok++; flip = false; i++; show(); } }, T('✓ عرفتها', '✓ Knew it'));
      body.innerHTML = '';
      body.append(h('div', { class: 'mx-lbl' }, n), card, h('div', { class: 'mx-row', style: 'justify-content:center' }, knew), st,
        h('button', { type: 'button', class: 'mx-b sm', onclick: home }, T('رجوع', 'Back')));
      show();
    }
    home();
    MX.modal(T('فلاش كاردز للمذاكرة', 'Study flashcards'), body);
  }
  MX.addTool({ id: 'flashcards', group: 'prod', icon: '🎴', ar: 'فلاش كاردز للمذاكرة', en: 'Study flashcards', run: fcUi });
  MX.feature('flashcards', 'فلاش كاردز: مجموعات كروت سؤال وجواب بمراجعة عشوائية وعدّاد عرفتها', 'Flashcards: question/answer decks with shuffled review and a knew-it counter');

  /* ---------- mood tracker ---------- */
  var mood = S.mood = {
    log: function () { return MX.get('mood.log', {}); },
    set: function (m) { var l = mood.log(); l[today()] = m; MX.set('mood.log', l); return Object.keys(l).length; },
    week: function () {
      var l = mood.log(), out = [];
      for (var i = 6; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); out.push([d, l[d] || null]); }
      return out;
    }
  };
  var moods = [['😄', T('مبسوط', 'Happy')], ['🙂', T('كويس', 'Good')], ['😐', T('عادي', 'Meh')], ['😔', T('زعلان', 'Sad')], ['😤', T('متوتر', 'Stressed')]];
  function moodUi() {
    var body = h('div', { class: 'mx-col' });
    var todayM = mood.log()[today()];
    body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('حاسس بإيه النهارده؟', 'How do you feel today?') + (todayM ? ' · ' + todayM : '')));
    body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, moods.map(function (m) {
      return h('button', { type: 'button', class: 'mx-b', style: 'font-size:24px;height:52px;flex:1;padding:0', onclick: function () { mood.set(m[0]); MX.toast(m[0] + ' ' + m[1]); moodUi_rerender(); } }, m[0]);
    })));
    var wk = h('div', { class: 'mx-row', style: 'justify-content:center;gap:8px;font-size:20px' });
    body.appendChild(wk);
    var names = [T('ح', 'Su'), T('ن', 'Mo'), T('ث', 'Tu'), T('ر', 'We'), T('خ', 'Th'), T('ج', 'Fr'), T('س', 'Sa')];
    function moodUi_rerender() {
      wk.innerHTML = '';
      mood.week().forEach(function (x) {
        var dt = new Date(x[0] + 'T00:00:00');
        wk.appendChild(h('div', { class: 'mx-col', style: 'align-items:center;gap:2px' },
          h('span', { style: 'font-size:11px;opacity:.6' }, names[dt.getDay()]),
          h('span', null, x[1] || '·')));
      });
    }
    moodUi_rerender();
    MX.modal(T('مزاجي اليومي', 'Daily mood'), body);
  }
  MX.addTool({ id: 'mood', group: 'prod', icon: '😊', ar: 'مزاجي اليومي', en: 'Daily mood tracker', run: moodUi });
  MX.feature('mood', 'سجل مزاجك اليومي بإيموجي وشوف أسبوعك في سطر واحد', 'Log your daily mood with an emoji and see your week at a glance');

  /* ---------- goals ---------- */
  var goals = S.goals = {
    list: function () { return MX.get('goals.list', []); },
    save: function (l) { MX.set('goals.list', l); },
    add: function (title, target) { var l = goals.list(); l.push({ t: esc(title), target: target || 1, done: 0 }); goals.save(l); return l.length; },
    step: function (i) { var l = goals.list(); if (l[i] && l[i].done < l[i].target) l[i].done++; goals.save(l); return l[i] && l[i].done; },
    del: function (i) { var l = goals.list(); l.splice(i, 1); goals.save(l); }
  };
  function goalsUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var t = h('input', { class: 'mx-in', placeholder: T('هدف جديد (مثال: أذاكر رياضة)', 'New goal (e.g. study math)'), style: 'flex:2' });
      var tg = h('input', { class: 'mx-in', type: 'number', min: '1', value: '7', style: 'flex:1', title: T('الهدف كام مرة', 'How many times') });
      body.appendChild(h('div', { class: 'mx-row' }, t, tg, h('button', { type: 'button', class: 'mx-b', onclick: function () { if (t.value.trim()) { goals.add(t.value.trim(), parseInt(tg.value, 10) || 1); render(); } } }, T('ضيف', 'Add'))));
      var l = goals.list();
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش أهداف لسه', 'No goals yet')));
      l.forEach(function (g, i) {
        var pct = Math.round(100 * g.done / g.target);
        body.appendChild(h('div', { class: 'mx-col', style: 'gap:3px' },
          h('div', { class: 'mx-row', style: 'justify-content:space-between' },
            h('span', null, (g.done >= g.target ? '✅ ' : '') + g.t),
            h('span', { style: 'display:flex;gap:6px;align-items:center' },
              h('span', { class: 'mx-lbl' }, g.done + '/' + g.target),
              h('button', { type: 'button', class: 'mx-b sm', onclick: function () { goals.step(i); render(); } }, '+1'),
              h('button', { type: 'button', class: 'mx-b sm', onclick: function () { goals.del(i); render(); } }, '🗑'))),
          h('div', { style: 'height:6px;background:var(--border,#444);border-radius:3px;overflow:hidden' },
            h('div', { style: 'height:100%;width:' + pct + '%;background:#27ae60;transition:width .3s' }))));
      });
    }
    render();
    MX.modal(T('أهدافي', 'My goals'), body);
  }
  MX.addTool({ id: 'goals', group: 'prod', icon: '🎯', ar: 'أهدافي بشرائط تقدم', en: 'Goals with progress bars', run: goalsUi });
  MX.feature('goals', 'أهداف شخصية بعدّاد مرات وشريط تقدم أخضر', 'Personal goals with a tally and green progress bar');

  /* ---------- reading log ---------- */
  var reads = S.reads = {
    list: function () { return MX.get('reads.list', []); },
    save: function (l) { MX.set('reads.list', l); },
    add: function (title, pages) { var l = reads.list(); l.push({ t: esc(title), pages: pages || 0, read: 0 }); reads.save(l); return l.length; },
    addPages: function (i, n) { var l = reads.list(); if (l[i]) { l[i].read = Math.min(l[i].pages || 1e9, (l[i].read || 0) + n); } reads.save(l); return l[i] && l[i].read; },
    del: function (i) { var l = reads.list(); l.splice(i, 1); reads.save(l); }
  };
  function readsUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var t = h('input', { class: 'mx-in', placeholder: T('اسم الكتاب', 'Book title'), style: 'flex:2' });
      var p = h('input', { class: 'mx-in', type: 'number', min: '1', placeholder: T('الصفحات', 'Pages'), style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row' }, t, p, h('button', { type: 'button', class: 'mx-b', onclick: function () { if (t.value.trim()) { reads.add(t.value.trim(), parseInt(p.value, 10) || 0); render(); } } }, T('ضيف', 'Add'))));
      var l = reads.list();
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش كتب لسه', 'No books yet')));
      l.forEach(function (b, i) {
        var pct = b.pages ? Math.round(100 * (b.read || 0) / b.pages) : 0;
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, (pct >= 100 && b.pages ? '🏅 ' : '📖 ') + b.t + (b.pages ? ' · ' + (b.read || 0) + '/' + b.pages + ' (' + pct + '%)' : '')),
          h('span', { style: 'display:flex;gap:6px' },
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { reads.addPages(i, 10); render(); } }, '+10'),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { reads.del(i); render(); } }, '🗑'))));
      });
    }
    render();
    MX.modal(T('سجل قراءتي', 'My reading log'), body);
  }
  MX.addTool({ id: 'reading', group: 'prod', icon: '📚', ar: 'سجل قراءتي (كتب وصفحات)', en: 'Reading log (books & pages)', run: readsUi });
  MX.feature('reading', 'سجل الكتب اللي بتقراها مع نسبة الإنجاز وميدالية عند الانتهاء', 'Reading log with completion percentage and a medal when finished');

  /* ---------- homework ---------- */
  var hw = S.hw = {
    list: function () { return MX.get('hw.list', []); },
    save: function (l) { MX.set('hw.list', l); },
    add: function (subj, task, due) { var l = hw.list(); l.push({ s: esc(subj), t: esc(task), due: due || '', done: 0 }); hw.save(l); return l.length; },
    toggle: function (i) { var l = hw.list(); if (l[i]) l[i].done = l[i].done ? 0 : 1; hw.save(l); },
    del: function (i) { var l = hw.list(); l.splice(i, 1); hw.save(l); },
    left: function (due) { if (!due) return null; return Math.ceil((new Date(due + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5); }
  };
  function hwUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var s = h('input', { class: 'mx-in', placeholder: T('المادة', 'Subject'), style: 'flex:1' });
      var t = h('input', { class: 'mx-in', placeholder: T('الواجب', 'Task'), style: 'flex:2' });
      var d = h('input', { class: 'mx-in', type: 'date', style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row', style: 'flex-wrap:wrap' }, s, t, d, h('button', { type: 'button', class: 'mx-b', onclick: function () { if (t.value.trim()) { hw.add(s.value.trim() || '-', t.value.trim(), d.value); render(); } } }, T('ضيف', 'Add'))));
      var l = hw.list().slice().sort(function (a, b) { return (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : 1); });
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش واجبات 🎉', 'No homework 🎉')));
      var orig = hw.list();
      l.forEach(function (w) {
        var i = orig.indexOf(w);
        var left = hw.left(w.due);
        var tag = w.done ? '✅' : left === null ? '⬜' : left < 0 ? '🔴 ' + T('فات', 'late') : left === 0 ? '🟠 ' + T('النهارده', 'today') : left === 1 ? '🟡 ' + T('بكرة', 'tmrw') : '🟢 ' + left + 'd';
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1;' + (w.done ? 'text-decoration:line-through;opacity:.6' : '') }, tag + ' ' + w.s + ': ' + w.t),
          h('span', { style: 'display:flex;gap:6px' },
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { hw.toggle(i); render(); } }, w.done ? '↩' : '✓'),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { hw.del(i); render(); } }, '🗑'))));
      });
    }
    render();
    MX.modal(T('واجباتي', 'My homework'), body);
  }
  MX.addTool({ id: 'homework', group: 'prod', icon: '📓', ar: 'واجباتي بمواعيد التسليم', en: 'Homework with due dates', run: hwUi });
  MX.feature('homework', 'واجبات المدرسة مرتبة بموعد التسليم مع إشارات (فات/النهارده/بكرة)', 'School homework sorted by due date with late/today/tomorrow flags');
});
/* 2048, snake, workout log, calories */
window.__mx && window.__mx.module('more2', function (MX) {
  var h = MX.h, T = MX.T;
  var G = MX.games = MX.games || {};

  /* ---------- 2048 ---------- */
  function slide(row) {
    var a = row.filter(function (x) { return x; }), score = 0;
    for (var i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); }
    while (a.length < 4) a.push(0);
    return { row: a, score: score };
  }
  var g48 = G.g2048 = {
    s: null,
    newGame: function () {
      g48.s = { b: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], score: 0, over: false, won: false };
      g48.spawn(); g48.spawn();
      return g48.s;
    },
    spawn: function () {
      var s = g48.s, empty = [];
      s.b.forEach(function (v, i) { if (!v) empty.push(i); });
      if (!empty.length) return false;
      s.b[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
      return true;
    },
    move: function (dir) { // 0 left 1 right 2 up 3 down
      var s = g48.s; if (!s || s.over) return false;
      var old = s.b.join(','), gained = 0;
      function get(r, c) { return s.b[r * 4 + c]; }
      function set(r, c, v) { s.b[r * 4 + c] = v; }
      for (var line = 0; line < 4; line++) {
        var cells = [];
        for (var k = 0; k < 4; k++) cells.push(dir === 0 ? get(line, k) : dir === 1 ? get(line, 3 - k) : dir === 2 ? get(k, line) : get(3 - k, line));
        var res = slide(cells); gained += res.score;
        for (var m = 0; m < 4; m++) { if (dir === 0) set(line, m, res.row[m]); else if (dir === 1) set(line, 3 - m, res.row[m]); else if (dir === 2) set(m, line, res.row[m]); else set(3 - m, line, res.row[m]); }
      }
      if (s.b.join(',') === old) return false;
      s.score += gained; g48.spawn();
      if (s.b.indexOf(2048) > -1) s.won = true;
      var moves = false;
      s.b.forEach(function (v, i) { if (!v) moves = true; var r = Math.floor(i / 4), c = i % 4; if (c < 3 && s.b[i + 1] === v) moves = true; if (r < 3 && s.b[i + 4] === v) moves = true; });
      if (!moves) s.over = true;
      return true;
    },
    slide: slide
  };
  function g48Ui() {
    g48.newGame();
    var best = MX.get('games.2048.best', 0);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var cells = [];
    function draw() {
      var s = g48.s;
      cells.forEach(function (c, i) {
        var v = s.b[i];
        c.textContent = v || '';
        var shade = v ? Math.min(9, Math.log2(v)) : 0;
        c.style.background = v ? 'hsl(' + (28 + shade * 9) + ',70%,' + (62 - shade * 3) + '%)' : 'var(--border,#444)';
        c.style.color = shade > 2 ? '#fff' : 'inherit';
      });
      if (s.score > best) { best = s.score; MX.set('games.2048.best', best); }
      st.textContent = T('النقاط: ', 'Score: ') + s.score + ' · ' + T('أحسن: ', 'Best: ') + best + (s.won ? ' · 🏆' : '') + (s.over ? ' · ' + T('خلصت اللعبة', 'Game over') : '');
    }
    function mv(d) { if (g48.move(d)) draw(); }
    var grid = h('div', { style: 'display:grid;grid-template-columns:repeat(4,60px);gap:6px;justify-content:center;margin:6px 0' });
    for (var i = 0; i < 16; i++) { var c = h('div', { style: 'height:60px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;border-radius:8px;background:var(--border,#444)' }); cells.push(c); grid.appendChild(c); }
    var pad = h('div', { class: 'mx-col', style: 'align-items:center;gap:4px' },
      h('button', { type: 'button', class: 'mx-b', style: 'width:64px', onclick: function () { mv(2); } }, '⬆'),
      h('div', { class: 'mx-row', style: 'gap:4px' },
        h('button', { type: 'button', class: 'mx-b', style: 'width:64px', onclick: function () { mv(0); } }, '➡'),
        h('button', { type: 'button', class: 'mx-b', style: 'width:64px', onclick: function () { mv(3); } }, '⬇'),
        h('button', { type: 'button', class: 'mx-b', style: 'width:64px', onclick: function () { mv(1); } }, '⬅')));
    MX.modal('2048', h('div', { class: 'mx-col' }, grid, st, pad,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { g48.newGame(); draw(); } }, T('لعبة جديدة', 'New game'))));
    draw();
  }
  MX.addTool({ id: 'g2048', group: 'tools', icon: '🔢', ar: 'لعبة 2048', en: '2048 game', run: g48Ui });
  MX.feature('g2048', 'لعبة 2048 بأسهم على الشاشة للموبايل، مع أحسن نتيجة', '2048 with on-screen arrows for mobile, plus a best score');

  /* ---------- snake ---------- */
  var snk = G.snake = {
    s: null,
    newGame: function (n) {
      n = n || 12;
      snk.s = { n: n, body: [[5, 5], [5, 4], [5, 3]], d: [0, 1], food: null, dead: false, eaten: 0 };
      snk.spawn();
      return snk.s;
    },
    spawn: function () {
      var s = snk.s, free = [];
      for (var r = 0; r < s.n; r++) for (var c = 0; c < s.n; c++) if (!s.body.some(function (p) { return p[0] === r && p[1] === c; })) free.push([r, c]);
      if (!free.length) { s.food = null; return; }
      s.food = free[Math.floor(Math.random() * free.length)];
    },
    dir: function (d) {
      var s = snk.s; if (!s) return;
      if (s.d[0] === -d[0] && s.d[1] === -d[1]) return; // no reverse
      s.next = d;
    },
    step: function () {
      var s = snk.s; if (!s || s.dead) return false;
      if (s.next) { s.d = s.next; s.next = null; }
      var head = [s.body[0][0] + s.d[0], s.body[0][1] + s.d[1]];
      if (head[0] < 0 || head[1] < 0 || head[0] >= s.n || head[1] >= s.n || s.body.some(function (p) { return p[0] === head[0] && p[1] === head[1]; })) { s.dead = true; return false; }
      s.body.unshift(head);
      if (s.food && head[0] === s.food[0] && head[1] === s.food[1]) { s.eaten++; snk.spawn(); }
      else s.body.pop();
      return true;
    }
  };
  function snakeUi() {
    snk.newGame(12);
    var best = MX.get('games.snake.best', 0);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var board = h('div', { style: 'display:grid;grid-template-columns:repeat(12,20px);gap:1px;justify-content:center;margin:6px 0' });
    var px = [];
    for (var i = 0; i < 144; i++) { var d = h('div', { style: 'width:20px;height:20px;border-radius:3px;background:var(--border,#3a3a3a)' }); px.push(d); board.appendChild(d); }
    var alive = true;
    function draw() {
      var s = snk.s;
      px.forEach(function (p) { p.style.background = 'var(--border,#3a3a3a)'; });
      if (s.food) px[s.food[0] * 12 + s.food[1]].style.background = '#e74c3c';
      s.body.forEach(function (p, i) { px[p[0] * 12 + p[1]].style.background = i ? '#27ae60' : '#2ecc71'; });
      if (s.eaten > best) { best = s.eaten; MX.set('games.snake.best', best); }
      st.textContent = '🍎 ' + s.eaten + ' · ' + T('أحسن: ', 'Best: ') + best + (s.dead ? ' · ' + T('خسرت! اضغط جديد', 'Dead! Tap new') : '');
    }
    var iv = setInterval(function () { if (!document.body.contains(board)) { clearInterval(iv); return; } if (snk.step()) draw(); else draw(); }, 220);
    function key(e) { var k = e.key; if (k === 'ArrowUp') snk.dir([-1, 0]); else if (k === 'ArrowDown') snk.dir([1, 0]); else if (k === 'ArrowLeft') snk.dir([0, -1]); else if (k === 'ArrowRight') snk.dir([0, 1]); }
    document.addEventListener('keydown', key);
    var pad = h('div', { class: 'mx-col', style: 'align-items:center;gap:4px' },
      h('button', { type: 'button', class: 'mx-b', style: 'width:56px', onclick: function () { snk.dir([-1, 0]); } }, '⬆'),
      h('div', { class: 'mx-row', style: 'gap:4px' },
        h('button', { type: 'button', class: 'mx-b', style: 'width:56px', onclick: function () { snk.dir([0, 1]); } }, '➡'),
        h('button', { type: 'button', class: 'mx-b', style: 'width:56px', onclick: function () { snk.dir([1, 0]); } }, '⬇'),
        h('button', { type: 'button', class: 'mx-b', style: 'width:56px', onclick: function () { snk.dir([0, -1]); } }, '⬅')));
    MX.modal(T('لعبة الثعبان', 'Snake'), h('div', { class: 'mx-col' }, board, st, pad,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { snk.newGame(12); draw(); } }, T('جديد', 'New'))));
    draw();
  }
  MX.addTool({ id: 'snakeg', group: 'tools', icon: '🐍', ar: 'لعبة الثعبان', en: 'Snake game', run: snakeUi });
  MX.feature('snakeg', 'لعبة الثعبان بأزرار على الشاشة وأسهم الكيبورد، مع أحسن نتيجة', 'Snake with on-screen buttons and arrow keys, plus a best score');

  /* ---------- workout log ---------- */
  var gym = MX.gym = {
    list: function () { return MX.get('gym.log', []); },
    save: function (l) { MX.set('gym.log', l); },
    add: function (name, sets, reps, kg) { var l = gym.list(); l.push({ d: new Date().toISOString().slice(0, 10), n: String(name || ''), s: sets || 0, r: reps || 0, k: kg || 0 }); gym.save(l); return l.length; },
    del: function (i) { var l = gym.list(); l.splice(i, 1); gym.save(l); },
    pr: function (name) {
      var best = 0;
      gym.list().forEach(function (e) { if (e.n === name && e.k > best) best = e.k; });
      return best;
    }
  };
  function gymUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var n = h('input', { class: 'mx-in', placeholder: T('التمرين (مثال: عقلة)', 'Exercise (e.g. pull-ups)'), style: 'flex:2' });
      var s = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('مجموعات', 'Sets'), style: 'flex:1' });
      var r = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('عدات', 'Reps'), style: 'flex:1' });
      var k = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: 'kg', style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row', style: 'flex-wrap:wrap' }, n, s, r, k,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (n.value.trim()) { gym.add(n.value.trim(), +s.value || 0, +r.value || 0, +k.value || 0); render(); } } }, T('سجّل', 'Log'))));
      var l = gym.list();
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش تمارين مسجلة', 'No workouts logged')));
      l.slice().reverse().slice(0, 30).forEach(function (e) {
        var i = l.indexOf(e);
        var pr = e.k && e.k >= gym.pr(e.n) && e.k > 0 ? ' 🏆' : '';
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, e.d + ' · ' + e.n + ': ' + e.s + '×' + e.r + (e.k ? ' ×' + e.k + 'kg' : '') + pr),
          h('button', { type: 'button', class: 'mx-b sm', onclick: function () { gym.del(i); render(); } }, '🗑')));
      });
    }
    render();
    MX.modal(T('سجل الجيم', 'Workout log'), body);
  }
  MX.addTool({ id: 'gym', group: 'prod', icon: '🏋', ar: 'سجل الجيم (تمارين وأوزان)', en: 'Workout log (exercises & weights)', run: gymUi });
  MX.feature('gym', 'سجل تمارينك (مجموعات وعدات وأوزان) مع 🏆 على أعلى وزن لكل تمرين', 'Log workouts (sets, reps, weight) with a trophy on each exercise PR');

  /* ---------- calories ---------- */
  var cal = MX.cal = {
    log: function () { return MX.get('cal.log', {}); },
    save: function (l) { MX.set('cal.log', l); },
    add: function (item, kcal) {
      var d = new Date().toISOString().slice(0, 10);
      var l = cal.log(); (l[d] = l[d] || []).push({ n: String(item || ''), k: kcal || 0 }); cal.save(l);
      return l[d].reduce(function (a, x) { return a + x.k; }, 0);
    },
    today: function () { var l = cal.log()[new Date().toISOString().slice(0, 10)] || []; return { items: l, total: l.reduce(function (a, x) { return a + x.k; }, 0) }; },
    del: function (i) { var d = new Date().toISOString().slice(0, 10); var l = cal.log(); if (l[d]) l[d].splice(i, 1); cal.save(l); }
  };
  function calUi() {
    var body = h('div', { class: 'mx-col' });
    var goal = MX.get('cal.goal', 2000);
    function render() {
      body.innerHTML = '';
      var t = cal.today();
      var goalIn = h('input', { class: 'mx-in', type: 'number', value: String(goal), style: 'width:90px' });
      goalIn.addEventListener('change', function () { goal = +goalIn.value || 2000; MX.set('cal.goal', goal); render(); });
      body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:center;align-items:center;gap:6px' },
        h('b', { style: 'font-size:20px' }, String(t.total)), h('span', { class: 'mx-lbl' }, '/'), goalIn, h('span', { class: 'mx-lbl' }, 'kcal')));
      var pct = Math.min(100, Math.round(100 * t.total / goal));
      body.appendChild(h('div', { style: 'height:8px;background:var(--border,#444);border-radius:4px;overflow:hidden' },
        h('div', { style: 'height:100%;width:' + pct + '%;background:' + (t.total > goal ? '#e74c3c' : '#27ae60') })));
      var n = h('input', { class: 'mx-in', placeholder: T('الأكلة', 'Food'), style: 'flex:2' });
      var k = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: 'kcal', style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row' }, n, k,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (n.value.trim() && +k.value > 0) { cal.add(n.value.trim(), +k.value); render(); } } }, T('ضيف', 'Add'))));
      t.items.forEach(function (x, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, x.n + ' · ' + x.k),
          h('button', { type: 'button', class: 'mx-b sm', onclick: function () { cal.del(i); render(); } }, '🗑')));
      });
    }
    render();
    MX.modal(T('سعرات النهارده', "Today's calories"), body);
  }
  MX.addTool({ id: 'calories', group: 'prod', icon: '🍎', ar: 'عدّاد سعرات اليوم', en: 'Daily calorie counter', run: calUi });
  MX.feature('calories', 'عدّاد سعرات يومي بهدف قابل للتعديل وشريط يحمر لو عديته', 'Daily calorie counter with an adjustable goal and a bar that turns red past it');
});
/* savings, wishlist, debts, grades, weekly timetable */
window.__mx && window.__mx.module('life2', function (MX) {
  var h = MX.h, T = MX.T;
  var L = MX.life2 = {};

  /* ---------- savings jar ---------- */
  var sav = L.sav = {
    get: function () { return MX.get('sav.jar', { goal: 1000, name: '', ops: [] }); },
    save: function (j) { MX.set('sav.jar', j); },
    add: function (amount, note) { var j = sav.get(); j.ops.push({ a: amount, n: String(note || ''), d: new Date().toISOString().slice(0, 10) }); sav.save(j); return sav.total(); },
    total: function () { return sav.get().ops.reduce(function (a, x) { return a + x.a; }, 0); },
    setGoal: function (g, name) { var j = sav.get(); j.goal = g; if (name != null) j.name = name; sav.save(j); }
  };
  function savUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var j = sav.get(), tot = sav.total(), pct = Math.min(100, Math.round(100 * tot / (j.goal || 1)));
      var gIn = h('input', { class: 'mx-in', type: 'number', value: String(j.goal), style: 'width:100px' });
      var nIn = h('input', { class: 'mx-in', value: j.name || '', placeholder: T('بتوفر لإيه؟', 'Saving for?'), style: 'flex:1' });
      function gl() { sav.setGoal(+gIn.value || 1000, nIn.value.trim()); render(); }
      gIn.addEventListener('change', gl); nIn.addEventListener('change', gl);
      body.appendChild(h('div', { class: 'mx-row' }, nIn, gIn));
      body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:22px;font-weight:800' }, tot + ' / ' + j.goal + (tot >= j.goal ? ' 🎉' : '')));
      body.appendChild(h('div', { style: 'height:10px;background:var(--border,#444);border-radius:5px;overflow:hidden' },
        h('div', { style: 'height:100%;width:' + pct + '%;background:#f1c40f' })));
      var a = h('input', { class: 'mx-in', type: 'number', placeholder: T('المبلغ', 'Amount'), style: 'flex:1' });
      var nt = h('input', { class: 'mx-in', placeholder: T('ملاحظة', 'Note'), style: 'flex:2' });
      body.appendChild(h('div', { class: 'mx-row' }, a, nt,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (+a.value) { sav.add(+a.value, nt.value.trim()); render(); } } }, '➕'),
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (+a.value) { sav.add(-Math.abs(+a.value), nt.value.trim() || T('سحب', 'withdraw')); render(); } } }, '➖')));
      j.ops.slice().reverse().slice(0, 20).forEach(function (o) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, o.d + ' ' + o.n),
          h('b', { style: 'color:' + (o.a < 0 ? '#e74c3c' : '#27ae60') }, (o.a > 0 ? '+' : '') + o.a)));
      });
    }
    render();
    MX.modal(T('حصالتي 🐷', 'My savings jar 🐷'), body);
  }
  MX.addTool({ id: 'savings', group: 'prod', icon: '🐷', ar: 'حصالتي: ادخار بهدف', en: 'Savings jar with a goal', run: savUi });
  MX.feature('savings', 'حصالة بإيداع وسحب وهدف وشريط تقدم أصفر', 'Savings jar with deposits, withdrawals, a goal and a yellow progress bar');

  /* ---------- wishlist ---------- */
  var wish = L.wish = {
    list: function () { return MX.get('wish.list', []); },
    save: function (l) { MX.set('wish.list', l); },
    add: function (name, price, url) { var l = wish.list(); l.push({ n: String(name || ''), p: price || 0, u: String(url || ''), got: 0 }); wish.save(l); return l.length; },
    toggle: function (i) { var l = wish.list(); if (l[i]) l[i].got = l[i].got ? 0 : 1; wish.save(l); },
    del: function (i) { var l = wish.list(); l.splice(i, 1); wish.save(l); },
    total: function () { return wish.list().filter(function (w) { return !w.got; }).reduce(function (a, x) { return a + x.p; }, 0); }
  };
  function wishUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('إجمالي اللي ناقص: ', 'Remaining total: ') + wish.total()));
      var n = h('input', { class: 'mx-in', placeholder: T('الحاجة اللي عايزها', 'What you want'), style: 'flex:2' });
      var p = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('السعر', 'Price'), style: 'flex:1' });
      var u = h('input', { class: 'mx-in', placeholder: T('لينك (اختياري)', 'Link (optional)'), style: 'flex:2' });
      body.appendChild(h('div', { class: 'mx-row', style: 'flex-wrap:wrap' }, n, p, u,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (n.value.trim()) { wish.add(n.value.trim(), +p.value || 0, u.value.trim()); render(); } } }, T('ضيف', 'Add'))));
      wish.list().forEach(function (w, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1;' + (w.got ? 'text-decoration:line-through;opacity:.6' : '') }, (w.got ? '✅ ' : '🎁 ') + w.n + (w.p ? ' · ' + w.p : '')),
          h('span', { style: 'display:flex;gap:6px' },
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { wish.toggle(i); render(); } }, w.got ? '↩' : '✓'),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { wish.del(i); render(); } }, '🗑'))));
      });
    }
    render();
    MX.modal(T('قايمة أمنياتي', 'My wishlist'), body);
  }
  MX.addTool({ id: 'wishlist', group: 'prod', icon: '🎁', ar: 'قايمة أمنياتي بالأسعار', en: 'Wishlist with prices', run: wishUi });
  MX.feature('wishlist', 'قايمة أمنيات بأسعار وإجمالي الباقي وتعليم اللي اتجاب', 'Wishlist with prices, a remaining total, and bought checkmarks');

  /* ---------- debts ---------- */
  var debt = L.debt = {
    list: function () { return MX.get('debt.list', []); },
    save: function (l) { MX.set('debt.list', l); },
    add: function (person, amount, mine) { var l = debt.list(); l.push({ p: String(person || ''), a: amount || 0, mine: mine ? 1 : 0, done: 0, d: new Date().toISOString().slice(0, 10) }); debt.save(l); return l.length; },
    settle: function (i) { var l = debt.list(); if (l[i]) l[i].done = 1; debt.save(l); },
    del: function (i) { var l = debt.list(); l.splice(i, 1); debt.save(l); },
    sums: function () {
      var owed = 0, owe = 0;
      debt.list().forEach(function (d) { if (d.done) return; if (d.mine) owe += d.a; else owed += d.a; });
      return { owed: owed, owe: owe };
    }
  };
  function debtUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var s = debt.sums();
      body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-around' },
        h('span', null, T('لي: ', 'Owed to me: '), h('b', { style: 'color:#27ae60' }, String(s.owed))),
        h('span', null, T('عليّ: ', 'I owe: '), h('b', { style: 'color:#e74c3c' }, String(s.owe)))));
      var p = h('input', { class: 'mx-in', placeholder: T('مين', 'Who'), style: 'flex:2' });
      var a = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('المبلغ', 'Amount'), style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row' }, p, a,
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (p.value.trim() && +a.value > 0) { debt.add(p.value.trim(), +a.value, false); render(); } } }, T('لي', 'To me')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (p.value.trim() && +a.value > 0) { debt.add(p.value.trim(), +a.value, true); render(); } } }, T('عليّ', 'I owe'))));
      debt.list().forEach(function (d, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between;' + (d.done ? 'opacity:.5' : '') },
          h('span', { style: 'flex:1' }, (d.done ? '✅ ' : d.mine ? '🔴 ' : '🟢 ') + d.p + ' · ' + d.a + ' · ' + d.d),
          h('span', { style: 'display:flex;gap:6px' },
            !d.done ? h('button', { type: 'button', class: 'mx-b sm', onclick: function () { debt.settle(i); render(); } }, T('اتسدد', 'Settle')) : null,
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { debt.del(i); render(); } }, '🗑'))));
      });
    }
    render();
    MX.modal(T('فلوس عند الناس', 'Money with people'), body);
  }
  MX.addTool({ id: 'debts', group: 'prod', icon: '🤝', ar: 'فلوس ليا وعليّا', en: 'Money owed to me / by me', run: debtUi });
  MX.feature('debts', 'سجل الفلوس اللي ليك وعليك عند الناس مع إجمالي كل جهة', 'Track money people owe you and you owe them, with totals');

  /* ---------- grades ---------- */
  var grd = L.grd = {
    list: function () { return MX.get('grd.list', []); },
    save: function (l) { MX.set('grd.list', l); },
    add: function (subj, score, max) { var l = grd.list(); l.push({ s: String(subj || ''), v: score || 0, m: max || 100, d: new Date().toISOString().slice(0, 10) }); grd.save(l); return l.length; },
    del: function (i) { var l = grd.list(); l.splice(i, 1); grd.save(l); },
    avg: function () {
      var l = grd.list(); if (!l.length) return 0;
      var v = 0, m = 0;
      l.forEach(function (g) { v += g.v; m += g.m; });
      return m ? Math.round(1000 * v / m) / 10 : 0;
    }
  };
  function grdUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var avg = grd.avg();
      body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:20px;font-weight:800' },
        T('المتوسط: ', 'Average: ') + avg + '% ' + (avg >= 85 ? '🌟' : avg >= 60 ? '👍' : avg ? '💪' : '')));
      var s = h('input', { class: 'mx-in', placeholder: T('المادة', 'Subject'), style: 'flex:2' });
      var v = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('الدرجة', 'Score'), style: 'flex:1' });
      var m = h('input', { class: 'mx-in', type: 'number', min: '1', value: '100', style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row' }, s, v, m,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (s.value.trim()) { grd.add(s.value.trim(), +v.value || 0, +m.value || 100); render(); } } }, T('ضيف', 'Add'))));
      grd.list().slice().reverse().forEach(function (g) {
        var i = grd.list().indexOf(g), pct = g.m ? Math.round(100 * g.v / g.m) : 0;
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, g.s + ' · ' + g.v + '/' + g.m + ' (' + pct + '%)'),
          h('button', { type: 'button', class: 'mx-b sm', onclick: function () { grd.del(i); render(); } }, '🗑')));
      });
    }
    render();
    MX.modal(T('درجاتي', 'My grades'), body);
  }
  MX.addTool({ id: 'grades', group: 'prod', icon: '📊', ar: 'سجل الدرجات والمتوسط', en: 'Grades log & average', run: grdUi });
  MX.feature('grades', 'سجل درجات المواد مع النسبة لكل مادة والمتوسط العام', 'Grades log with per-subject percentage and an overall average');

  /* ---------- weekly timetable ---------- */
  var tt = L.tt = {
    get: function () { return MX.get('tt.grid', {}); },
    set: function (day, slot, txt) { var g = tt.get(); (g[day] = g[day] || {})[slot] = txt; MX.set('tt.grid', g); }
  };
  var days = [T('السبت', 'Sat'), T('الأحد', 'Sun'), T('الاتنين', 'Mon'), T('التلات', 'Tue'), T('الأربع', 'Wed'), T('الخميس', 'Thu'), T('الجمعة', 'Fri')];
  function ttUi() {
    var body = h('div', { class: 'mx-col' });
    var g = tt.get();
    var tbl = h('div', { style: 'overflow-x:auto' });
    var table = h('table', { style: 'border-collapse:collapse;width:100%;font-size:12px;table-layout:fixed' });
    var head = h('tr', null, h('th', { style: 'padding:4px' }, '#'));
    days.forEach(function (d) { head.appendChild(h('th', { style: 'padding:4px;border-bottom:1px solid var(--border,#444)' }, d)); });
    table.appendChild(head);
    for (var slot = 1; slot <= 6; slot++) (function (slot) {
      var tr = h('tr', null, h('td', { style: 'padding:2px;opacity:.6' }, String(slot)));
      days.forEach(function (d) {
        var inp = h('input', { class: 'mx-in', style: 'width:100%;min-width:0;padding:4px;font-size:12px;box-sizing:border-box', value: (g[d] && g[d][slot]) || '' });
        inp.addEventListener('change', function () { tt.set(d, slot, inp.value); });
        tr.appendChild(h('td', { style: 'padding:2px' }, inp));
      });
      table.appendChild(tr);
    })(slot);
    tbl.appendChild(table);
    body.appendChild(tbl);
    body.appendChild(h('div', { class: 'mx-lbl' }, T('اكتب في أي خانة، بتحفظ لوحدها.', 'Type in any cell, it saves automatically.')));
    MX.modal(T('جدول أسبوعي', 'Weekly timetable'), body);
  }
  MX.addTool({ id: 'timetable', group: 'prod', icon: '🗓', ar: 'جدول أسبوعي (حصص/مذاكرة)', en: 'Weekly timetable', run: ttUi });
  MX.feature('timetable', 'جدول أسبوعي ٧ أيام × ٦ خانات بيتحفظ تلقائي، مناسب للحصص والمذاكرة', 'Weekly 7-day × 6-slot timetable that saves automatically');
});
/* party games: chess clock, score keeper, truth or dare, would you rather, trivia, hangman */
window.__mx && window.__mx.module('party', function (MX) {
  var h = MX.h, T = MX.T;
  var P = MX.party = {};

  /* ---------- chess clock ---------- */
  var cc = P.cc = {
    s: null,
    start: function (mins) {
      cc.stop();
      cc.s = { t: [mins * 60, mins * 60], turn: -1, last: 0, iv: 0 };
      return cc.s;
    },
    tap: function (side) {
      var s = cc.s; if (!s) return null;
      if (s.turn === -1) { s.turn = 1 - side; s.last = Date.now(); }
      else if (s.turn === side) { s.turn = 1 - side; s.last = Date.now(); }
      if (!s.iv) s.iv = setInterval(cc.tick, 250);
      return s.turn;
    },
    tick: function () {
      var s = cc.s; if (!s || s.turn === -1) return;
      var now = Date.now(), dt = (now - s.last) / 1000; s.last = now;
      s.t[s.turn] = Math.max(0, s.t[s.turn] - dt);
      if (s.t[s.turn] === 0) { cc.stop(); s.dead = s.turn; }
      if (cc.ontick) cc.ontick();
    },
    stop: function () { if (cc.s && cc.s.iv) clearInterval(cc.s.iv); if (cc.s) cc.s.iv = 0; },
    fmt: function (sec) { var m = Math.floor(sec / 60), x = Math.floor(sec % 60); return m + ':' + (x < 10 ? '0' : '') + x; }
  };
  function ccUi() {
    cc.start(5);
    var btns = [0, 1].map(function (side) {
      return h('button', { type: 'button', class: 'mx-b', style: 'height:90px;font-size:30px;font-weight:800;flex:1', onclick: function () { cc.tap(side); paint(); } });
    });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اضغط ساعتك بعد نقلتك (٥ دقايق لكل واحد)', 'Tap your clock after your move (5 min each)'));
    function paint() {
      var s = cc.s;
      btns.forEach(function (b, i) {
        b.textContent = cc.fmt(s.t[i]);
        b.style.background = s.dead === i ? '#c0392b' : s.turn === i ? '#27ae60' : 'var(--border,#444)';
        b.style.color = s.turn === i || s.dead === i ? '#fff' : 'inherit';
      });
      if (s.dead != null) st.textContent = T('انتهى الوقت! ⏰', 'Time out! ⏰');
    }
    cc.ontick = paint;
    var mins = h('input', { class: 'mx-in', type: 'number', value: '5', style: 'width:70px' });
    MX.modal(T('ساعة الشطرنج', 'Chess clock'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'gap:8px' }, btns), st,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, mins,
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { cc.start(+mins.value || 5); paint(); } }, T('إعادة', 'Reset')))));
    paint();
  }

  /* ---------- score keeper ---------- */
  var sk = P.sk = {
    s: null,
    start: function (a, b) { sk.s = { names: [a || T('إحنا', 'Us'), b || T('هما', 'Them')], pts: [0, 0] }; return sk.s; },
    add: function (side, n) { if (!sk.s) sk.start(); sk.s.pts[side] = Math.max(0, sk.s.pts[side] + n); return sk.s.pts[side]; }
  };
  function skUi() {
    if (!sk.s) sk.start();
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:15px' });
    function render() {
      body.innerHTML = '';
      var s = sk.s;
      s.names.forEach(function (nm, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between;align-items:center' },
          h('b', { style: 'font-size:17px;flex:1' }, nm),
          h('span', { style: 'display:flex;gap:6px;align-items:center' },
            h('button', { type: 'button', class: 'mx-b', style: 'width:44px', onclick: function () { sk.add(i, -1); render(); } }, '−'),
            h('b', { style: 'font-size:26px;min-width:44px;text-align:center' }, String(s.pts[i])),
            h('button', { type: 'button', class: 'mx-b', style: 'width:44px', onclick: function () { sk.add(i, 1); render(); } }, '+'))));
      });
      var na = h('input', { class: 'mx-in', value: s.names[0], style: 'flex:1' });
      var nb = h('input', { class: 'mx-in', value: s.names[1], style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, na, nb,
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { sk.start(na.value.trim() || s.names[0], nb.value.trim() || s.names[1]); render(); } }, T('ماتش جديد', 'New match')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert('🏁 ' + s.names[0] + ' ' + s.pts[0] + ' - ' + s.pts[1] + ' ' + s.names[1]); MX.toast(T('اتنسخت للرسالة', 'Copied to message')); } }, T('ابعت النتيجة', 'Send score'))));
    }
    var body = h('div', { class: 'mx-col' });
    render();
    MX.modal(T('عدّاد النقاط', 'Score keeper'), body);
  }
  MX.addTool({ id: 'score', group: 'tools', icon: '🏆', ar: 'عدّاد نقاط للماتشات', en: 'Score keeper for matches', run: skUi });
  MX.feature('score', 'عدّاد نقاط لفريقين بأسماء قابلة للتعديل وزرار يبعت النتيجة في الرسالة', 'Two-team score keeper with editable names and a send-the-score button');

  /* ---------- truth or dare (clean) ---------- */
  var truths = ['إيه أكتر حاجة محرجة حصلتلك في المدرسة؟', 'مين آخر شخص بعتلهم رسالة وإيه كانت؟', 'إيه أكلة بتكرهها وبتضطر تاكلها؟', 'إيه أكتر كذبة بريئة قلتها؟', 'لو تقدر تبدل حياتك بحد ليوم واحد، مين؟', 'إيه أغرب عادة عندك؟', 'إيه آخر حاجة دوّرت عليها في موبايلك؟', 'إيه أكتر فيلم عيّطت فيه؟', 'إيه الحاجة اللي بتخاف منها لحد دلوقتي؟', 'لو كسبت مليون جنيه، أول حاجة هتشتريها إيه؟'];
  var dares = ['قلد صوت حيوان لحد ما حد يخمنه', 'اتكلم بلهجة مختلفة لمدة دقيقتين', 'اعمل ١٠ عدة ضغط دلوقتي', 'غنّي أغنية بصوت عالي', 'امشي بطريقة مضحكة لآخر الأوضة ورجع', 'احكي نكتة، لو محدش ضحك اعملها تاني', 'اتصور بفلتر مضحك وابعته في الجروب', 'اقلب صورتك الشخصية لصورة كرتون لمدة ساعة', 'اتكلم من غير حرف السين لمدة ٥ دقايق', 'ارقص ٣٠ ثانية من غير مزيكا'];
  P.tod = { pick: function (kind) { var a = kind === 'd' ? dares : truths; return a[Math.floor(Math.random() * a.length)]; }, counts: function () { return [truths.length, dares.length]; } };
  function todUi() {
    var card = h('div', { class: 'mx-b', style: 'min-height:100px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:18px;padding:16px;white-space:pre-wrap' }, T('اختار: حقيقة ولا تحدي؟', 'Pick: truth or dare?'));
    MX.modal(T('حقيقة ولا تحدي', 'Truth or dare'), h('div', { class: 'mx-col' }, card,
      h('div', { class: 'mx-row', style: 'gap:8px' },
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { card.textContent = '💬 ' + P.tod.pick('t'); } }, T('حقيقة 💬', 'Truth 💬')),
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { card.textContent = '🔥 ' + P.tod.pick('d'); } }, T('تحدي 🔥', 'Dare 🔥'))),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (card.textContent.length > 4) { MX.insert(card.textContent); MX.toast(T('اتنسخت للرسالة', 'Copied to message')); } } }, T('ابعتها في الشات', 'Send to chat'))));
  }
  MX.addTool({ id: 'truthdare', group: 'tools', icon: '🎭', ar: 'حقيقة ولا تحدي (نضيف)', en: 'Truth or dare (clean)', run: todUi });
  MX.feature('truthdare', 'لعبة حقيقة ولا تحدي بأسئلة وتحديات نضيفة ومناسبة، وزرار يبعتها في الشات', 'Truth or dare with clean questions and dares, plus a send-to-chat button');

  /* ---------- would you rather ---------- */
  var wyr = ['تقدر تطير 🕊 ولا تبقى غير مرئي 👻؟', 'تعيش من غير نت سنة 📵 ولا من غير موسيقى للأبد 🎵؟', 'تكون أشطر واحد في الفصل 🤓 ولا أشهر واحد 😎؟', 'تاكل بيتزا كل يوم 🍕 ولا برجر كل يوم 🍔؟', 'تسافر للماضي ⏪ ولا للمستقبل ⏩؟', 'تكون غني ومشهور 💰 ولا سعيد ومحدش يعرفك 😊؟', 'تلعب كورة مع منتخب بلدك ⚽ ولا تغني في حفلة كبيرة 🎤؟', 'تعيش جنب البحر 🌊 ولا في الجبل ⛰؟', 'تقرا الأفكار 🧠 ولا تختفي وقت ما تحب 🫥؟', 'تفضل صغير للأبد 🧒 ولا تكبر دلوقتي حالا 🧔؟', 'موبايلك يفضل ١٪ شحن للأبد 🔋 ولا يشتغل بس وانت واقف 🧍؟', 'تاكل أحلى أكلة كل يوم بس نفس الأكلة 😋 ولا أكل عادي بس متنوع 🍱؟'];
  P.wyr = { pick: function () { return wyr[Math.floor(Math.random() * wyr.length)]; }, count: wyr.length };
  function wyrUi() {
    var card = h('div', { class: 'mx-b', style: 'min-height:100px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:18px;padding:16px' }, T('اضغط سؤال جديد', 'Tap new question'));
    MX.modal(T('تفضّل إيه؟', 'Would you rather'), h('div', { class: 'mx-col' }, card,
      h('div', { class: 'mx-row', style: 'gap:8px' },
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { card.textContent = '🤔 ' + P.wyr.pick(); } }, T('سؤال جديد 🎲', 'New question 🎲')),
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { if (card.textContent.length > 4) { MX.insert(card.textContent + '\n1️⃣ ولا 2️⃣؟'); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } } }, T('ابعتها في الشات', 'Send to chat')))));
  }
  MX.addTool({ id: 'wyr', group: 'tools', icon: '🤔', ar: 'تفضل إيه؟ أسئلة للجروبات', en: 'Would you rather questions', run: wyrUi });
  MX.feature('wyr', 'أسئلة "تفضل إيه؟" للجروبات مع زرار إرسال بصيغة تصويت ١ ولا ٢', 'Would-you-rather questions with a send-as-poll button (1 or 2)');

  /* ---------- trivia ---------- */
  var triv = [
    { q: 'إيه أكبر كوكب في المجموعة الشمسية؟', a: ['المشتري', 'زحل', 'المريخ'], c: 0 },
    { q: 'كام لاعب في فريق كرة القدم جوه الملعب؟', a: ['11', '10', '12'], c: 0 },
    { q: 'عاصمة اليابان إيه؟', a: ['طوكيو', 'بكين', 'سول'], c: 0 },
    { q: 'إيه أسرع حيوان بري؟', a: ['الفهد', 'الأسد', 'الحصان'], c: 0 },
    { q: 'الحديد بيصدي لما يتعرض لإيه؟', a: ['الهوا والمية', 'الشمس بس', 'التلج بس'], c: 0 },
    { q: 'كام قارة في العالم؟', a: ['7', '5', '6'], c: 0 },
    { q: 'إيه اللغة الأكثر تحدثًا في العالم بعدد المتحدثين الأصليين؟', a: ['الصينية', 'الإنجليزية', 'الإسبانية'], c: 0 },
    { q: 'مين رسم الموناليزا؟', a: ['دافينشي', 'بيكاسو', 'فان جوخ'], c: 0 },
    { q: 'الضوء بياخد قد إيه من الشمس للأرض؟', a: ['حوالي 8 دقايق', 'ثانية واحدة', 'يوم كامل'], c: 0 },
    { q: 'أكبر محيط في العالم؟', a: ['الهادي', 'الأطلسي', 'الهندي'], c: 0 },
    { q: 'رمز الأكسجين الكيميائي؟', a: ['O', 'Ox', 'OG'], c: 0 },
    { q: 'كام دقيقة في ماتش كورة قدم (الوقت الأصلي)؟', a: ['90', '80', '100'], c: 0 }
  ];
  var tv = P.trivia = {
    s: null,
    start: function (n) {
      var qs = triv.slice();
      for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = qs[i]; qs[i] = qs[j]; qs[j] = t; }
      tv.s = { qs: qs.slice(0, n || 5), i: 0, ok: 0, done: false };
      return tv.s;
    },
    answer: function (pick) {
      var s = tv.s; if (!s || s.done) return null;
      var right = pick === s.qs[s.i].c;
      if (right) s.ok++;
      s.i++;
      if (s.i >= s.qs.length) s.done = true;
      return { right: right, done: s.done, score: s.ok };
    }
  };
  function triviaUi() {
    tv.start(5);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var qEl = h('div', { style: 'font-size:17px;font-weight:700;text-align:center;min-height:44px' });
    var opts = h('div', { class: 'mx-col', style: 'gap:6px' });
    function show() {
      var s = tv.s;
      if (s.done) { qEl.textContent = T('خلصت! نتيجتك ', 'Done! Score ') + s.ok + '/' + s.qs.length + (s.ok === s.qs.length ? ' 🏆' : ''); opts.innerHTML = ''; st.textContent = ''; return; }
      qEl.textContent = s.qs[s.i].q;
      st.textContent = T('سؤال ', 'Q ') + (s.i + 1) + '/' + s.qs.length + ' · ' + T('صح: ', 'Right: ') + s.ok;
      opts.innerHTML = '';
      s.qs[s.i].a.forEach(function (a, i) {
        opts.appendChild(h('button', { type: 'button', class: 'mx-b', onclick: function () { tv.answer(i); show(); } }, a));
      });
    }
    show();
    MX.modal(T('أسئلة عامة', 'Trivia'), h('div', { class: 'mx-col' }, qEl, st, opts,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { tv.start(5); show(); } }, T('أسئلة جديدة', 'New questions'))));
  }

  /* ---------- hangman ---------- */
  var hmWords = ['برمجة', 'موبايل', 'مدرسة', 'كورة', 'بيتزا', 'صاحب', 'مذاكرة', 'لعبة', 'فيلم', 'سفر', 'قطار', 'بحر', 'جبل', 'قهوة', 'كتاب'];
  var hm = P.hm = {
    s: null,
    start: function () {
      var w = hmWords[Math.floor(Math.random() * hmWords.length)];
      hm.s = { w: w, got: {}, wrong: 0, max: 6, done: false, won: false };
      return hm.s;
    },
    guess: function (ch) {
      var s = hm.s; if (!s || s.done || s.got[ch]) return null;
      s.got[ch] = 1;
      if (s.w.indexOf(ch) === -1) s.wrong++;
      var won = s.w.split('').every(function (c) { return c === ' ' || s.got[c]; });
      if (won) { s.done = true; s.won = true; }
      if (s.wrong >= s.max) s.done = true;
      return { won: s.won, done: s.done, wrong: s.wrong };
    },
    shown: function () {
      var s = hm.s; if (!s) return '';
      return s.w.split('').map(function (c) { return c === ' ' ? ' ' : s.got[c] ? c : 'ـ'; }).join(' ');
    }
  };
  var arLetters = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('');
  function hmUi() {
    hm.start();
    var word = h('div', { style: 'font-size:26px;font-weight:800;text-align:center;letter-spacing:2px;min-height:36px' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var kb = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center' });
    var btns = {};
    function paint() {
      var s = hm.s;
      word.textContent = hm.shown();
      st.textContent = T('غلطات: ', 'Wrong: ') + s.wrong + '/' + s.max + (s.done ? (s.won ? ' · ' + T('كسبت! 🎉', 'You win! 🎉') : ' · ' + T('خسرت! الكلمة كانت: ', 'Lost! Word was: ') + s.w) : '');
      arLetters.forEach(function (c) { if (btns[c]) btns[c].disabled = !!s.got[c] || s.done; });
    }
    arLetters.forEach(function (c) {
      btns[c] = h('button', { type: 'button', class: 'mx-b sm', style: 'width:36px;height:36px;padding:0', onclick: function () { hm.guess(c); paint(); } }, c);
      kb.appendChild(btns[c]);
    });
    paint();
    MX.modal(T('لعبة الجلاد', 'Hangman'), h('div', { class: 'mx-col' }, word, st, kb,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { hm.start(); paint(); } }, T('كلمة جديدة', 'New word'))));
  }
  MX.addTool({ id: 'hangman', group: 'tools', icon: '🔤', ar: 'لعبة الجلاد (كلمات عربي)', en: 'Hangman (Arabic words)', run: hmUi });
  MX.feature('hangman', 'لعبة الجلاد بكلمات عربية وكيبورد حروف على الشاشة، ٦ غلطات', 'Hangman with Arabic words and an on-screen letter keyboard, six misses');
});
/* piano, focus noise, screen time, read-later, dictation */
