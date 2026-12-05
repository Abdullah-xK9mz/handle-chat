/* Message tools engine, part 3 of 3: study, money, health, calculators, games and app tools. */
window.__mx && window.__mx.module('audio', function (MX) {
  var h = MX.h, T = MX.T;

  /* ---------- shared audio ctx ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null;
  function ctx() { if (!AC) return null; if (!actx) actx = new AC(); return actx; }
  MX.audio = {
    ok: !!AC,
    play: function (freq, dur, type) {
      var c = ctx(); if (!c) return false;
      try {
        var o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.25, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + (dur || 0.5));
        o.connect(g); g.connect(c.destination);
        o.start(); o.stop(c.currentTime + (dur || 0.5));
        return true;
      } catch (e) { return false; }
    }
  };

  /* ---------- mini piano ---------- */
  var notes = [['دو', 261.6], ['ري', 293.7], ['مي', 329.6], ['فا', 349.2], ['صول', 392.0], ['لا', 440.0], ['سي', 493.9], ['دو+', 523.3]];
  function pianoUi() {
    if (!MX.audio.ok) return MX.toast(T('الصوت مش مدعوم في المتصفح ده', 'Audio not supported in this browser'));
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, ' ');
    MX.modal(T('بيانو صغير 🎹', 'Mini piano 🎹'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'gap:4px;justify-content:center;flex-wrap:wrap' }, notes.map(function (n) {
        return h('button', {
          type: 'button', class: 'mx-b', style: 'height:90px;width:40px;padding:0;font-size:12px', onclick: function () {
            MX.audio.play(n[1], 0.7); st.textContent = n[0] + ' · ' + n[1] + 'Hz';
          }
        }, n[0]);
      })), st));
  }

  /* ---------- focus noise ---------- */
  var noise = { src: null, on: false, kind: '' };
  MX.noise = noise;
  noise.start = function (kind) {
    var c = ctx(); if (!c) return false;
    noise.stop();
    try {
      var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (kind === 'pink') { last = 0.98 * last + 0.02 * w; d[i] = last * 3; }
        else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else d[i] = w * 0.5;
      }
      var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      var g = c.createGain(); g.gain.value = 0.15;
      src.connect(g); g.connect(c.destination);
      src.start();
      noise.src = src; noise.on = true; noise.kind = kind;
      return true;
    } catch (e) { return false; }
  };
  noise.stop = function () { if (noise.src) { try { noise.src.stop(); } catch (e) {} noise.src = null; } noise.on = false; };
  function noiseUi() {
    if (!MX.audio.ok) return MX.toast(T('الصوت مش مدعوم في المتصفح ده', 'Audio not supported in this browser'));
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اختار نوع الضوضاء للتركيز', 'Pick a noise type to focus'));
    function mk(kind, label) {
      return h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { if (noise.start(kind)) st.textContent = label + ' ▶'; else st.textContent = T('تعذر التشغيل', 'Could not play'); } }, label);
    }
    MX.modal(T('صوت تركيز 🌧', 'Focus noise 🌧'), h('div', { class: 'mx-col' }, st,
      h('div', { class: 'mx-row', style: 'gap:6px' }, mk('white', T('أبيض 📻', 'White 📻')), mk('pink', T('وردي 🌧', 'Pink 🌧')), mk('brown', T('بني 🌊', 'Brown 🌊'))),
      h('button', { type: 'button', class: 'mx-b', onclick: function () { noise.stop(); st.textContent = T('اتوقف', 'Stopped'); } }, T('إيقاف ⏹', 'Stop ⏹'))));
  }

  /* ---------- screen time ---------- */
  var sc = MX.screentime = {
    add: function (ms) {
      var d = new Date().toISOString().slice(0, 10);
      var l = MX.get('screen.log', {});
      l[d] = (l[d] || 0) + ms;
      MX.set('screen.log', l);
      return l[d];
    },
    today: function () { return (MX.get('screen.log', {})[new Date().toISOString().slice(0, 10)]) || 0; },
    log: function () { return MX.get('screen.log', {}); },
    fmt: function (ms) { var m = Math.round(ms / 60000); if (m < 60) return m + T(' دقيقة', ' min'); return Math.floor(m / 60) + T(' ساعة و', 'h ') + (m % 60) + T(' دقيقة', 'm'); }
  };
  var lastBeat = Date.now();
  setInterval(function () {
    var now = Date.now();
    if (!document.hidden && now - lastBeat < 65000) sc.add(now - lastBeat);
    lastBeat = now;
  }, 30000);
  document.addEventListener('visibilitychange', function () { lastBeat = Date.now(); });
  function scUi() {
    var l = sc.log(), days = Object.keys(l).sort().slice(-7);
    MX.modal(T('وقت الشاشة في التطبيق', 'App screen time'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:18px' }, T('النهارده: ', 'Today: ') + sc.fmt(sc.today())),
      h('div', { class: 'mx-lbl' }, T('بيتسجل محليًا على جهازك كل ٣٠ ثانية والصفحة مفتوحة.', 'Recorded locally every 30s while the page is open.')),
      days.map(function (d) {
        return h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, d), h('b', null, sc.fmt(l[d])));
      })));
  }
  MX.addTool({ id: 'screentime', group: 'privacy', icon: '📱', ar: 'وقت الشاشة في التطبيق', en: 'App screen time', run: scUi });
  MX.feature('screentime', 'عدّاد وقت الشاشة داخل التطبيق، بيسجل كل يوم محليًا', 'In-app screen-time counter, logged locally per day');

  /* ---------- read later ---------- */
  var rl = MX.readlater = {
    list: function () { return MX.get('rl.list', []); },
    save: function (l) { MX.set('rl.list', l); },
    add: function (url, title) { var l = rl.list(); l.push({ u: String(url || ''), t: String(title || url || ''), done: 0 }); rl.save(l); return l.length; },
    toggle: function (i) { var l = rl.list(); if (l[i]) l[i].done = l[i].done ? 0 : 1; rl.save(l); },
    del: function (i) { var l = rl.list(); l.splice(i, 1); rl.save(l); }
  };
  function rlUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var u = h('input', { class: 'mx-in', placeholder: 'https://…', style: 'flex:2' });
      var t = h('input', { class: 'mx-in', placeholder: T('العنوان', 'Title'), style: 'flex:2' });
      body.appendChild(h('div', { class: 'mx-row' }, u, t,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (u.value.trim()) { rl.add(u.value.trim(), t.value.trim()); render(); } } }, T('احفظ', 'Save'))));
      var l = rl.list();
      if (!l.length) body.appendChild(h('div', { class: 'mx-lbl' }, T('مفيش لينكات محفوظة', 'No saved links')));
      l.forEach(function (x, i) {
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('a', { href: x.u, target: '_blank', rel: 'noopener', style: 'flex:1;word-break:break-all;' + (x.done ? 'opacity:.5;text-decoration:line-through' : '') }, (x.done ? '✅ ' : '🔖 ') + x.t),
          h('span', { style: 'display:flex;gap:6px' },
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { rl.toggle(i); render(); } }, x.done ? '↩' : '✓'),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(x.u); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, '📤'),
            h('button', { type: 'button', class: 'mx-b sm', onclick: function () { rl.del(i); render(); } }, '🗑'))));
      });
    }
    render();
    MX.modal(T('اقرأ بعدين 🔖', 'Read later 🔖'), body);
  }
  MX.addTool({ id: 'readlater', group: 'prod', icon: '🔖', ar: 'اقرأ بعدين (حفظ لينكات)', en: 'Read later (link inbox)', run: rlUi });
  MX.feature('readlater', 'صندوق لينكات "اقرأ بعدين" مع تعليم المقروء وزرار إرسال للرسالة', 'Read-later link inbox with read checkmarks and a send button');

  /* ---------- dictation ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function dictUi() {
    if (!SR) return MX.toast(T('الإملاء الصوتي مش مدعوم في المتصفح ده (جرّب كروم على الموبايل)', 'Voice dictation is not supported in this browser (try Chrome)'));
    var rec = new SR();
    rec.lang = MX.T('a', 'b') === 'a' ? 'ar-EG' : 'en-US';
    rec.interimResults = false;
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اضغط المايك واتكلم', 'Tap the mic and speak'));
    var mic = h('button', { type: 'button', class: 'mx-b', style: 'height:70px;font-size:30px' }, '🎙');
    var listening = false;
    mic.addEventListener('click', function () {
      if (listening) { rec.stop(); return; }
      try { rec.start(); listening = true; mic.style.background = '#c0392b'; mic.style.color = '#fff'; st.textContent = T('بسمعك… اتكلم', 'Listening… speak'); }
      catch (e) { st.textContent = T('تعذر تشغيل المايك', 'Mic could not start'); }
    });
    rec.onresult = function (e) {
      var txt = e.results[0][0].transcript;
      MX.insert(txt);
      st.textContent = T('اتكتب في الرسالة ✓', 'Inserted into the message ✓');
    };
    rec.onend = function () { listening = false; mic.style.background = ''; mic.style.color = ''; };
    rec.onerror = function (e) { st.textContent = T('مشكلة: ', 'Error: ') + e.error; };
    MX.modal(T('إملاء صوتي 🎙', 'Voice dictation 🎙'), h('div', { class: 'mx-col' }, mic, st));
  }
  MX.addTool({ id: 'dictate', group: 'chat', icon: '🎙', ar: 'إملاء صوتي للرسالة', en: 'Voice dictation for the message', run: dictUi });
  MX.feature('dictate', 'إملاء صوتي بالعربي يكتب كلامك في الرسالة (على المتصفحات الداعمة زي كروم)', 'Arabic voice dictation that types into your message (on supporting browsers like Chrome)');
});
/* daily challenge, app streak, two truths one lie, nickname styler, friendship %, horoscope */
window.__mx && window.__mx.module('fun2', function (MX) {
  var h = MX.h, T = MX.T;
  var F = MX.fun2 = {};
  function daySeed() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function hashStr(s) { var x = 0; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; }

  /* ---------- daily challenge ---------- */
  var challenges = [
    'ابعت رسالة حلوة لصاحبك من غير مناسبة 💌', 'متستخدمش إيموجي لمدة ساعة 😶', 'اشرب ٣ كوباية مية قبل العصر 💧',
    'ذاكر ٢٥ دقيقة من غير موبايل 📚', 'قول لحد في البيت "بحبك" ❤️', 'مترسلش رسالة صوتية النهارده، اكتب بس ⌨️',
    'نضف ٥ صور من معرض موبايلك 🖼', 'اعمل ٢٠ عدة ضغط على دفعات 💪', 'اقرا ٥ صفحات من كتاب 📖',
    'رد على كل الرسايل اللي مردتش عليها ✅', 'جرّب ميزة جديدة في التطبيق ده ✨', 'نام بدري ٣٠ دقيقة عن العادة 😴',
    'اكتب ٣ حاجات ممتن ليهم النهارده 🙏', 'ساعد حد في حاجة صغيرة 🤝', 'متتفتحش السوشيال لمدة ساعتين 📵',
    'اتعلم كلمة إنجليزي جديدة واستخدمها 🇬🇧', 'اعمل سريرك أول ما تصحى 🛏', 'امشي ١٠ دقايق بره 🚶',
    'كلم صاحب قديم مطولتش معاه 👋', 'كل فاكهة النهارده 🍎', 'وفّر أي مبلغ ولو صغير 🐷',
    'اسمع أغنية قديمة كنت بتحبها 🎵', 'اكتب هدفك للأسبوع ده 🎯', 'ضحك نفسك: شوف حاجة مضحكة ٥ دقايق 😂',
    'رتب مكتبك أو أوضتك ١٠ دقايق 🧹', 'جرب أكل جديد النهارده 🍽', 'صلي كل الفروض في وقتها 🕌',
    'اعتذر لحد زعلته من فترة 🕊', 'اقفل الموبايل ساعة قبل النوم 🌙', 'قول "شكرا" ل٣ ناس النهارده 🌟'
  ];
  F.challenge = function (seed) { return challenges[(seed || daySeed()) % challenges.length]; };
  function chUi() {
    var c = F.challenge();
    MX.modal(T('تحدي النهارده ⚡', "Today's challenge ⚡"), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-b', style: 'padding:18px;font-size:18px;text-align:center;white-space:pre-wrap' }, c),
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('بيترجع يتجدد كل يوم', 'A new one every day')),
      h('button', { type: 'button', class: 'mx-b', onclick: function () { MX.insert('⚡ تحدي النهارده: ' + c + '\nمين معايا؟ 💪'); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('ابعته في الشات', 'Send it to chat'))));
  }

  /* ---------- app streak ---------- */
  var streak = F.streak = {
    bump: function () {
      var s = MX.get('streak', { last: '', n: 0 });
      var today = new Date().toISOString().slice(0, 10);
      var yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      if (s.last === today) return s.n;
      s.n = (s.last === yest) ? s.n + 1 : 1;
      s.last = today;
      MX.set('streak', s);
      return s.n;
    },
    get: function () { return MX.get('streak', { last: '', n: 0 }); }
  };
  streak.bump();
  function streakUi() {
    var s = streak.get();
    MX.modal(T('سلسلة استخدامك 🔥', 'Your usage streak 🔥'), h('div', { class: 'mx-col' },
      h('div', { style: 'text-align:center;font-size:42px' }, '🔥'),
      h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:22px;font-weight:800' }, s.n + (s.n === 1 ? T(' يوم', ' day') : T(' أيام متتالية', ' days in a row'))),
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('افتح التطبيق كل يوم عشان السلسلة تكمل', 'Open the app daily to keep it going'))));
  }
  MX.addTool({ id: 'streak', group: 'more', icon: '🔥', ar: 'سلسلة أيام استخدامك', en: 'Daily usage streak', run: streakUi });
  MX.feature('streak', 'سلسلة أيام متتالية فتحت فيها التطبيق 🔥', 'Counts consecutive days you opened the app');

  /* ---------- two truths one lie ---------- */
  function ttlUi() {
    var ins = [0, 1, 2].map(function (i) { return h('input', { class: 'mx-in', placeholder: T('جملة ', 'Statement ') + (i + 1) }); });
    var lieIdx = h('input', { class: 'mx-in', type: 'number', min: '1', max: '3', placeholder: T('رقم الكدبة (سر)', 'Lie number (secret)'), style: 'width:130px' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    MX.modal(T('حقتين وكدبة 🤥', 'Two truths and a lie 🤥'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('اكتب ٣ جمل عنك، حدد أنهي الكدبة، والترتيب هيخلط عشان محدش يعرف', 'Write 3 statements, mark the lie secretly, the order gets shuffled')),
      ins[0], ins[1], ins[2],
      h('div', { class: 'mx-row' }, lieIdx,
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () {
          var vals = ins.map(function (x) { return x.value.trim(); });
          if (vals.some(function (v) { return !v; })) return st.textContent = T('اكتب ال٣ جمل الأول', 'Fill all 3 first');
          var li = parseInt(lieIdx.value, 10);
          if (!(li >= 1 && li <= 3)) return st.textContent = T('حدد رقم الكدبة من 1 لـ 3', 'Pick the lie number 1-3');
          var order = [0, 1, 2];
          for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
          var txt = '🤥 حقتين وكدبة: خمّنوا أنهي كدبة!\n' + order.map(function (o, i2) { return (i2 + 1) + '⃣ ' + vals[o]; }).join('\n');
          MX.insert(txt);
          st.textContent = T('اتنسخت للرسالة (الكدبة كانت رقم ', 'Copied to message (lie was #') + li + ')';
        } }, T('اخلط وابعت', 'Shuffle & send'))),
      st));
  }
  MX.addTool({ id: 'ttlie', group: 'tools', icon: '🤥', ar: 'حقتين وكدبة', en: 'Two truths and a lie', run: ttlUi });
  MX.feature('ttlie', 'لعبة حقتين وكدبة: تكتب ٣ جمل، يتخلط ترتيبها، وتتبعت للجروب يخمنوا', 'Two truths and a lie: shuffle 3 statements and send for friends to guess');

  /* ---------- nickname styler ---------- */
  var decos = [['☬', '☬'], ['★', '★'], ['✧', '✧'], ['♛', '♛'], ['【', '】'], ['꧁', '꧂'], ['•', '•'], ['×', '×'], ['✿', '✿'], ['⚡', '⚡']];
  F.nick = function (name, i) { var d = decos[i % decos.length]; return d[0] + ' ' + name + ' ' + d[1]; };
  function nickUi() {
    var inp = h('input', { class: 'mx-in', placeholder: T('اكتب اسمك', 'Type your name') });
    var out = h('div', { class: 'mx-col', style: 'gap:4px' });
    function go() {
      out.innerHTML = '';
      var n = inp.value.trim(); if (!n) return;
      decos.forEach(function (d, i) {
        out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:center', onclick: function () { MX.insert(F.nick(n, i)); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, F.nick(n, i)));
      });
    }
    inp.addEventListener('input', go);
    MX.modal(T('زخرفة الأسماء ✨', 'Nickname styler ✨'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'nickname', group: 'tools', icon: '✨', ar: 'زخرفة اسمك بالرموز', en: 'Nickname decorator', run: nickUi });
  MX.feature('nickname', 'زخرف اسمك بـ ١٠ ستايلات بالرموز وابعته في الشات', 'Decorate your name with 10 symbol styles and send it');

  /* ---------- friendship % ---------- */
  F.ship = function (a, b) {
    var key = [a.trim().toLowerCase(), b.trim().toLowerCase()].sort().join('❤');
    return 20 + hashStr(key) % 81; // 20..100 deterministic
  };
  function shipUi() {
    var a = h('input', { class: 'mx-in', placeholder: T('اسمك', 'Your name') });
    var b = h('input', { class: 'mx-in', placeholder: T('اسم صاحبك', "Friend's name") });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:24px;font-weight:800;min-height:32px' });
    MX.modal(T('نسبة الصداقة 💞', 'Friendship % 💞'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('للضحك بس، مش حسابات حقيقية 😄', 'Just for laughs, not real math 😄')),
      h('div', { class: 'mx-row' }, a, b), st,
      h('button', { type: 'button', class: 'mx-b', onclick: function () {
        if (!a.value.trim() || !b.value.trim()) return st.textContent = T('اكتب الاسمين', 'Type both names');
        var p = F.ship(a.value, b.value);
        st.textContent = '💞 ' + p + '% ' + (p > 80 ? T('أصدقاء العمر!', 'Besties!') : p > 50 ? T('صحاب كويسين', 'Good friends') : T('لسه قدامكم', 'Room to grow'));
      } }, T('احسب', 'Go'))));
  }
  MX.addTool({ id: 'ship', group: 'tools', icon: '💞', ar: 'نسبة الصداقة (للضحك)', en: 'Friendship % (for fun)', run: shipUi });
  MX.feature('ship', 'نسبة صداقة للضحك بين أي اسمين، ثابتة لنفس الاسمين', 'A for-fun friendship percentage between two names, stable per pair');

  /* ---------- daily horoscope ---------- */
  var signs = [T('الحمل', 'Aries'), T('الثور', 'Taurus'), T('الجوزاء', 'Gemini'), T('السرطان', 'Cancer'), T('الأسد', 'Leo'), T('العذراء', 'Virgo'), T('الميزان', 'Libra'), T('العقرب', 'Scorpio'), T('القوس', 'Sagittarius'), T('الجدي', 'Capricorn'), T('الدلو', 'Aquarius'), T('الحوت', 'Pisces')];
  var lucks = ['يومك حلو في المذاكرة، ركز وهتنجز 📚', 'خبر كويس جايلك من صاحب قريب 💌', 'يوم مناسب تبدأ حاجة جديدة 🌱', 'خد بالك من فلوسك النهارده 🐷', 'طاقتك عالية، استغلها في رياضة 💪', 'حاجة هتضحكك قوي النهارده 😂', 'يوم هادئ، مرتاح للمذاكرة الخفيفة ☕', 'حد هيطلب مساعدتك، متتأخرش 🤝', 'يومك مع العيلة حلو ❤️', 'فرصة تتعلم حاجة جديدة، متفوتهاش ✨', 'نام بدري، بكرة يوم مهم 😴', 'كلمة حلوة منك هتفرح حد النهارده 🌟'];
  F.horo = function (signIdx, seed) { return lucks[(hashStr(signs[signIdx]) + (seed || daySeed())) % lucks.length]; };
  function horoUi() {
    var st = h('div', { style: 'text-align:center;font-size:16px;min-height:60px;padding:10px' });
    MX.modal(T('حظك النهارده 🔮', 'Your day today 🔮'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('للتسلية بس 😄', 'For fun only 😄')),
      h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:center' }, signs.map(function (s, i) {
        return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { st.textContent = s + ': ' + F.horo(i); } }, s);
      })), st));
  }
});
/* riddles, speed reading, number memory, simon, personality quiz, device panel */
window.__mx && window.__mx.module('brain', function (MX) {
  var h = MX.h, T = MX.T;
  var B = MX.brain = {};

  /* ---------- riddles ---------- */
  var riddles = [
    ['حاجة ليها سنان ومش بتعرف تاكل، إيه هي؟', 'المشط'],
    ['إيه الحاجة اللي كل ما تاخد منها تكبر؟', 'الحفرة'],
    ['ليها رقبة ومش ليها راس، إيه هي؟', 'الزجاجة'],
    ['إيه الحاجة اللي بتركض من غير رجلين؟', 'المية'],
    ['بيت من غير أبواب ولا شبابيك، إيه هو؟', 'بيت العنكبوت (الخيوط)'],
    ['إيه الشهر اللي فيه ٢٨ يوم؟', 'كل الشهور'],
    ['حاجة بتكسر من غير ما تتحرك، إيه هي؟', 'الوعد'],
    ['إيه الحاجة اللي ليها مدينة ومش ليها بيوت؟', 'الخريطة'],
    ['بتطلع وبتنزل ومكانها ثابت، إيه هي؟', 'السلم'],
    ['إيه الحاجة اللي كل ما زادت نقصت؟', 'العمر'],
    ['ليها عين ومش بتشوف، إيه هي؟', 'الإبرة'],
    ['إيه الحاجة اللي بتسمعك من غير ودن وبترد عليك من غير بق؟', 'الصدى']
  ];
  B.riddle = function (i) { return riddles[i % riddles.length]; };
  function ridUi() {
    var i = 0, show = false;
    var q = h('div', { style: 'font-size:18px;text-align:center;min-height:50px;font-weight:700' });
    var a = h('div', { style: 'text-align:center;font-size:17px;color:#27ae60;min-height:26px;font-weight:700' });
    var cnt = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function paint() { q.textContent = riddles[i][0]; a.textContent = show ? riddles[i][1] : ''; cnt.textContent = (i + 1) + '/' + riddles.length; }
    paint();
    MX.modal(T('لغز وجاوب 🧩', 'Riddles 🧩'), h('div', { class: 'mx-col' }, q, a, cnt,
      h('div', { class: 'mx-row', style: 'gap:6px' },
        h('button', { type: 'button', class: 'mx-b sm', style: 'flex:1', onclick: function () { show = !show; paint(); } }, T('الإجابة 👀', 'Answer 👀')),
        h('button', { type: 'button', class: 'mx-b sm', style: 'flex:1', onclick: function () { i = (i + 1) % riddles.length; show = false; paint(); } }, T('لغز تاني ⏭', 'Next ⏭')),
        h('button', { type: 'button', class: 'mx-b sm', style: 'flex:1', onclick: function () { MX.insert('🧩 ' + riddles[i][0] + '\nاللي يعرف يجاوب!'); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('ابعته', 'Send')))));
  }

  /* ---------- speed reading ---------- */
  var spr = B.spr = {
    s: null,
    start: function (text, wpm) {
      var words = String(text || '').split(/\s+/).filter(Boolean);
      spr.s = { words: words, i: 0, ms: Math.max(60, Math.round(60000 / (wpm || 250))), on: false };
      return spr.s.words.length;
    },
    step: function () { var s = spr.s; if (!s || s.i >= s.words.length) return null; return s.words[s.i++]; }
  };
  function sprUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '4', placeholder: T('الصق النص اللي عايز تقراه هنا…', 'Paste the text to read here…'), style: 'width:100%' });
    var wpm = h('input', { class: 'mx-in', type: 'number', value: '250', style: 'width:80px' });
    var word = h('div', { style: 'font-size:30px;font-weight:800;text-align:center;min-height:44px' }, '👀');
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var iv = 0;
    function stop() { if (iv) clearInterval(iv); iv = 0; }
    function play() {
      var n = spr.start(ta.value, +wpm.value || 250);
      if (!n) return st.textContent = T('الصق نص الأول', 'Paste text first');
      stop();
      st.textContent = n + T(' كلمة · ', ' words · ') + wpm.value + ' wpm';
      iv = setInterval(function () {
        var w = spr.step();
        if (w == null) { stop(); word.textContent = '✅'; return; }
        word.textContent = w;
      }, spr.s.ms);
    }
    MX.modal(T('قارئ سريع ⚡', 'Speed reader ⚡'), h('div', { class: 'mx-col' }, word, st, ta,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, wpm,
        h('button', { type: 'button', class: 'mx-b', onclick: play }, T('ابدأ ▶', 'Start ▶')),
        h('button', { type: 'button', class: 'mx-b', onclick: function () { stop(); word.textContent = '⏸'; } }, T('قف ⏸', 'Stop ⏸')))));
  }
  MX.addTool({ id: 'speedread', group: 'prod', icon: '⚡', ar: 'قارئ سريع كلمة كلمة', en: 'Word-by-word speed reader', run: sprUi });
  MX.feature('speedread', 'قارئ سرعة بيعرض كلمة واحدة في الثانية بسرعة تتحكم فيها (WPM)', 'Speed reader showing one word at a time at your WPM');

  /* ---------- number memory ---------- */
  var nm = B.nummem = {
    s: null,
    start: function (len) {
      var n = '';
      for (var i = 0; i < len; i++) n += Math.floor(Math.random() * 10);
      nm.s = { n: n, len: len };
      return n;
    },
    check: function (guess) {
      var s = nm.s; if (!s) return null;
      var ok = String(guess) === s.n;
      var next = ok ? s.len + 1 : 1;
      return { ok: ok, next: next, was: s.n };
    }
  };
  function nmUi() {
    var len = 3, best = MX.get('games.nummem.best', 0), playing = false;
    var num = h('div', { style: 'font-size:34px;font-weight:800;text-align:center;letter-spacing:4px;min-height:44px' }, '🧠');
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, best ? T('أطول رقم: ', 'Longest: ') + best : '');
    var inp = h('input', { class: 'mx-in', inputmode: 'numeric', placeholder: T('اكتب الرقم', 'Type the number'), style: 'text-align:center' });
    var go = h('button', { type: 'button', class: 'mx-b' }, T('ابدأ', 'Start'));
    go.addEventListener('click', function () {
      if (!playing) {
        var n = nm.start(len);
        num.textContent = n; inp.value = ''; inp.disabled = true;
        playing = true; go.textContent = T('تأكيد', 'Check');
        setTimeout(function () { num.textContent = '؟؟؟'; inp.disabled = false; inp.focus(); }, 1200 + len * 250);
      } else {
        var r = nm.check(inp.value.trim());
        playing = false; go.textContent = T('ابدأ', 'Start');
        if (r.ok) {
          len = r.next;
          if (len - 1 > best) { best = len - 1; MX.set('games.nummem.best', best); }
          num.textContent = '✅';
          st.textContent = T('صح! الطول الجاي: ', 'Right! Next length: ') + len + ' · ' + T('أحسن: ', 'Best: ') + best;
        } else {
          num.textContent = '❌';
          st.textContent = T('الرقم كان ', 'It was ') + r.was + T(' · ارجع لأول مستوى', ' · back to level 1');
          len = 1;
        }
      }
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && playing) go.click(); });
    MX.modal(T('ذاكرة الأرقام 🔢', 'Number memory 🔢'), h('div', { class: 'mx-col' }, num, st,
      h('div', { class: 'mx-row' }, inp, go)));
  }

  /* ---------- simon says ---------- */
  var sim = B.simon = {
    s: null,
    start: function () { sim.s = { seq: [Math.floor(Math.random() * 4)], i: 0 }; return sim.s; },
    add: function () { sim.s.seq.push(Math.floor(Math.random() * 4)); sim.s.i = 0; },
    press: function (c) {
      var s = sim.s; if (!s) return null;
      if (c !== s.seq[s.i]) return { ok: false, done: true };
      s.i++;
      if (s.i === s.seq.length) return { ok: true, round: true };
      return { ok: true, round: false };
    }
  };
  var simCols = ['#e74c3c', '#27ae60', '#f1c40f', '#3498db'];
  function simUi() {
    sim.start();
    var best = MX.get('games.simon.best', 0);
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اتفرج على التسلسل وكرره', 'Watch the sequence and repeat it'));
    var accepting = false;
    var pads = simCols.map(function (c, i) {
      return h('button', { type: 'button', class: 'mx-b', style: 'height:70px;flex:1;background:' + c + ';opacity:.55;padding:0', onclick: function () {
        if (!accepting) return;
        flash(i, 120);
        var r = sim.press(i);
        if (!r) return;
        if (!r.ok) { accepting = false; st.textContent = T('غلط! وصلت لـ ', 'Wrong! Reached ') + (sim.s.seq.length - 1) + T(' · اضغط إعادة', ' · tap restart'); }
        else if (r.round) { sim.add(); var lvl = sim.s.seq.length; if (lvl - 1 > best) { best = lvl - 1; MX.set('games.simon.best', best); } st.textContent = T('مستوى ', 'Level ') + lvl + ' · ' + T('أحسن: ', 'Best: ') + best; accepting = false; setTimeout(showSeq, 700); }
      } });
    });
    function flash(i, ms) {
      pads[i].style.opacity = '1';
      MX.audio && MX.audio.play(300 + i * 120, 0.15);
      setTimeout(function () { pads[i].style.opacity = '.55'; }, ms || 350);
    }
    function showSeq() {
      var seq = sim.s.seq, k = 0;
      st.textContent = T('اتفرج…', 'Watch…');
      var iv = setInterval(function () {
        if (k >= seq.length) { clearInterval(iv); st.textContent = T('دورك!', 'Your turn!'); accepting = true; return; }
        flash(seq[k++]); 
      }, 550);
    }
    MX.modal(T('سايمون (كرر التسلسل)', 'Simon says'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'gap:6px' }, pads.slice(0, 2)),
      h('div', { class: 'mx-row', style: 'gap:6px' }, pads.slice(2)),
      st,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { sim.start(); accepting = false; setTimeout(showSeq, 500); } }, T('ابدأ / إعادة', 'Start / restart'))));
    setTimeout(showSeq, 600);
  }

  /* ---------- personality quiz ---------- */
  var pqQ = [
    { q: 'في الجروب إنت غالبًا…', a: [['اللي بيهزر وبيضحك الكل 😂', 0], ['اللي بينظم ويقترح خطط 📋', 1], ['اللي بيسمع أكتر ما بيتكلم 🎧', 2]] },
    { q: 'وقت فراغك بتحب…', a: [['تلعب مع صحابك 🎮', 0], ['تعمل حاجة مفيدة أو تتعلم 📚', 1], ['تقعد لوحدك بهدوء 🌙', 2]] },
    { q: 'لو في مشكلة بين صحابك…', a: [['تهزر لحد ما تعدي 😅', 0], ['تتدخل وتحلها 🧩', 1], ['تسيبهم يحلوها 🚶', 2]] },
    { q: 'يومك المثالي فيه…', a: [['خروجة كبيرة 🎢', 0], ['إنجاز مهمة كنت مأجلها ✅', 1], ['نوم وأكل وفيلم 🍕', 2]] },
    { q: 'صحابك بيوصفوك إنك…', a: [['مضحك 🤪', 0], ['جدع ومعتمد عليه 🛡', 1], ['هادي وغامض 🕶', 2]] }
  ];
  var pqTypes = [
    [T('روح الجروب 🎉', 'The life of the group 🎉'), T('إنت اللي بتحيي أي تجمع، وضحكتك بتعدي.', 'You light up every gathering; your laugh is contagious.')],
    [T('القائد 🧭', 'The leader 🧭'), T('إنت اللي الكل بيسند عليه، بتنظم وبتنجز.', 'Everyone relies on you; you organize and deliver.')],
    [T('الحكيم الهادي 🌙', 'The calm wise one 🌙'), T('بتفكر كويس قبل ما تتكلم، وكلامك له وزن.', 'You think before you speak, and your words carry weight.')]
  ];
  var pq = B.pq = {
    s: null,
    start: function () { pq.s = { i: 0, score: [0, 0, 0], done: false }; return pq.s; },
    answer: function (type) {
      var s = pq.s; if (!s || s.done) return null;
      s.score[type]++;
      s.i++;
      if (s.i >= pqQ.length) s.done = true;
      return { done: s.done };
    },
    result: function () {
      var s = pq.s, best = 0;
      s.score.forEach(function (v, i) { if (v > s.score[best]) best = i; });
      return best;
    },
    count: pqQ.length
  };
  function pqUi() {
    pq.start();
    var qEl = h('div', { style: 'font-size:17px;font-weight:700;text-align:center;min-height:44px' });
    var opts = h('div', { class: 'mx-col', style: 'gap:6px' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function show() {
      var s = pq.s;
      if (s.done) {
        var r = pq.result();
        qEl.textContent = pqTypes[r][0];
        st.textContent = pqTypes[r][1];
        opts.innerHTML = '';
        opts.appendChild(h('button', { type: 'button', class: 'mx-b', onclick: function () { MX.insert('🧬 اختبار الشخصية طلعني: ' + pqTypes[r][0]); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('ابعت نتيجتك', 'Send your result')));
        return;
      }
      qEl.textContent = pqQ[s.i].q;
      st.textContent = (s.i + 1) + '/' + pqQ.length;
      opts.innerHTML = '';
      pqQ[s.i].a.forEach(function (a) {
        opts.appendChild(h('button', { type: 'button', class: 'mx-b', onclick: function () { pq.answer(a[1]); show(); } }, a[0]));
      });
    }
    show();
    MX.modal(T('اختبار الشخصية السريع', 'Quick personality quiz'), h('div', { class: 'mx-col' }, qEl, st, opts));
  }

  /* ---------- device & battery panel ---------- */
  function devUi() {
    var rows = [
      [T('الشاشة', 'Screen'), screen.width + '×' + screen.height],
      [T('النافذة', 'Window'), innerWidth + '×' + innerHeight],
      [T('اللغة', 'Language'), navigator.language],
      [T('النوى', 'CPU cores'), String(navigator.hardwareConcurrency || '؟')],
      [T('الذاكرة التقريبية', 'Memory (approx)'), navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '؟'],
      [T('الاتصال', 'Connection'), (navigator.onLine ? T('متصل', 'Online') : T('غير متصل', 'Offline')) + (navigator.connection && navigator.connection.effectiveType ? ' · ' + navigator.connection.effectiveType : '')],
      [T('المتصفح', 'Browser'), navigator.userAgent.slice(0, 60) + '…']
    ];
    var body = h('div', { class: 'mx-col' });
    var bat = h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, T('البطارية', 'Battery')), h('b', null, '…'));
    rows.forEach(function (r) { body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, r[0]), h('b', null, r[1]))); });
    body.appendChild(bat);
    if (navigator.getBattery) navigator.getBattery().then(function (b) { bat.querySelector('b').textContent = Math.round(b.level * 100) + '% ' + (b.charging ? '⚡' : ''); }).catch(function () { bat.querySelector('b').textContent = '؟'; });
    else bat.querySelector('b').textContent = T('مش متاحة', 'N/A');
    MX.modal(T('معلومات الجهاز', 'Device info'), body);
  }
  MX.addTool({ id: 'device', group: 'more', icon: '📲', ar: 'معلومات الجهاز والبطارية', en: 'Device & battery info', run: devUi });
  MX.feature('device', 'لوحة معلومات الجهاز: الشاشة والنوى والذاكرة والشبكة والبطارية', 'Device panel: screen, cores, memory, network and battery');
});
/* subscriptions, english vocab trainer, study planner */
window.__mx && window.__mx.module('edu', function (MX) {
  var h = MX.h, T = MX.T;
  var E = MX.edu = {};

  /* ---------- subscriptions ---------- */
  var subs = E.subs = {
    list: function () { return MX.get('subs.list', []); },
    save: function (l) { MX.set('subs.list', l); },
    add: function (name, price, day) { var l = subs.list(); l.push({ n: String(name || ''), p: price || 0, d: day || 1 }); subs.save(l); return l.length; },
    del: function (i) { var l = subs.list(); l.splice(i, 1); subs.save(l); },
    monthly: function () { return subs.list().reduce(function (a, x) { return a + x.p; }, 0); },
    left: function (day) {
      var now = new Date(), y = now.getFullYear(), m = now.getMonth();
      var next = new Date(y, m, day);
      if (next <= now) next = new Date(y, m + 1, day);
      return Math.ceil((next - now) / 864e5);
    }
  };
  function subsUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:19px;font-weight:800' },
        T('إجمالي الشهر: ', 'Monthly total: ') + subs.monthly()));
      var n = h('input', { class: 'mx-in', placeholder: T('الاشتراك (نتفليكس…)', 'Subscription (Netflix…)'), style: 'flex:2' });
      var p = h('input', { class: 'mx-in', type: 'number', min: '0', placeholder: T('السعر', 'Price'), style: 'flex:1' });
      var d = h('input', { class: 'mx-in', type: 'number', min: '1', max: '31', placeholder: T('يوم التجديد', 'Renewal day'), style: 'flex:1' });
      body.appendChild(h('div', { class: 'mx-row', style: 'flex-wrap:wrap' }, n, p, d,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (n.value.trim()) { subs.add(n.value.trim(), +p.value || 0, +d.value || 1); render(); } } }, T('ضيف', 'Add'))));
      subs.list().forEach(function (s, i) {
        var left = subs.left(s.d);
        body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:space-between' },
          h('span', { style: 'flex:1' }, '📺 ' + s.n + ' · ' + s.p + ' · ' + T('يتجدد بعد ', 'renews in ') + left + T(' يوم', 'd')),
          h('button', { type: 'button', class: 'mx-b sm', onclick: function () { subs.del(i); render(); } }, '🗑')));
      });
    }
    render();
    MX.modal(T('اشتراكاتي 📺', 'My subscriptions 📺'), body);
  }
  MX.addTool({ id: 'subs', group: 'prod', icon: '📺', ar: 'تتبع الاشتراكات والتجديدات', en: 'Subscription tracker', run: subsUi });
  MX.feature('subs', 'سجل اشتراكاتك الشهرية بأسعارها وأيام تجديدها والإجمالي', 'Track monthly subscriptions with prices, renewal countdowns, and a total');

  /* ---------- english vocab ---------- */
  var vocab = [
    ['achieve', 'يحقق / ينجز'], ['journey', 'رحلة'], ['habit', 'عادة'], ['brave', 'شجاع'],
    ['honest', 'صادق / أمين'], ['improve', 'يتحسن / يطور'], ['knowledge', 'معرفة'], ['laugh', 'يضحك'],
    ['measure', 'يقيس'], ['neighbor', 'جار'], ['opinion', 'رأي'], ['patient', 'صبور'],
    ['quiet', 'هادئ'], ['remember', 'يتذكر'], ['success', 'نجاح'], ['travel', 'يسافر'],
    ['useful', 'مفيد'], ['village', 'قرية'], ['weather', 'طقس'], ['wonder', 'يتساءل / عجب'],
    ['clever', 'ذكي'], ['decide', 'يقرر'], ['enough', 'كفاية'], ['friendly', 'ودود'],
    ['grateful', 'ممتن'], ['healthy', 'صحي'], ['important', 'مهم'], ['jealous', 'غيور'],
    ['kind', 'لطيف'], ['lazy', 'كسلان'], ['modern', 'حديث / عصري'], ['nervous', 'متوتر'],
    ['ordinary', 'عادي'], ['polite', 'مؤدب'], ['quick', 'سريع'], ['rich', 'غني'],
    ['strange', 'غريب'], ['tiny', 'صغير جدا'], ['unique', 'فريد'], ['winner', 'فائز']
  ];
  var vc = E.vocab = {
    word: function (seed) { return vocab[(seed == null ? (new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate()) : seed) % vocab.length]; },
    quiz: function () {
      var w = vocab[Math.floor(Math.random() * vocab.length)];
      var opts = [w[1]];
      while (opts.length < 3) { var m = vocab[Math.floor(Math.random() * vocab.length)][1]; if (opts.indexOf(m) === -1) opts.push(m); }
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      return { w: w[0], opts: opts, c: opts.indexOf(w[1]) };
    },
    spell: function () { var w = vocab[Math.floor(Math.random() * vocab.length)]; return { ar: w[1], en: w[0] }; },
    count: vocab.length
  };
  function vocabUi() {
    var today = vc.word();
    var card = h('div', { class: 'mx-b', style: 'padding:14px;text-align:center;font-size:18px' },
      h('b', { style: 'font-size:22px' }, today[0]), h('div', { class: 'mx-lbl' }, today[1]));
    var body = h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('كلمة النهارده من بنك ', "Today's word from a bank of ") + vocab.length + T(' كلمة', ' words')),
      card);
    var qEl = h('div', { style: 'text-align:center;font-size:17px;font-weight:700' });
    var opts = h('div', { class: 'mx-col', style: 'gap:6px' });
    var mode = 'quiz';
    function newQ() {
      opts.innerHTML = '';
      if (mode === 'quiz') {
        var q = vc.quiz();
        qEl.textContent = T('يعني إيه "', 'What does "') + q.w + '"؟';
        q.opts.forEach(function (o, i) {
          opts.appendChild(h('button', { type: 'button', class: 'mx-b', onclick: function () { qEl.textContent = i === q.c ? '✅ ' + T('صح!', 'Right!') : '❌ ' + T('الصح: ', 'Correct: ') + q.opts[q.c]; if (i === q.c) setTimeout(newQ, 900); } }, o));
        });
      } else {
        var s = vc.spell();
        qEl.textContent = T('اكتبها بالإنجليزي: ', 'Write it in English: ') + s.ar;
        var inp = h('input', { class: 'mx-in', style: 'text-align:center' });
        inp.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          var ok = inp.value.trim().toLowerCase() === s.en;
          qEl.textContent = ok ? '✅ ' + s.en : '❌ ' + T('الصح: ', 'Correct: ') + s.en;
          if (ok) setTimeout(newQ, 900);
        });
        opts.appendChild(inp);
        inp.focus();
      }
    }
    body.appendChild(h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { mode = 'quiz'; newQ(); } }, T('اختبار اختيارات', 'Multiple choice')),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { mode = 'spell'; newQ(); } }, T('تدريب كتابة', 'Spelling'))));
    body.append(qEl, opts);
    newQ();
    MX.modal(T('كلمات إنجليزي 🇬🇧', 'English vocab 🇬🇧'), body);
  }

  /* ---------- study planner ---------- */
  var sp = E.sp = {
    plan: function () { return MX.get('sp.plan', null); },
    make: function (subject, examDate, sessions) {
      var days = Math.max(1, Math.ceil((new Date(examDate + 'T00:00:00') - Date.now()) / 864e5));
      var per = Math.max(1, Math.ceil(sessions / days));
      var tasks = [];
      for (var i = 0; i < sessions; i++) {
        var d = new Date(Date.now() + Math.floor(i / per) * 864e5).toISOString().slice(0, 10);
        tasks.push({ d: d, t: T('جلسة ', 'Session ') + (i + 1), done: 0 });
      }
      var p = { subject: String(subject || ''), exam: examDate, tasks: tasks };
      MX.set('sp.plan', p);
      return p;
    },
    toggle: function (i) { var p = sp.plan(); if (p && p.tasks[i]) p.tasks[i].done = p.tasks[i].done ? 0 : 1; MX.set('sp.plan', p); },
    left: function () {
      var p = sp.plan(); if (!p) return null;
      var total = p.tasks.length, done = p.tasks.filter(function (t) { return t.done; }).length;
      return { total: total, done: done, examIn: Math.ceil((new Date(p.exam + 'T00:00:00') - Date.now()) / 864e5) };
    },
    clear: function () { MX.set('sp.plan', null); }
  };
  function spUi() {
    var body = h('div', { class: 'mx-col' });
    function render() {
      body.innerHTML = '';
      var p = sp.plan();
      if (!p) {
        var s = h('input', { class: 'mx-in', placeholder: T('المادة', 'Subject') });
        var d = h('input', { class: 'mx-in', type: 'date' });
        var n = h('input', { class: 'mx-in', type: 'number', min: '1', max: '60', value: '10', style: 'width:90px', title: T('عدد الجلسات', 'Sessions') });
        body.append(h('div', { class: 'mx-lbl' }, T('حدد المادة وتاريخ الامتحان وعدد جلسات المذاكرة، والخطة هتتوزع على الأيام الباقية', 'Pick subject, exam date, session count; the plan spreads over the days left')),
          s, d, h('div', { class: 'mx-row' }, n,
            h('button', { type: 'button', class: 'mx-b', onclick: function () { if (s.value.trim() && d.value) { sp.make(s.value.trim(), d.value, +n.value || 10); render(); } } }, T('اعمل الخطة', 'Make plan'))));
        return;
      }
      var info = sp.left();
      body.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;font-weight:700' },
        '📚 ' + p.subject + ' · ' + T('الامتحان بعد ', 'Exam in ') + info.examIn + T(' يوم · ', 'd · ') + info.done + '/' + info.total + T(' جلسة', ' sessions')));
      p.tasks.forEach(function (t, i) {
        body.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'justify-content:flex-start;text-align:start' + (t.done ? ';opacity:.55;text-decoration:line-through' : ''), onclick: function () { sp.toggle(i); render(); } },
          (t.done ? '✅ ' : '⬜ ') + t.d + ' · ' + t.t));
      });
      body.appendChild(h('button', { type: 'button', class: 'mx-b sm', onclick: function () { sp.clear(); render(); } }, T('خطة جديدة', 'New plan')));
    }
    render();
    MX.modal(T('خطة المذاكرة 📚', 'Study plan 📚'), body);
  }
  MX.addTool({ id: 'studyplan', group: 'prod', icon: '📚', ar: 'خطة مذاكرة حتى الامتحان', en: 'Study plan until exam', run: spUi });
  MX.feature('studyplan', 'خطة مذاكرة بتوزع الجلسات على الأيام الباقية للامتحان مع تعليم المنجز', 'Study plan that spreads sessions over the days until the exam with checkmarks');
});
/* link cleaner, message splitter, phone tools, text diff */
window.__mx && window.__mx.module('utils2', function (MX) {
  var h = MX.h, T = MX.T;
  var U = MX.utils2 = {};

  /* ---------- link cleaner ---------- */
  var junk = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'igshid', 'mc_cid', 'mc_eid', 'ref', 'si', 'spm', 'sc_src', 'feature'];
  U.cleanLink = function (url) {
    try {
      var u = new URL(url.trim());
      junk.forEach(function (k) { u.searchParams.delete(k); });
      var s = u.toString();
      if (s.endsWith('?')) s = s.slice(0, -1);
      return s;
    } catch (e) { return null; }
  };
  function cleanUi() {
    var inp = h('input', { class: 'mx-in', placeholder: 'https://…?utm_source=…' });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;text-align:center;min-height:24px' });
    MX.modal(T('منظف اللينكات 🧼', 'Link cleaner 🧼'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بيشيل روابط التتبع (utm وfbclid وغيرهم) من أي لينك', 'Strips trackers (utm, fbclid, etc.) from any link')),
      inp, out,
      h('div', { class: 'mx-row', style: 'gap:6px' },
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () {
          var c = U.cleanLink(inp.value);
          out.textContent = c == null ? T('لينك مش صالح', 'Invalid link') : c;
        } }, T('نظف', 'Clean')),
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () {
          var c = U.cleanLink(inp.value);
          if (c) { MX.insert(c); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); }
        } }, T('نظف وابعت', 'Clean & send')))));
  }
  MX.addTool({ id: 'linkclean', group: 'tools', icon: '🧼', ar: 'منظف اللينكات من التتبع', en: 'Link tracker cleaner', run: cleanUi });
  MX.feature('linkclean', 'بيشيل روابط التتبع من اللينكات قبل ما تبعتها', 'Strips tracking parameters from links before you share them');

  /* ---------- message splitter ---------- */
  U.splitMsg = function (text, max) {
    max = max || 1000;
    var words = String(text).split(/\s+/), parts = [], cur = '';
    words.forEach(function (w) {
      if ((cur + ' ' + w).trim().length > max && cur) { parts.push(cur); cur = w; }
      else cur = (cur ? cur + ' ' : '') + w;
      while (cur.length > max) { parts.push(cur.slice(0, max)); cur = cur.slice(max); }
    });
    if (cur) parts.push(cur);
    return parts.map(function (p, i) { return '(' + (i + 1) + '/' + parts.length + ')\n' + p; });
  };
  function splitUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '5', style: 'width:100%', placeholder: T('الصق الرسالة الطويلة…', 'Paste the long message…') });
    var max = h('input', { class: 'mx-in', type: 'number', value: '1000', style: 'width:90px' });
    var out = h('div', { class: 'mx-col', style: 'gap:6px;max-height:34vh;overflow:auto' });
    MX.modal(T('قسم الرسالة الطويلة ✂️', 'Split long message ✂️'), h('div', { class: 'mx-col' },
      ta,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, max,
        h('button', { type: 'button', class: 'mx-b', onclick: function () {
          out.innerHTML = '';
          if (!ta.value.trim()) return;
          U.splitMsg(ta.value, +max.value || 1000).forEach(function (p) {
            out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:start;white-space:pre-wrap', onclick: function () { MX.insert(p); MX.toast(T('الجزء اتنسخ للرسالة', 'Part copied to message')); } }, p));
          });
        } }, T('قسّم', 'Split'))),
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اضغط أي جزء يتنسخ للرسالة', 'Tap a part to copy it to the message')), out));
  }
  MX.addTool({ id: 'splitmsg', group: 'chat', icon: '✂️', ar: 'قسم الرسالة الطويلة لأجزاء', en: 'Split long message into parts', run: splitUi });
  MX.feature('splitmsg', 'بتقسم الرسالة الطويلة أجزاء مرقمة (1/3) جاهزة تتبعت جزء جزء', 'Splits long messages into numbered parts (1/3) ready to send');

  /* ---------- phone tools ---------- */
  U.fmtPhone = function (raw) {
    var d = String(raw).replace(/\D/g, '');
    if (d.indexOf('0020') === 0) d = d.slice(4);
    else if (d.indexOf('20') === 0 && d.length > 10) d = d.slice(2);
    if (d.length === 10 && d[0] === '1') d = '0' + d;
    if (!/^01[0-9]{9}$/.test(d)) return null;
    return { local: d, intl: '+20' + d.slice(1), wa: 'https://wa.me/20' + d.slice(1) };
  };
  function phoneUi() {
    var inp = h('input', { class: 'mx-in', inputmode: 'tel', placeholder: '01xxxxxxxxx' });
    var out = h('div', { class: 'mx-col', style: 'gap:6px' });
    MX.modal(T('أدوات رقم الموبايل 📞', 'Phone tools 📞'), h('div', { class: 'mx-col' },
      inp, out,
      h('button', { type: 'button', class: 'mx-b', onclick: function () {
        out.innerHTML = '';
        var f = U.fmtPhone(inp.value);
        if (!f) { out.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('رقم مصري مش صحيح (لازم 01 و11 رقم)', 'Invalid Egyptian number (01 + 11 digits)'))); return; }
        [[T('بالكود الدولي: ', 'International: ') + f.intl, f.intl], [T('لينك محادثة مباشر: ', 'Direct chat link: '), f.wa]].forEach(function (x) {
          out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:start;word-break:break-all', onclick: function () { MX.insert(x[1]); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, x[0]));
        });
      } }, T('حوّل', 'Convert'))));
  }
  MX.addTool({ id: 'phonetools', group: 'tools', icon: '📞', ar: 'تحويل أرقام ولينك محادثة', en: 'Phone formatter & chat link', run: phoneUi });
  MX.feature('phonetools', 'بيحول الرقم المصري للصيغة الدولية وبيعمل لينك محادثة مباشر', 'Formats Egyptian numbers internationally and makes a direct chat link');

  /* ---------- text diff ---------- */
  U.diff = function (a, b) {
    var al = String(a).split('\n'), bl = String(b).split('\n');
    var removed = al.filter(function (l) { return bl.indexOf(l) === -1; });
    var added = bl.filter(function (l) { return al.indexOf(l) === -1; });
    return { removed: removed, added: added, same: al.length - removed.length === bl.length - added.length && !removed.length && !added.length };
  };
  function diffUi() {
    var a = h('textarea', { class: 'mx-in', rows: '4', placeholder: T('النص الأول', 'First text'), style: 'width:100%' });
    var b = h('textarea', { class: 'mx-in', rows: '4', placeholder: T('النص التاني', 'Second text'), style: 'width:100%' });
    var out = h('div', { class: 'mx-col', style: 'gap:3px;max-height:30vh;overflow:auto' });
    MX.modal(T('قارن نصين 🔍', 'Compare two texts 🔍'), h('div', { class: 'mx-col' }, a, b,
      h('button', { type: 'button', class: 'mx-b', onclick: function () {
        out.innerHTML = '';
        var d = U.diff(a.value, b.value);
        if (d.same) { out.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('النصين متماثلين ✅', 'Identical ✅'))); return; }
        d.removed.forEach(function (l) { out.appendChild(h('div', { style: 'color:#e74c3c;word-break:break-word' }, '− ' + l)); });
        d.added.forEach(function (l) { out.appendChild(h('div', { style: 'color:#27ae60;word-break:break-word' }, '+ ' + l)); });
      } }, T('قارن', 'Compare')), out));
  }
});
/* emoji cipher, arabic wordle, anagram, flag quiz */
window.__mx && window.__mx.module('games3', function (MX) {
  var h = MX.h, T = MX.T;
  var G = MX.games = MX.games || {};

  /* ---------- emoji cipher ---------- */
  var emap = { a: '🍎', b: '🍌', c: '🐱', d: '🐶', e: '🥚', f: '🐸', g: '🍇', h: '🏠', i: '🍦', j: '🧃', k: '🔑', l: '🦁', m: '🌙', n: '🎵', o: '🍊', p: '🍕', q: '👑', r: '🌈', s: '⭐', t: '🌴', u: '☂', v: '🌋', w: '🌊', x: '❌', y: '🪀', z: '⚡', ' ': '➖' };
  var rmap = {};
  Object.keys(emap).forEach(function (k) { rmap[emap[k]] = k; });
  G.cipher = {
    enc: function (s) { return s.toLowerCase().split('').map(function (c) { return emap[c] || c; }).join(''); },
    dec: function (s) { var out = '', emos = s.match(/\p{Extended_Pictographic}|➖|./gsu) || []; emos.forEach(function (e) { out += rmap[e] != null ? rmap[e] : e; }); return out; }
  };
  function cipherUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%', placeholder: 'write in english letters…' });
    var out = h('div', { style: 'font-size:20px;text-align:center;word-break:break-all;min-height:30px' });
    MX.modal(T('شفرة الإيموجي 🔐', 'Emoji cipher 🔐'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بيحول الكلام الإنجليزي لشفرة إيموجي سرية، وصحابك يفكوها بنفس الأداة', 'Turns English text into a secret emoji code; friends decode with the same tool')),
      ta, out,
      h('div', { class: 'mx-row', style: 'gap:6px' },
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { out.textContent = G.cipher.enc(ta.value); } }, T('شفّر 🔒', 'Encode 🔒')),
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { out.textContent = G.cipher.dec(ta.value); } }, T('فك 🔓', 'Decode 🔓')),
        h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () { if (out.textContent) { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } } }, T('ابعت', 'Send')))));
  }
  MX.addTool({ id: 'cipher', group: 'chat', icon: '🔐', ar: 'شفرة الإيموجي السرية', en: 'Secret emoji cipher', run: cipherUi });
  MX.feature('cipher', 'شفرة سرية بتحول الكلام لإيموجيات وترجعها تاني، للعب مع صحابك', 'Secret cipher turning text into emoji and back, to play with friends');

  /* ---------- arabic wordle ---------- */
  var wWords = ['قلم', 'كتاب', 'باب', 'قمر', 'شمس', 'بحر', 'جبل', 'ورد', 'لعب', 'فول', 'خبز', 'لبن', 'عسل', 'نمر', 'أسد', 'فيل', 'حوت', 'دب', 'فرح', 'حلم', 'نجم', 'سيف', 'عقل', 'قلب', 'روح', 'نور', 'طير', 'عنب', 'تمر', 'زيت'];
  var wl = G.wordle = {
    s: null,
    start: function () {
      var w = wWords[Math.floor(Math.random() * wWords.length)];
      wl.s = { w: w, tries: [], max: 6, done: false, won: false };
      return wl.s;
    },
    mark: function (guess, word) {
      var g = guess.split(''), w = word.split(''), res = g.map(function () { return 0; }), used = w.map(function () { return false; });
      g.forEach(function (c, i) { if (w[i] === c) { res[i] = 2; used[i] = true; } });
      g.forEach(function (c, i) {
        if (res[i] === 2) return;
        for (var j = 0; j < w.length; j++) if (!used[j] && w[j] === c) { res[i] = 1; used[j] = true; break; }
      });
      return res;
    },
    guess: function (word) {
      var s = wl.s; if (!s || s.done) return null;
      word = word.trim();
      if (word.length !== s.w.length) return { err: 'len' };
      var marks = wl.mark(word, s.w);
      s.tries.push({ w: word, m: marks });
      if (word === s.w) { s.done = true; s.won = true; }
      else if (s.tries.length >= s.max) s.done = true;
      return { marks: marks, done: s.done, won: s.won, left: s.max - s.tries.length, answer: s.done ? s.w : null };
    }
  };
  function wordleUi() {
    wl.start();
    var board = h('div', { class: 'mx-col', style: 'gap:4px;align-items:center' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('خمّن الكلمة (من ٢ لـ ٣ حروف) في ٦ محاولات', 'Guess the word in 6 tries'));
    var inp = h('input', { class: 'mx-in', style: 'text-align:center;font-size:20px', maxlength: '4' });
    function row(t) {
      var r = h('div', { class: 'mx-row', style: 'gap:4px;justify-content:center' });
      t.w.split('').forEach(function (c, i) {
        r.appendChild(h('div', { style: 'width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;border-radius:6px;color:#fff;background:' + (t.m[i] === 2 ? '#27ae60' : t.m[i] === 1 ? '#d4a017' : '#555') }, c));
      });
      return r;
    }
    function go() {
      var r = wl.guess(inp.value);
      if (!r) return;
      if (r.err) { st.textContent = T('عدد الحروف غلط', 'Wrong length'); return; }
      board.appendChild(row({ w: inp.value.trim(), m: r.marks }));
      inp.value = '';
      if (r.done) st.textContent = r.won ? T('كسبت! 🎉', 'You win! 🎉') : T('خسرت! الكلمة: ', 'Lost! Word: ') + r.answer;
      else st.textContent = T('باقي ', 'Left: ') + r.left + T(' محاولات', ' tries');
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    MX.modal(T('ووردل عربي 🟩', 'Arabic Wordle 🟩'), h('div', { class: 'mx-col' }, board, st,
      h('div', { class: 'mx-row' }, inp, h('button', { type: 'button', class: 'mx-b', onclick: go }, T('خمّن', 'Guess'))),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { wl.start(); board.innerHTML = ''; st.textContent = T('كلمة جديدة', 'New word'); } }, T('كلمة جديدة', 'New word'))));
  }
  MX.addTool({ id: 'wordle', group: 'tools', icon: '🟩', ar: 'ووردل عربي (خمّن الكلمة)', en: 'Arabic wordle', run: wordleUi });
  MX.feature('wordle', 'ووردل عربي: خمّن الكلمة في ٦ محاولات بألوان خضرا وصفرا ورمادي', 'Arabic wordle: guess the word in 6 tries with green/yellow/grey hints');

  /* ---------- anagram ---------- */
  var anWords = ['مدرسة', 'كرة', 'مكتبة', 'حديقة', 'قطار', 'طائرة', 'مستشفى', 'مكتب', 'شارع', 'جامعة', 'سينما', 'ملعب'];
  var an = G.anagram = {
    s: null,
    start: function () {
      var w = anWords[Math.floor(Math.random() * anWords.length)];
      var sc = w.split('');
      do {
        for (var i = sc.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = sc[i]; sc[i] = sc[j]; sc[j] = t; }
      } while (sc.join('') === w);
      an.s = { w: w, sc: sc.join(''), tries: 0, done: false };
      return an.s;
    },
    guess: function (g) {
      var s = an.s; if (!s || s.done) return null;
      s.tries++;
      if (g.trim() === s.w) { s.done = true; return { ok: true, tries: s.tries }; }
      return { ok: false, tries: s.tries };
    }
  };
  function anUi() {
    an.start();
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var scr = h('div', { style: 'font-size:32px;font-weight:800;text-align:center;letter-spacing:3px' });
    var inp = h('input', { class: 'mx-in', style: 'text-align:center;font-size:20px' });
    function paint() { scr.textContent = an.s.sc.split('').join(' '); st.textContent = T('رتب الحروف وطلّع الكلمة · محاولات: ', 'Unscramble the letters · tries: ') + an.s.tries; }
    function go() {
      var r = an.guess(inp.value);
      if (!r) return;
      if (r.ok) { st.textContent = T('صح! في ', 'Right! In ') + r.tries + T(' محاولة 🎉', ' tries 🎉'); scr.textContent = an.s.w; }
      else st.textContent = T('لأ، جرب تاني · محاولات: ', 'No, try again · tries: ') + r.tries;
      inp.value = ''; inp.focus();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    paint();
    MX.modal(T('رتب الحروف 🔀', 'Unscramble 🔀'), h('div', { class: 'mx-col' }, scr, st,
      h('div', { class: 'mx-row' }, inp, h('button', { type: 'button', class: 'mx-b', onclick: go }, T('جرّب', 'Try'))),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { an.start(); paint(); } }, T('كلمة جديدة', 'New word'))));
  }

  /* ---------- flag quiz ---------- */
  var flags = [
    ['🇪🇬', 'مصر'], ['🇸🇦', 'السعودية'], ['🇦🇪', 'الإمارات'], ['🇲🇦', 'المغرب'], ['🇩🇿', 'الجزائر'],
    ['🇹🇷', 'تركيا'], ['🇫🇷', 'فرنسا'], ['🇩🇪', 'ألمانيا'], ['🇮🇹', 'إيطاليا'], ['🇪🇸', 'إسبانيا'],
    ['🇬🇧', 'بريطانيا'], ['🇺🇸', 'أمريكا'], ['🇯🇵', 'اليابان'], ['🇧🇷', 'البرازيل'], ['🇮🇳', 'الهند'],
    ['🇶🇦', 'قطر'], ['🇰🇼', 'الكويت'], ['🇴🇲', 'عمان'], ['🇯🇴', 'الأردن'], ['🇵🇸', 'فلسطين']
  ];
  var fq = G.flags = {
    s: null,
    start: function (n) {
      var qs = flags.slice();
      for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = qs[i]; qs[i] = qs[j]; qs[j] = t; }
      fq.s = { qs: qs.slice(0, n || 8), i: 0, ok: 0, done: false };
      return fq.s;
    },
    options: function () {
      var s = fq.s, cur = s.qs[s.i];
      var opts = [cur[1]];
      while (opts.length < 3) { var c = flags[Math.floor(Math.random() * flags.length)][1]; if (opts.indexOf(c) === -1) opts.push(c); }
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      return { flag: cur[0], opts: opts, c: opts.indexOf(cur[1]) };
    },
    answer: function (pick, correct) {
      var s = fq.s; if (!s || s.done) return null;
      var right = pick === correct;
      if (right) s.ok++;
      s.i++;
      if (s.i >= s.qs.length) s.done = true;
      return { right: right, done: s.done, score: s.ok };
    }
  };
  function flagsUi() {
    fq.start(8);
    var flagEl = h('div', { style: 'font-size:64px;text-align:center' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var opts = h('div', { class: 'mx-col', style: 'gap:6px' });
    function show() {
      var s = fq.s;
      if (s.done) { flagEl.textContent = '🏁'; st.textContent = T('خلصت! ', 'Done! ') + s.ok + '/' + s.qs.length; opts.innerHTML = ''; return; }
      var q = fq.options();
      flagEl.textContent = q.flag;
      st.textContent = T('علم إيه ده؟ · ', 'Which flag? · ') + (s.i + 1) + '/' + s.qs.length;
      opts.innerHTML = '';
      q.opts.forEach(function (o, i) {
        opts.appendChild(h('button', { type: 'button', class: 'mx-b', onclick: function () { fq.answer(i, q.c); show(); } }, o));
      });
    }
    show();
    MX.modal(T('خمّن الأعلام 🏳', 'Flag quiz 🏳'), h('div', { class: 'mx-col' }, flagEl, st, opts,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { fq.start(8); show(); } }, T('أسئلة جديدة', 'New round'))));
  }
});
/* password generator, stopwatch, encoders, hash, uuid, text effects, unit converter, morse, dice, date tools, tip calc, color lab */
window.__mx && window.__mx.module('utils3', function (MX) {
  var h = MX.h, T = MX.T;
  var U = MX.utils3 = {};

  /* ---------- password generator ---------- */
  var SETS = { lower: 'abcdefghjkmnpqrstuvwxyz', upper: 'ABCDEFGHJKMNPQRSTUVWXYZ', digit: '23456789', sym: '!@#$%&*?+-=' };
  U.pass = {};
  U.pass.gen = function (len, opts) {
    len = Math.max(4, Math.min(64, len | 0 || 16));
    opts = opts || {};
    var pool = '', need = [];
    ['lower', 'upper', 'digit', 'sym'].forEach(function (k) {
      if (opts[k] !== false) { pool += SETS[k]; need.push(SETS[k]); }
    });
    if (!pool) pool = SETS.lower, need = [SETS.lower];
    var rnd = new Uint32Array(len), out = [];
    (crypto.getRandomValues ? crypto.getRandomValues(rnd) : rnd.map(function () { return Math.random() * 4e9; }));
    for (var i = 0; i < len; i++) out.push(pool[rnd[i] % pool.length]);
    need.forEach(function (s, i) { if (i < len) out[i] = s[rnd[(i * 7 + 3) % len] % s.length]; });
    for (var j = out.length - 1; j > 0; j--) { var k2 = rnd[j] % (j + 1), t2 = out[j]; out[j] = out[k2]; out[k2] = t2; }
    return out.join('');
  };
  U.pass.strength = function (p) {
    var s = 0;
    if (p.length >= 12) s += 2; else if (p.length >= 8) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    return Math.min(4, s);
  };
  function passUi() {
    var len = h('input', { class: 'mx-in', type: 'number', value: '16', min: '4', max: '64', style: 'width:80px' });
    var out = h('div', { class: 'mx-lbl', style: 'font-family:monospace;font-size:18px;text-align:center;word-break:break-all;min-height:26px;user-select:all' });
    var bar = h('div', { style: 'height:6px;border-radius:3px;background:#333;transition:background .3s' });
    function go() {
      var p = U.pass.gen(+len.value || 16, {});
      out.textContent = p;
      var st = U.pass.strength(p);
      bar.style.background = ['#e5484d', '#e5484d', '#e5a50a', '#8bc34a', '#30a46c'][st];
      bar.style.width = ((st + 1) * 20) + '%';
      return p;
    }
    MX.modal(T('مولد باسورد 🔐', 'Password generator 🔐'), h('div', { class: 'mx-col' },
      out, h('div', { style: 'background:#222;border-radius:4px;overflow:hidden' }, bar),
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, len,
        h('button', { type: 'button', class: 'mx-b', onclick: go }, T('ولد 🎲', 'Generate 🎲')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var p = go(); MX.insert(p); } }, T('للرسالة', 'To message')))));
    go();
  }

  /* ---------- stopwatch ---------- */
  U.sw = { t0: 0, acc: 0, laps: [], running: false };
  U.sw.start = function (now) { if (!U.sw.running) { U.sw.running = true; U.sw.t0 = now == null ? Date.now() : now; } };
  U.sw.stop = function (now) { if (U.sw.running) { U.sw.acc += (now == null ? Date.now() : now) - U.sw.t0; U.sw.running = false; } return U.sw.acc; };
  U.sw.elapsed = function (now) { return U.sw.acc + (U.sw.running ? (now == null ? Date.now() : now) - U.sw.t0 : 0); };
  U.sw.lap = function (now) { var e = U.sw.elapsed(now); U.sw.laps.push(e); return e; };
  U.sw.reset = function () { U.sw.t0 = 0; U.sw.acc = 0; U.sw.laps = []; U.sw.running = false; };
  U.sw.fmt = function (ms) {
    ms = Math.max(0, ms | 0);
    var m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + '.' + (c < 10 ? '0' : '') + c;
  };
  function swUi() {
    var disp = h('div', { class: 'mx-lbl', style: 'font-size:34px;font-family:monospace;text-align:center' }, '00:00.00');
    var laps = h('div', { class: 'mx-col', style: 'gap:4px;max-height:24vh;overflow:auto' });
    var iv = null;
    var b1 = h('button', { type: 'button', class: 'mx-b', style: 'flex:1', onclick: function () {
      if (U.sw.running) { U.sw.stop(); clearInterval(iv); iv = null; b1.textContent = T('كمل ▶', 'Resume ▶'); }
      else { U.sw.start(); b1.textContent = T('وقف ⏸', 'Pause ⏸'); iv = setInterval(tick, 33); }
    } }, T('ابدأ ▶', 'Start ▶'));
    function tick() { disp.textContent = U.sw.fmt(U.sw.elapsed()); }
    MX.modal(T('ساعة إيقاف ⏱', 'Stopwatch ⏱'), h('div', { class: 'mx-col' },
      disp,
      h('div', { class: 'mx-row', style: 'gap:6px' },
        b1,
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var e = U.sw.lap(); var n = U.sw.laps.length;
          laps.insertBefore(h('div', { class: 'mx-lbl', style: 'text-align:center' }, '#' + n + ' · ' + U.sw.fmt(e)), laps.firstChild);
        } }, T('لفة', 'Lap')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { U.sw.reset(); clearInterval(iv); iv = null; disp.textContent = '00:00.00'; laps.innerHTML = ''; b1.textContent = T('ابدأ ▶', 'Start ▶'); } }, T('صفر', 'Reset'))),
      laps));
  }

  /* ---------- encoders ---------- */
  U.enc = {};
  U.enc.b64e = function (s) { return btoa(unescape(encodeURIComponent(s))); };
  U.enc.b64d = function (s) { try { return decodeURIComponent(escape(atob(String(s).trim()))); } catch (e) { return null; } };
  U.enc.urle = function (s) { return encodeURIComponent(s); };
  U.enc.urld = function (s) { try { return decodeURIComponent(s); } catch (e) { return null; } };
  U.enc.sha256 = function (s) {
    if (!crypto.subtle) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
      return Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  };
  function encUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%', placeholder: T('اكتب النص…', 'Type text…') });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;min-height:24px;text-align:center;user-select:all' });
    function btn(label, fn) { return h('button', { type: 'button', class: 'mx-b sm', style: 'flex:1', onclick: function () { var r = fn(inp.value); out.textContent = r == null ? T('مش ممكن فك التشفير ده', 'Cannot decode that') : r; } }, label); }
    MX.modal(T('تشفير وفك 🔄', 'Encode & decode 🔄'), h('div', { class: 'mx-col' },
      inp, out,
      h('div', { class: 'mx-row', style: 'gap:6px' }, btn('Base64 ⬇', U.enc.b64e), btn('Base64 ⬆', U.enc.b64d)),
      h('div', { class: 'mx-row', style: 'gap:6px' }, btn('URL ⬇', U.enc.urle), btn('URL ⬆', U.enc.urld)),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('انسخ الناتج للرسالة', 'Copy result to message'))));
  }

  /* ---------- hash ---------- */
  function hashUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%', placeholder: T('اكتب النص…', 'Type text…') });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;font-family:monospace;font-size:11px;text-align:center;user-select:all' });
    MX.modal(T('بصمة SHA-256 #️⃣', 'SHA-256 fingerprint #️⃣'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بتحسب البصمة الرقمية للنص (مفيدة للمقارنة والتحقق)', 'Computes the text fingerprint (useful for comparison and verification)')),
      inp, out,
      h('button', { type: 'button', class: 'mx-b', onclick: function () {
        out.textContent = '…';
        U.enc.sha256(inp.value).then(function (r) { out.textContent = r || T('غير مدعوم في المتصفح ده', 'Not supported in this browser'); });
      } }, T('احسب', 'Compute'))));
  }

  /* ---------- uuid ---------- */
  U.uuid = function () {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var hx = Array.from(b).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return hx.slice(0, 8) + '-' + hx.slice(8, 12) + '-' + hx.slice(12, 16) + '-' + hx.slice(16, 20) + '-' + hx.slice(20);
  };
  function uuidUi() {
    var out = h('div', { class: 'mx-lbl', style: 'font-family:monospace;font-size:15px;text-align:center;word-break:break-all;user-select:all' });
    function go() { out.textContent = U.uuid(); }
    MX.modal(T('مولد UUID 🆔', 'UUID generator 🆔'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('معرف عشوائي فريد عالميا، بيتعمل على جهازك', 'A globally unique random ID, made on your device')),
      out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b', onclick: go }, T('واحد تاني 🎲', 'Another 🎲')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); } }, T('للرسالة', 'To message')))));
    go();
  }

  /* ---------- text effects ---------- */
  U.textfx = {
    upper: function (s) { return s.toUpperCase(); },
    lower: function (s) { return s.toLowerCase(); },
    title: function (s) { return s.replace(/[a-zA-ZÀ-ɏ]+/g, function (w) { return w[0].toUpperCase() + w.slice(1).toLowerCase(); }); },
    reverse: function (s) { return Array.from(s).reverse().join(''); },
    words: function (s) { var m = s.trim().match(/\S+/g); return m ? m.length : 0; },
    chars: function (s) { return Array.from(s).length; }
  };
  function fxUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%', placeholder: T('اكتب النص…', 'Type text…') });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;min-height:24px;text-align:center;user-select:all' });
    var cnt = h('div', { class: 'mx-lbl', style: 'opacity:.7;text-align:center' });
    function upd() { cnt.textContent = U.textfx.words(inp.value) + ' ' + T('كلمة', 'words') + ' · ' + U.textfx.chars(inp.value) + ' ' + T('حرف', 'chars'); }
    inp.addEventListener('input', upd); upd();
    function btn(label, fn) { return h('button', { type: 'button', class: 'mx-b sm', style: 'flex:1', onclick: function () { out.textContent = fn(inp.value); } }, label); }
    MX.modal(T('تأثيرات النص ✨', 'Text effects ✨'), h('div', { class: 'mx-col' },
      inp, cnt, out,
      h('div', { class: 'mx-row', style: 'gap:6px' }, btn('ABC', U.textfx.upper), btn('abc', U.textfx.lower), btn('Abc', U.textfx.title), btn(T('عكس', 'Flip'), U.textfx.reverse)),
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (out.textContent) { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } } }, T('انسخ الناتج للرسالة', 'Copy result to message'))));
  }
  MX.addTool({ id: 'textfx', group: 'tools', icon: '✨', ar: 'تأثيرات وعدّ النصوص', en: 'Text effects & counter', run: fxUi });
  MX.feature('textfx', 'كابيتال وسمول وعكس النص مع عداد كلمات وحروف', 'Upper/lower/title case and reverse text with word & character counters');

  /* ---------- unit converter ---------- */
  U.conv = {
    km_mi: function (v) { return v * 0.621371; }, mi_km: function (v) { return v * 1.60934; },
    kg_lb: function (v) { return v * 2.20462; }, lb_kg: function (v) { return v * 0.453592; },
    c_f: function (v) { return v * 9 / 5 + 32; }, f_c: function (v) { return (v - 32) * 5 / 9; },
    cm_in: function (v) { return v / 2.54; }, in_cm: function (v) { return v * 2.54; },
    l_gal: function (v) { return v * 0.264172; }, gal_l: function (v) { return v * 3.78541; }
  };
  var UNITS = [
    ['km_mi', T('كم ← ميل', 'km to mi')], ['mi_km', T('ميل ← كم', 'mi to km')],
    ['kg_lb', T('كجم ← رطل', 'kg to lb')], ['lb_kg', T('رطل ← كجم', 'lb to kg')],
    ['c_f', T('مئوية ← فهرنهايت', '°C to °F')], ['f_c', T('فهرنهايت ← مئوية', '°F to °C')],
    ['cm_in', T('سم ← بوصة', 'cm to in')], ['in_cm', T('بوصة ← سم', 'in to cm')],
    ['l_gal', T('لتر ← جالون', 'L to gal')], ['gal_l', T('جالون ← لتر', 'gal to L')]
  ];
  function convUi() {
    var sel = h('select', { class: 'mx-in' });
    UNITS.forEach(function (u) { sel.appendChild(h('option', { value: u[0] }, u[1])); });
    var inp = h('input', { class: 'mx-in', type: 'number', value: '1', style: 'width:110px' });
    var out = h('div', { class: 'mx-lbl', style: 'font-size:20px;text-align:center;min-height:26px' });
    function go() { var v = parseFloat(inp.value); out.textContent = isNaN(v) ? '—' : (+U.conv[sel.value](v).toFixed(4)).toLocaleString('en'); }
    sel.addEventListener('change', go); inp.addEventListener('input', go);
    MX.modal(T('محول الوحدات 📐', 'Unit converter 📐'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, sel, inp), out));
    go();
  }
  MX.addTool({ id: 'convert', group: 'tools', icon: '📐', ar: 'محول الوحدات', en: 'Unit converter', run: convUi });
  MX.feature('convert', 'بيحول بين الوحدات الشائعة: مسافات وأوزان وحرارة وأحجام', 'Converts common units: distances, weights, temperature, volumes');

  /* ---------- morse ---------- */
  var MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--' };
  var RMORSE = {}; Object.keys(MORSE).forEach(function (k) { RMORSE[MORSE[k]] = k; });
  U.morse = {
    enc: function (s) { return Array.from(s.toLowerCase()).map(function (c) { return c === ' ' ? '/' : (MORSE[c] || ''); }).filter(function (x) { return x !== ''; }).join(' '); },
    dec: function (s) {
      return s.trim().split(/\s+/).map(function (w) { return w === '/' ? ' ' : (RMORSE[w] || null); }).join('');
    }
  };
  function morseUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%', placeholder: 'sos hello 123' });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;font-size:17px;text-align:center;min-height:26px;user-select:all' });
    MX.modal(T('شفرة مورس 📡', 'Morse code 📡'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('حروف إنجليزي وأرقام بس', 'English letters and digits only')),
      inp, out,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = U.morse.enc(inp.value); } }, T('شفر ⬇', 'Encode ⬇')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var r = U.morse.dec(inp.value); out.textContent = r.indexOf('null') > -1 ? T('شفرة غير صالحة', 'Invalid code') : r; } }, T('فك ⬆', 'Decode ⬆')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var code = U.morse.enc(inp.value); if (!code || !MX.audio || !MX.audio.ok) return;
          var t = 0;
          code.split('').forEach(function (c) {
            if (c === '.') { setTimeout(function () { MX.audio.play(700, 0.07); }, t); t += 120; }
            else if (c === '-') { setTimeout(function () { MX.audio.play(700, 0.2); }, t); t += 280; }
            else t += 200;
          });
        } }, T('اسمع 🔊', 'Play 🔊')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (out.textContent) MX.insert(out.textContent); } }, T('للرسالة', 'To message')))));
  }

  /* ---------- dice & random ---------- */
  U.rng = {
    int: function (min, max) { var b = new Uint32Array(1); crypto.getRandomValues(b); return min + b[0] % (max - min + 1); },
    dice: function (n, sides) { var r = []; for (var i = 0; i < Math.max(1, Math.min(20, n | 0 || 1)); i++) r.push(U.rng.int(1, Math.max(2, sides | 0 || 6))); return r; },
    coin: function () { return U.rng.int(0, 1) === 1; },
    pick: function (arr) { return arr.length ? arr[U.rng.int(0, arr.length - 1)] : null; }
  };
  function diceUi() {
    var n = h('input', { class: 'mx-in', type: 'number', value: '1', min: '1', max: '20', style: 'width:70px' });
    var sides = h('input', { class: 'mx-in', type: 'number', value: '6', min: '2', max: '100', style: 'width:70px' });
    var out = h('div', { class: 'mx-lbl', style: 'font-size:26px;text-align:center;min-height:34px' });
    MX.modal(T('نرد وعشوائي 🎲', 'Dice & random 🎲'), h('div', { class: 'mx-col' },
      out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px;align-items:center' },
        n, h('span', { class: 'mx-lbl' }, '🎲'), sides,
        h('button', { type: 'button', class: 'mx-b', onclick: function () {
          var r = U.rng.dice(+n.value, +sides.value);
          out.textContent = r.join('  ') + (r.length > 1 ? '  =  ' + r.reduce(function (a, b) { return a + b; }, 0) : '');
        } }, T('ارم', 'Roll'))),
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = U.rng.coin() ? T('صورة 🪙', 'Heads 🪙') : T('كتابة 🪙', 'Tails 🪙'); } }, T('عملة', 'Flip coin')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = U.rng.int(1, 100); } }, T('رقم 1-100', 'Number 1-100')))));
  }
  MX.addTool({ id: 'dice', group: 'fun', icon: '🎲', ar: 'نرد وعملة وأرقام عشوائية', en: 'Dice, coin & random numbers', run: diceUi });
  MX.feature('dice', 'بيرمي نرد بأي عدد أوجه ويقلب عملة ويطلع أرقام عشوائية', 'Rolls dice with any sides, flips coins, picks random numbers');

  /* ---------- date tools ---------- */
  U.dates = {
    age: function (birth, now) {
      var b = new Date(birth), n = now ? new Date(now) : new Date();
      if (isNaN(b)) return null;
      var y = n.getFullYear() - b.getFullYear();
      if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--;
      return y;
    },
    diffDays: function (a, b) {
      var d1 = new Date(a), d2 = new Date(b);
      if (isNaN(d1) || isNaN(d2)) return null;
      return Math.round((d2 - d1) / 86400000);
    },
    countdown: function (target, now) {
      var t = new Date(target) - (now ? new Date(now) : new Date());
      if (isNaN(t)) return null;
      var past = t < 0; t = Math.abs(t);
      return { days: Math.floor(t / 86400000), hours: Math.floor(t / 3600000) % 24, mins: Math.floor(t / 60000) % 60, past: past };
    }
  };
  function datesUi() {
    var d1 = h('input', { class: 'mx-in', type: 'date' });
    var d2 = h('input', { class: 'mx-in', type: 'date' });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    d2.value = new Date().toISOString().slice(0, 10);
    MX.modal(T('حاسبة التواريخ 📅', 'Date calculator 📅'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, d1, d2),
      out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var a = U.dates.age(d1.value, d2.value);
          out.textContent = a == null ? T('اختار تاريخ', 'Pick a date') : T('العمر: ', 'Age: ') + a + ' ' + T('سنة', 'years');
        } }, T('العمر', 'Age')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var d = U.dates.diffDays(d1.value, d2.value);
          out.textContent = d == null ? T('اختار تاريخين', 'Pick two dates') : Math.abs(d) + ' ' + T('يوم فرق', 'days apart');
        } }, T('الفرق', 'Difference')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var c = U.dates.countdown(d1.value);
          out.textContent = !c ? T('اختار تاريخ', 'Pick a date') : (c.past ? T('فات من ', 'Passed ') : T('فاضل ', 'Left ')) + c.days + T(' يوم ', 'd ') + c.hours + T(' ساعة ', 'h ') + c.mins + T(' دقيقة', 'm');
        } }, T('عد تنازلي', 'Countdown')))));
  }
  MX.addTool({ id: 'agecalc', group: 'tools', icon: '📅', ar: 'حاسبة العمر والتواريخ', en: 'Age & date calculator', run: datesUi });
  MX.feature('agecalc', 'بيحسب عمرك والفرق بين تاريخين وعد تنازلي لأي مناسبة', 'Calculates your age, days between dates, and countdowns to events');

  /* ---------- tip & split ---------- */
  U.tip = function (bill, pct, people) {
    bill = +bill || 0; pct = +pct || 0; people = Math.max(1, people | 0 || 1);
    var t = bill * pct / 100, tot = bill + t;
    return { tip: +t.toFixed(2), total: +tot.toFixed(2), each: +(tot / people).toFixed(2) };
  };
  function tipUi() {
    var bill = h('input', { class: 'mx-in', type: 'number', placeholder: T('الحساب', 'Bill'), style: 'width:100px' });
    var pct = h('input', { class: 'mx-in', type: 'number', value: '10', style: 'width:70px' });
    var ppl = h('input', { class: 'mx-in', type: 'number', value: '1', min: '1', style: 'width:60px' });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      var r = U.tip(bill.value, pct.value, ppl.value);
      out.textContent = bill.value ? (T('إكرامية ', 'Tip ') + r.tip + ' · ' + T('الإجمالي ', 'Total ') + r.total + ' · ' + T('للشخص ', 'Each ') + r.each) : '—';
    }
    [bill, pct, ppl].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة الإكرامية 💵', 'Tip calculator 💵'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px;align-items:center' },
        bill, pct, h('span', { class: 'mx-lbl' }, '%'), ppl, h('span', { class: 'mx-lbl' }, '👥')),
      out));
    go();
  }
  MX.addTool({ id: 'tipcalc', group: 'tools', icon: '💵', ar: 'حاسبة الإكرامية وتقسيم الحساب', en: 'Tip & bill split calculator', run: tipUi });
  MX.feature('tipcalc', 'بيحسب الإكرامية ويقسم الحساب على الأصحاب', 'Calculates tips and splits the bill between friends');

  /* ---------- color lab ---------- */
  U.color = {
    hex2rgb: function (hex) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
      if (!m) return null;
      var v = parseInt(m[1], 16);
      return { r: v >> 16 & 255, g: v >> 8 & 255, b: v & 255 };
    },
    rgb2hex: function (r, g, b) {
      return '#' + [r, g, b].map(function (v) { v = Math.max(0, Math.min(255, v | 0)); return ('0' + v.toString(16)).slice(-2); }).join('');
    },
    lum: function (c) {
      var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    },
    contrast: function (h1, h2) {
      var c1 = U.color.hex2rgb(h1), c2 = U.color.hex2rgb(h2);
      if (!c1 || !c2) return null;
      var l1 = U.color.lum(c1), l2 = U.color.lum(c2);
      return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
    },
    rand: function () { return U.color.rgb2hex(U.rng.int(0, 255), U.rng.int(0, 255), U.rng.int(0, 255)); }
  };
  function colorUi() {
    var inp = h('input', { class: 'mx-in', value: '#7c5cff', style: 'width:100px;font-family:monospace' });
    var prev = h('div', { style: 'width:100%;height:60px;border-radius:10px;background:#7c5cff' });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;font-family:monospace;font-size:12px' });
    var pal = h('div', { class: 'mx-row', style: 'gap:4px;justify-content:center' });
    function go() {
      var c = U.color.hex2rgb(inp.value);
      if (!c) { out.textContent = T('لون غير صالح', 'Invalid color'); return; }
      var hx = inp.value[0] === '#' ? inp.value : '#' + inp.value;
      prev.style.background = hx;
      out.textContent = 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ') · ' + T('تباين مع الأبيض ', 'contrast on white ') + U.color.contrast(hx, '#ffffff');
    }
    inp.addEventListener('input', go);
    MX.modal(T('معمل الألوان 🎨', 'Color lab 🎨'), h('div', { class: 'mx-col' },
      prev,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, inp,
        h('button', { type: 'button', class: 'mx-b sm', onclick: go }, T('حول', 'Convert'))),
      out, pal,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
        pal.innerHTML = '';
        for (var i = 0; i < 5; i++) (function (hx) {
          pal.appendChild(h('button', { type: 'button', title: hx, style: 'width:36px;height:36px;border-radius:8px;border:none;background:' + hx, onclick: function () { inp.value = hx; go(); } }));
        })(U.color.rand());
      } }, T('لوحة عشوائية 🎲', 'Random palette 🎲'))));
    go();
  }
  MX.addTool({ id: 'passgenx', group: 'tools', icon: '🔐', ar: 'مولد كلمات سر قوية', en: 'Strong password generator', run: passUi });
  MX.feature('passgenx', 'بيعمل باسوردات عشوائية قوية مع مؤشر للقوة', 'Generates strong random passwords with a strength meter');
});/* minesweeper, connect four, sliding puzzle, math sprint */
window.__mx && window.__mx.module('games4', function (MX) {
  var h = MX.h, T = MX.T;
  var G = MX.games;

  /* ---------- minesweeper ---------- */
  G.mines = {
    s: null,
    start: function (n, m) {
      n = n || 9; m = m || 10;
      var cells = [], i;
      for (i = 0; i < n * n; i++) cells.push({ mine: false, open: false, flag: false, adj: 0 });
      var placed = 0;
      while (placed < m) { var k = Math.floor(Math.random() * n * n); if (!cells[k].mine) { cells[k].mine = true; placed++; } }
      for (i = 0; i < n * n; i++) {
        var x = i % n, y = Math.floor(i / n), c = 0;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < n && ny >= 0 && ny < n && cells[ny * n + nx].mine) c++;
        }
        cells[i].adj = c;
      }
      G.mines.s = { n: n, mines: m, cells: cells, dead: false, won: false };
      return G.mines.s;
    },
    open: function (i) {
      var s = G.mines.s; if (!s || s.dead || s.won) return null;
      var c = s.cells[i]; if (!c || c.open || c.flag) return null;
      if (c.mine) { c.open = true; s.dead = true; return { dead: true }; }
      var stack = [i];
      while (stack.length) {
        var j = stack.pop(), cc = s.cells[j];
        if (cc.open || cc.flag || cc.mine) continue;
        cc.open = true;
        if (cc.adj === 0) {
          var x = j % s.n, y = Math.floor(j / s.n);
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < s.n && ny >= 0 && ny < s.n) stack.push(ny * s.n + nx);
          }
        }
      }
      var closed = s.cells.filter(function (z) { return !z.open; }).length;
      if (closed === s.mines) s.won = true;
      return { won: s.won, dead: false };
    },
    toggleFlag: function (i) {
      var s = G.mines.s; if (!s || s.dead || s.won) return null;
      var c = s.cells[i]; if (!c || c.open) return null;
      c.flag = !c.flag; return c.flag;
    }
  };
  function minesUi() {
    var grid = h('div', { style: 'display:grid;gap:3px;justify-content:center' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function render() {
      var s = G.mines.s;
      grid.style.gridTemplateColumns = 'repeat(' + s.n + ',30px)';
      grid.innerHTML = '';
      s.cells.forEach(function (c, i) {
        var b = h('button', {
          type: 'button', class: 'mx-b sm', style: 'width:30px;height:30px;padding:0;font-size:13px' + (c.open ? ';opacity:.55' : ''),
          onclick: function () {
            var r = G.mines.open(i);
            if (r && r.dead) st.textContent = T('خسرت! 💥', 'Boom! 💥');
            if (G.mines.s.won) st.textContent = T('كسبت! 🎉', 'You win! 🎉');
            render();
          },
          oncontextmenu: function (e) { e.preventDefault(); G.mines.toggleFlag(i); render(); }
        }, c.open ? (c.mine ? '💥' : (c.adj || '')) : (c.flag ? '🚩' : ''));
        grid.appendChild(b);
      });
      var flags = s.cells.filter(function (z) { return z.flag; }).length;
      if (!s.dead && !s.won) st.textContent = '💣 ' + s.mines + ' · 🚩 ' + flags + T(' (كليك يمين = علم)', ' (right-click = flag)');
    }
    G.mines.start();
    render();
    MX.modal(T('كانسة الألغام 💣', 'Minesweeper 💣'), h('div', { class: 'mx-col' }, st, grid,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { G.mines.start(); render(); } }, T('جديدة 🔄', 'New 🔄'))));
  }

  /* ---------- connect four ---------- */
  G.c4 = {
    s: null,
    start: function () { G.c4.s = { b: Array(42).fill(0), turn: 1, over: false, winner: 0 }; return G.c4.s; },
    drop: function (col) {
      var s = G.c4.s; if (!s || s.over || col < 0 || col > 6) return null;
      for (var r = 5; r >= 0; r--) {
        if (!s.b[r * 7 + col]) {
          s.b[r * 7 + col] = s.turn;
          var w = G.c4.checkWin(r, col);
          if (w) { s.over = true; s.winner = s.turn; }
          else if (s.b.indexOf(0) === -1) { s.over = true; s.winner = 0; }
          else s.turn = 3 - s.turn;
          return { row: r, winner: s.winner, over: s.over };
        }
      }
      return null;
    },
    checkWin: function (r, c) {
      var s = G.c4.s, p = s.b[r * 7 + c];
      var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (var d = 0; d < 4; d++) {
        var n = 1;
        for (var sgn = -1; sgn <= 1; sgn += 2) {
          var x = c + dirs[d][0] * sgn, y = r + dirs[d][1] * sgn;
          while (x >= 0 && x < 7 && y >= 0 && y < 6 && s.b[y * 7 + x] === p) { n++; x += dirs[d][0] * sgn; y += dirs[d][1] * sgn; }
        }
        if (n >= 4) return true;
      }
      return false;
    }
  };
  function c4Ui() {
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var grid = h('div', { style: 'display:grid;grid-template-columns:repeat(7,38px);gap:4px;justify-content:center' });
    function render() {
      var s = G.c4.s;
      grid.innerHTML = '';
      st.textContent = s.over ? (s.winner ? (s.winner === 1 ? T('الأحمر كسب! 🔴', 'Red wins! 🔴') : T('الأصفر كسب! 🟡', 'Yellow wins! 🟡')) : T('تعادل!', 'Draw!')) : (s.turn === 1 ? T('دور الأحمر 🔴', 'Red to play 🔴') : T('دور الأصفر 🟡', 'Yellow to play 🟡'));
      for (var i = 0; i < 42; i++) (function (i) {
        var v = s.b[i];
        grid.appendChild(h('button', {
          type: 'button', style: 'width:38px;height:38px;border-radius:50%;border:none;font-size:16px;background:' + (v === 1 ? '#e5484d' : v === 2 ? '#e5a50a' : '#2a2a35'),
          onclick: function () { G.c4.drop(i % 7); render(); }
        }, v ? '' : ''));
      })(i);
    }
    G.c4.start(); render();
    MX.modal(T('أربعة تكسب 🔴', 'Connect Four 🔴'), h('div', { class: 'mx-col' }, st, grid,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { G.c4.start(); render(); } }, T('جديدة 🔄', 'New 🔄'))));
  }

  /* ---------- sliding puzzle ---------- */
  G.slide = {
    s: null,
    start: function () {
      var a = [1, 2, 3, 4, 5, 6, 7, 8, 0], i;
      do {
        for (i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      } while (!G.slide.solvable(a) || G.slide.solved(a));
      G.slide.s = { b: a, moves: 0 };
      return G.slide.s;
    },
    solvable: function (a) {
      var inv = 0;
      for (var i = 0; i < 9; i++) for (var j = i + 1; j < 9; j++) if (a[i] && a[j] && a[i] > a[j]) inv++;
      return inv % 2 === 0;
    },
    solved: function (a) { for (var i = 0; i < 8; i++) if (a[i] !== i + 1) return false; return true; },
    move: function (i) {
      var s = G.slide.s; if (!s) return false;
      var z = s.b.indexOf(0), zx = z % 3, zy = Math.floor(z / 3), ix = i % 3, iy = Math.floor(i / 3);
      if (Math.abs(zx - ix) + Math.abs(zy - iy) !== 1) return false;
      s.b[z] = s.b[i]; s.b[i] = 0; s.moves++;
      return true;
    },
    won: function () { return G.slide.s && G.slide.solved(G.slide.s.b); }
  };
  function slideUi() {
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var grid = h('div', { style: 'display:grid;grid-template-columns:repeat(3,64px);gap:5px;justify-content:center' });
    function render() {
      var s = G.slide.s;
      grid.innerHTML = '';
      st.textContent = G.slide.won() ? T('حليتها في ', 'Solved in ') + s.moves + T(' حركة! 🎉', ' moves! 🎉') : T('الحركات: ', 'Moves: ') + s.moves;
      s.b.forEach(function (v, i) {
        grid.appendChild(h('button', {
          type: 'button', class: 'mx-b', style: 'width:64px;height:64px;font-size:22px' + (v ? '' : ';visibility:hidden'),
          onclick: function () { G.slide.move(i); render(); }
        }, v ? String(v) : ''));
      });
    }
    G.slide.start(); render();
    MX.modal(T('الأحجية المنزلقة 🧩', 'Sliding puzzle 🧩'), h('div', { class: 'mx-col' }, st, grid,
      h('button', { type: 'button', class: 'mx-b sm', onclick: function () { G.slide.start(); render(); } }, T('جديدة 🔄', 'New 🔄'))));
  }

  /* ---------- math sprint ---------- */
  G.math = {
    s: null,
    start: function (secs) { G.math.s = { ok: 0, n: 0, end: Date.now() + (secs || 60) * 1000, q: null }; G.math.next(); return G.math.s; },
    next: function () {
      var s = G.math.s, a = 2 + Math.floor(Math.random() * (8 + s.ok)), b = 2 + Math.floor(Math.random() * (8 + s.ok));
      var ops = ['+', '-', '×'], op = ops[Math.floor(Math.random() * 3)];
      if (op === '-' && b > a) { var t = a; a = b; b = t; }
      var ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
      s.q = { txt: a + ' ' + op + ' ' + b, ans: ans };
      return s.q;
    },
    answer: function (v) {
      var s = G.math.s; if (!s || !s.q) return null;
      var ok = +v === s.q.ans;
      s.n++; if (ok) s.ok++;
      G.math.next();
      return ok;
    },
    timeLeft: function () { return Math.max(0, G.math.s.end - Date.now()); },
    over: function () { return G.math.timeLeft() <= 0; }
  };
  function mathUi() {
    var q = h('div', { class: 'mx-lbl', style: 'font-size:30px;text-align:center;font-family:monospace' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var inp = h('input', { class: 'mx-in', type: 'number', style: 'width:110px;text-align:center' });
    var iv = null;
    function tick() {
      var t = Math.ceil(G.math.timeLeft() / 1000);
      if (G.math.over()) {
        clearInterval(iv);
        st.textContent = T('خلص الوقت! صح ', 'Time up! Correct ') + G.math.s.ok + T(' من ', ' of ') + G.math.s.n;
        q.textContent = '🏁';
      } else st.textContent = '⏱ ' + t + T(' ث · صح: ', 's · ok: ') + G.math.s.ok;
    }
    function ask() { q.textContent = G.math.s.q.txt + ' = ?'; inp.value = ''; inp.focus(); }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !G.math.over()) { G.math.answer(inp.value); ask(); }
    });
    MX.modal(T('سباق الحساب 🧮', 'Math sprint 🧮'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('٦٠ ثانية، أكبر عدد إجابات صح', '60 seconds, as many correct as you can')),
      st, q,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, inp,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { if (!G.math.over()) { G.math.answer(inp.value); ask(); } } }, T('✓', '✓')))));
    G.math.start(); ask(); tick(); iv = setInterval(tick, 250);
  }
});
/* typing speed test, stroop test, team generator, pomodoro, decision picker */
window.__mx && window.__mx.module('fun3', function (MX) {
  var h = MX.h, T = MX.T;
  var F = MX.fun3 = {};

  /* ---------- typing speed ---------- */
  var SAMPLES = {
    ar: ['السرعة في الكتابة مهارة بتتعلمها بالتدريب كل يوم', 'الشمس بتشرق من الشرق وبتغرب في الغرب كل يوم', 'القراءة غذاء العقل والكتاب صديق لا يخون'],
    en: ['the quick brown fox jumps over the lazy dog', 'practice makes perfect so keep typing every day', 'a journey of a thousand miles begins with one step']
  };
  F.type = {
    s: null,
    start: function (lang) {
      var arr = SAMPLES[lang === 'en' ? 'en' : 'ar'];
      F.type.s = { target: arr[Math.floor(Math.random() * arr.length)], t0: 0 };
      return F.type.s.target;
    },
    begin: function () { if (F.type.s && !F.type.s.t0) F.type.s.t0 = Date.now(); },
    score: function (typed, target, ms) {
      var words = target.trim().split(/\s+/).length;
      var mins = Math.max(ms / 60000, 1 / 600);
      var wpm = Math.round(words * (typed.trim() === target.trim() ? 1 : typed.trim().length / Math.max(target.trim().length, 1)) / mins);
      var acc = 0, len = Math.max(typed.length, target.length, 1);
      for (var i = 0; i < len; i++) if (typed[i] === target[i]) acc++;
      return { wpm: wpm, acc: Math.round(acc / len * 100) };
    },
    finish: function (typed) {
      var s = F.type.s; if (!s) return null;
      var ms = Date.now() - (s.t0 || Date.now());
      return F.type.score(typed, s.target, ms);
    }
  };
  function typeUi() {
    var lang = 'ar';
    var target = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:17px;padding:8px;background:#222;border-radius:8px' });
    var inp = h('textarea', { class: 'mx-in', rows: '3', style: 'width:100%' });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function fresh() { target.textContent = F.type.start(lang); inp.value = ''; out.textContent = ''; }
    inp.addEventListener('input', function () { F.type.begin(); });
    MX.modal(T('اختبار سرعة الكتابة ⌨', 'Typing speed test ⌨'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { lang = 'ar'; fresh(); } }, 'عربي'),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { lang = 'en'; fresh(); } }, 'English')),
      target, inp, out,
      h('button', { type: 'button', class: 'mx-b', onclick: function () {
        var r = F.type.finish(inp.value);
        if (r) out.textContent = '⚡ ' + r.wpm + ' WPM · ' + T('دقة ', 'accuracy ') + r.acc + '%';
      } }, T('خلصت ✓', 'Done ✓'))));
    fresh();
  }

  /* ---------- stroop ---------- */
  var COLORS = [['أحمر', 'red', '#e5484d'], ['أزرق', 'blue', '#3b82f6'], ['أخضر', 'green', '#30a46c'], ['أصفر', 'yellow', '#e5a50a']];
  F.stroop = {
    s: null,
    start: function () { F.stroop.s = { ok: 0, n: 0, cur: null }; return F.stroop.next(); },
    next: function () {
      var wi = Math.floor(Math.random() * 4), ii = Math.floor(Math.random() * 4);
      var cur = { word: COLORS[wi][0], ink: COLORS[ii][2], inkName: COLORS[ii][0] };
      F.stroop.s.cur = cur;
      return cur;
    },
    answer: function (colorIdx) {
      var s = F.stroop.s; if (!s || !s.cur) return null;
      var ok = COLORS[colorIdx][2] === s.cur.ink;
      s.n++; if (ok) s.ok++;
      F.stroop.next();
      return ok;
    }
  };
  function stroopUi() {
    var word = h('div', { style: 'font-size:44px;font-weight:bold;text-align:center;min-height:60px' });
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function render() {
      var c = F.stroop.s.cur;
      word.textContent = c.word;
      word.style.color = c.ink;
      st.textContent = T('صح: ', 'Correct: ') + F.stroop.s.ok + ' / ' + F.stroop.s.n;
    }
    var row = h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px;flex-wrap:wrap' });
    COLORS.forEach(function (c, i) {
      row.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'border-bottom:3px solid ' + c[2], onclick: function () { F.stroop.answer(i); render(); } }, c[0]));
    });
    MX.modal(T('اختبار ستروب 🎨', 'Stroop test 🎨'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('اختار لون الحبر مش معنى الكلمة!', 'Pick the ink color, not the word meaning!')),
      word, st, row));
    F.stroop.start(); render();
  }

  /* ---------- team generator ---------- */
  F.teams = {
    split: function (names, k) {
      names = names.filter(function (n) { return n && n.trim(); });
      k = Math.max(2, Math.min(names.length, k | 0 || 2));
      var pool = names.slice(), teams = [];
      for (var i = 0; i < k; i++) teams.push([]);
      for (i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      pool.forEach(function (n, i) { teams[i % k].push(n); });
      return teams;
    }
  };
  function teamsUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '5', style: 'width:100%', placeholder: T('اسم في كل سطر…', 'One name per line…') });
    var k = h('input', { class: 'mx-in', type: 'number', value: '2', min: '2', max: '10', style: 'width:60px' });
    var out = h('div', { class: 'mx-col', style: 'gap:6px' });
    MX.modal(T('مولد الفرق ⚽', 'Team generator ⚽'), h('div', { class: 'mx-col' },
      ta,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px;align-items:center' },
        h('span', { class: 'mx-lbl' }, T('عدد الفرق:', 'Teams:')), k,
        h('button', { type: 'button', class: 'mx-b', onclick: function () {
          out.innerHTML = '';
          var names = ta.value.split('\n');
          if (names.filter(function (n) { return n.trim(); }).length < 2) { MX.toast(T('اكتب اسمين على الأقل', 'Add at least two names')); return; }
          F.teams.split(names, +k.value).forEach(function (tm, i) {
            out.appendChild(h('div', { class: 'mx-lbl', style: 'background:#222;border-radius:8px;padding:6px;text-align:center' },
              T('فريق ', 'Team ') + (i + 1) + ': ' + tm.join('، ')));
          });
        } }, T('قسم 🎲', 'Split 🎲'))),
      out));
  }

  /* ---------- pomodoro ---------- */
  F.pomo = {
    s: null,
    start: function (workMin, breakMin) {
      F.pomo.s = { phase: 'work', end: Date.now() + (workMin || 25) * 60000, work: workMin || 25, brk: breakMin || 5, rounds: 1 };
      return F.pomo.s;
    },
    left: function (now) { return Math.max(0, F.pomo.s.end - (now || Date.now())); },
    tick: function (now) {
      var s = F.pomo.s; if (!s) return null;
      if (F.pomo.left(now) > 0) return null;
      if (s.phase === 'work') { s.phase = 'break'; s.end = (now || Date.now()) + s.brk * 60000; }
      else { s.phase = 'work'; s.end = (now || Date.now()) + s.work * 60000; s.rounds++; }
      return s.phase;
    },
    stop: function () { F.pomo.s = null; }
  };
  function pomoUi() {
    var disp = h('div', { class: 'mx-lbl', style: 'font-size:38px;font-family:monospace;text-align:center' }, '25:00');
    var st = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var iv = null;
    function fmt(ms) { var m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
    function tick() {
      if (!F.pomo.s) { clearInterval(iv); return; }
      disp.textContent = fmt(F.pomo.left());
      var sw = F.pomo.tick();
      if (sw === 'break') { st.textContent = T('وقت الراحة ☕ جولة ', 'Break time ☕ round ') + F.pomo.s.rounds; MX.toast(T('خلصت الجلسة! خد راحة ☕', 'Session done! Take a break ☕')); }
      else if (sw === 'work') { st.textContent = T('جولة ', 'Round ') + F.pomo.s.rounds + T(' · ركز! 🍅', ' · focus! 🍅'); MX.toast(T('الراحة خلصت، ارجع للشغل 🍅', 'Break over, back to focus 🍅')); }
    }
    MX.modal(T('بومودورو 🍅', 'Pomodoro 🍅'), h('div', { class: 'mx-col' },
      st, disp,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b', onclick: function () {
          F.pomo.start(25, 5);
          st.textContent = T('جولة 1 · ركز! 🍅', 'Round 1 · focus! 🍅');
          clearInterval(iv); iv = setInterval(tick, 500); tick();
        } }, T('ابدأ ٢٥/٥', 'Start 25/5')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          F.pomo.start(50, 10);
          st.textContent = T('جولة 1 · ركز! 🍅', 'Round 1 · focus! 🍅');
          clearInterval(iv); iv = setInterval(tick, 500); tick();
        } }, T('٥٠/١٠', '50/10')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { F.pomo.stop(); clearInterval(iv); disp.textContent = '25:00'; st.textContent = ''; } }, T('إيقاف', 'Stop')))));
  }

  /* ---------- decision picker ---------- */
  F.decide = {
    pick: function (opts) {
      opts = opts.filter(function (o) { return o && o.trim(); });
      if (!opts.length) return null;
      var b = new Uint32Array(1); crypto.getRandomValues(b);
      return opts[b[0] % opts.length];
    },
    shuffle: function (arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
  };
  function decideUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '4', style: 'width:100%', placeholder: T('اختيار في كل سطر…\nبيتزا\nكشري\nسوشي', 'One option per line…') });
    var out = h('div', { class: 'mx-lbl', style: 'font-size:24px;text-align:center;min-height:32px' });
    MX.modal(T('عجلة القرار 🎡', 'Decision wheel 🎡'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('محتار؟ اكتب الاختيارات وسيبها علينا', 'Torn? List the options and leave it to us')),
      ta, out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b', onclick: function () {
          var p = F.decide.pick(ta.value.split('\n'));
          out.textContent = p == null ? T('اكتب اختيارات الأول', 'Add options first') : '🎯 ' + p;
        } }, T('اختار 🎲', 'Pick 🎲')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var opts = ta.value.split('\n').filter(function (o) { return o.trim(); });
          out.textContent = opts.length ? F.decide.shuffle(opts).join(' ← ') : T('اكتب اختيارات الأول', 'Add options first');
        } }, T('رتب عشوائي', 'Shuffle order')))));
  }
  MX.addTool({ id: 'decide', group: 'fun', icon: '🎡', ar: 'عجلة القرار للحيرانين', en: 'Decision wheel picker', run: decideUi });
  MX.feature('decide', 'بيختار عشوائيا بين اختياراتك لما تكون محتار', 'Picks randomly between your options when you cannot decide');
  MX.addTool({ id: 'teamrnd', group: 'fun', icon: '⚽', ar: 'تقسيم الأصحاب لفرق عشوائية', en: 'Random team generator', run: teamsUi });
MX.feature('teamrnd', 'بيقسم قائمة أسماء لفرق متوازنة عشوائيا', 'Splits a list of names into balanced random teams');
});/* zakat calculator, loan calculator, fuel calculator, percentage calculator, reading time, random quote */
window.__mx && window.__mx.module('tools4', function (MX) {
  var h = MX.h, T = MX.T;
  var U = MX.tools4 = {};

  /* ---------- zakat ---------- */
  U.zakat = function (cash, goldG, silverG, debts) {
    cash = +cash || 0; goldG = +goldG || 0; silverG = +silverG || 0; debts = +debts || 0;
    var goldVal = goldG * 0, silverVal = silverG * 0; // values need live prices; weight tracked separately
    var total = cash + goldVal + silverVal - debts;
    var nisabG = 85; // grams of gold nisab
    return { total: +total.toFixed(2), due: +(Math.max(0, total) * 0.025).toFixed(2), nisabG: nisabG, note: true };
  };
  function zakatUi() {
    var cash = h('input', { class: 'mx-in', type: 'number', placeholder: T('كاش ومدخرات', 'Cash & savings') });
    var gold = h('input', { class: 'mx-in', type: 'number', placeholder: T('قيمة الذهب', 'Gold value') });
    var silver = h('input', { class: 'mx-in', type: 'number', placeholder: T('قيمة الفضة', 'Silver value') });
    var debts = h('input', { class: 'mx-in', type: 'number', placeholder: T('ديون عليك', 'Debts you owe') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      var total = (+cash.value || 0) + (+gold.value || 0) + (+silver.value || 0) - (+debts.value || 0);
      var due = Math.max(0, total) * 0.025;
      out.textContent = T('الوعاء: ', 'Base: ') + (+total.toFixed(2)).toLocaleString('en') + T(' · الزكاة (٢.٥٪): ', ' · Zakat (2.5%): ') + (+due.toFixed(2)).toLocaleString('en');
    }
    [cash, gold, silver, debts].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة الزكاة 🕌', 'Zakat calculator 🕌'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('الزكاة ٢.٥٪ من الوعاء بعد خصم الديون. النصاب = قيمة ٨٥ جرام ذهب، تأكد من بلوغه.', 'Zakat is 2.5% of the base after debts. Nisab = value of 85g of gold; make sure you reach it.')),
      cash, gold, silver, debts, out));
  }

  /* ---------- loan ---------- */
  U.loan = function (principal, annualPct, months) {
    principal = +principal || 0; annualPct = +annualPct || 0; months = Math.max(1, months | 0 || 1);
    var r = annualPct / 1200;
    var pay = r === 0 ? principal / months : principal * r / (1 - Math.pow(1 + r, -months));
    var total = pay * months;
    return { monthly: +pay.toFixed(2), total: +total.toFixed(2), interest: +(total - principal).toFixed(2) };
  };
  function loanUi() {
    var p = h('input', { class: 'mx-in', type: 'number', placeholder: T('المبلغ', 'Amount') });
    var pct = h('input', { class: 'mx-in', type: 'number', placeholder: T('الفايدة السنوية ٪', 'Annual rate %') });
    var m = h('input', { class: 'mx-in', type: 'number', placeholder: T('عدد الشهور', 'Months') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      if (!p.value || !m.value) { out.textContent = ''; return; }
      var r = U.loan(p.value, pct.value, m.value);
      out.textContent = T('القسط: ', 'Monthly: ') + r.monthly.toLocaleString('en') + T(' · الإجمالي: ', ' · Total: ') + r.total.toLocaleString('en') + T(' · الفايدة: ', ' · Interest: ') + r.interest.toLocaleString('en');
    }
    [p, pct, m].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة القروض 🏦', 'Loan calculator 🏦'), h('div', { class: 'mx-col' }, p, pct, m, out));
  }
  MX.addTool({ id: 'loancalc', group: 'tools', icon: '🏦', ar: 'حاسبة أقساط القروض', en: 'Loan installment calculator', run: loanUi });
  MX.feature('loancalc', 'بيحسب القسط الشهري وإجمالي الفايدة لأي قرض', 'Calculates monthly installments and total interest for any loan');

  /* ---------- fuel ---------- */
  U.fuel = function (km, liters, price) {
    km = +km || 0; liters = +liters || 0; price = +price || 0;
    return {
      per100: liters > 0 && km > 0 ? +(liters / km * 100).toFixed(2) : null,
      cost: +(liters * price).toFixed(2),
      perKm: km > 0 ? +(liters * price / km).toFixed(3) : null
    };
  };
  function fuelUi() {
    var km = h('input', { class: 'mx-in', type: 'number', placeholder: T('كيلومترات', 'Kilometers') });
    var l = h('input', { class: 'mx-in', type: 'number', placeholder: T('لترات', 'Liters') });
    var pr = h('input', { class: 'mx-in', type: 'number', placeholder: T('سعر اللتر', 'Price per liter') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      if (!km.value || !l.value) { out.textContent = ''; return; }
      var r = U.fuel(km.value, l.value, pr.value);
      out.textContent = T('الاستهلاك: ', 'Consumption: ') + r.per100 + T(' لتر/١٠٠كم', ' L/100km') + (pr.value ? T(' · التكلفة: ', ' · Cost: ') + r.cost + T(' · للكم: ', ' · per km: ') + r.perKm : '');
    }
    [km, l, pr].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة البنزين ⛽', 'Fuel calculator ⛽'), h('div', { class: 'mx-col' }, km, l, pr, out));
  }

  /* ---------- percentage ---------- */
  U.pct = {
    of: function (p, v) { return +((+p || 0) * (+v || 0) / 100).toFixed(4); },
    what: function (part, whole) { return whole ? +((+part) / (+whole) * 100).toFixed(2) : null; },
    change: function (from, to) { return from ? +(((+to) - (+from)) / (+from) * 100).toFixed(2) : null; }
  };
  function pctUi() {
    var a = h('input', { class: 'mx-in', type: 'number', placeholder: '٪' });
    var b = h('input', { class: 'mx-in', type: 'number', placeholder: T('من', 'of') });
    var c = h('input', { class: 'mx-in', type: 'number', placeholder: T('الجزء', 'part') });
    var d = h('input', { class: 'mx-in', type: 'number', placeholder: T('الكل', 'whole') });
    var e = h('input', { class: 'mx-in', type: 'number', placeholder: T('من قيمة', 'from') });
    var f = h('input', { class: 'mx-in', type: 'number', placeholder: T('إلى قيمة', 'to') });
    var o1 = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var o2 = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    var o3 = h('div', { class: 'mx-lbl', style: 'text-align:center' });
    function go() {
      o1.textContent = a.value && b.value ? a.value + '% ' + T('من', 'of') + ' ' + b.value + ' = ' + U.pct.of(a.value, b.value) : '';
      o2.textContent = c.value && d.value ? c.value + ' ' + T('هي', 'is') + ' ' + U.pct.what(c.value, d.value) + '% ' + T('من', 'of') + ' ' + d.value : '';
      o3.textContent = e.value && f.value ? T('التغير: ', 'Change: ') + U.pct.change(e.value, f.value) + '%' : '';
    }
    [a, b, c, d, e, f].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة النسب ％', 'Percentage calculator ％'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, a, b), o1,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, c, d), o2,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, e, f), o3));
  }
  MX.addTool({ id: 'pct', group: 'tools', icon: '％', ar: 'حاسبة النسب المئوية', en: 'Percentage calculator', run: pctUi });
  MX.feature('pct', 'بيحسب النسب المئوية بثلاث طرق: نسبة من رقم ونسبة جزء من كل ونسبة التغير', 'Three-way percentage calculator: percent of, part of whole, percent change');

  /* ---------- reading time ---------- */
  U.readTime = function (text, wpm) {
    var words = (String(text).trim().match(/\S+/g) || []).length;
    var mins = words / (wpm || 200);
    return { words: words, mins: mins < 1 ? Math.ceil(mins * 60) + 's' : Math.ceil(mins) + 'm', raw: mins };
  };
  function readUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '6', style: 'width:100%', placeholder: T('الصق النص…', 'Paste the text…') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    ta.addEventListener('input', function () {
      var r = U.readTime(ta.value);
      out.textContent = r.words ? r.words + ' ' + T('كلمة · وقت القراءة ≈ ', 'words · read time ≈ ') + r.mins.replace('s', T(' ثانية', 's')).replace('m', T(' دقيقة', ' min')) : '';
    });
    MX.modal(T('وقت القراءة 📖', 'Reading time 📖'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بيقدر وقت قراءة أي نص (٢٠٠ كلمة في الدقيقة)', 'Estimates reading time for any text (200 wpm)')),
      ta, out));
  }

  /* ---------- daily quote ---------- */
  var QUOTES = [
    ['من جد وجد ومن زرع حصد', 'Who strives shall find, who sows shall reap'],
    ['العلم نور والجهل ظلام', 'Knowledge is light, ignorance is darkness'],
    ['الصبر مفتاح الفرج', 'Patience is the key to relief'],
    ['خير الكلام ما قل ودل', 'The best speech is brief and meaningful'],
    ['الوقت كالسيف إن لم تقطعه قطعك', 'Time is a sword: cut it or it cuts you'],
    ['الصديق وقت الضيق', 'A friend in need is a friend indeed'],
    ['العصفور في اليد خير من عشرة على الشجرة', 'A bird in hand is worth ten on the tree'],
    ['الجار قبل الدار', 'Choose the neighbor before the house'],
    ['درهم وقاية خير من قنطار علاج', 'An ounce of prevention beats a pound of cure'],
    ['الطيور على أشكالها تقع', 'Birds of a feather flock together'],
    ['إذا كان الكلام من فضة فالسكوت من ذهب', 'If speech is silver, silence is gold'],
    ['القناعة كنز لا يفنى', 'Contentment is an endless treasure']
  ];
  U.quote = function (dayIndex) {
    var d = dayIndex != null ? dayIndex : Math.floor(Date.now() / 86400000);
    return QUOTES[d % QUOTES.length];
  };
  function quoteUi() {
    var q = U.quote();
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:19px;padding:12px;background:#222;border-radius:10px' }, '“' + q[0] + '”');
    MX.modal(T('حكمة اليوم 🌅', 'Quote of the day 🌅'), h('div', { class: 'mx-col' },
      out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var r = QUOTES[Math.floor(Math.random() * QUOTES.length)];
          out.textContent = '“' + r[0] + '”';
        } }, T('واحدة تانية 🎲', 'Another 🎲')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent.replace(/[“”]/g, '')); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('ابعتها', 'Send it')))));
  }
  MX.addTool({ id: 'zakatc', group: 'tools', icon: '🕌', ar: 'حاسبة الزكاة', en: 'Zakat calculator', run: zakatUi });
MX.feature('zakatc', 'بيحسب زكاة المال ٢.٥٪ بعد جمع الأصول وخصم الديون', 'Calculates 2.5% zakat on assets after deducting debts');
  MX.addTool({ id: 'fuelc', group: 'tools', icon: '⛽', ar: 'حاسبة استهلاك البنزين', en: 'Fuel consumption calculator', run: fuelUi });
MX.feature('fuelc', 'بيحسب استهلاك عربيتك للبنزين وتكلفة الكيلومتر', 'Calculates your car fuel consumption and cost per kilometer');
});/* BMI, ideal weight, water intake, pace calculator, sleep calculator */
window.__mx && window.__mx.module('health', function (MX) {
  var h = MX.h, T = MX.T;
  var U = MX.health = {};

  /* ---------- BMI ---------- */
  U.bmi = function (kg, cm) {
    kg = +kg || 0; cm = +cm || 0;
    if (!kg || !cm) return null;
    var m = cm / 100, v = +(kg / (m * m)).toFixed(1);
    var cat = v < 18.5 ? 0 : v < 25 ? 1 : v < 30 ? 2 : 3;
    return { bmi: v, cat: cat };
  };
  U.bmiLabel = function (cat) {
    return [T('نحافة', 'Underweight'), T('طبيعي ✅', 'Normal ✅'), T('وزن زايد', 'Overweight'), T('سمنة', 'Obese')][cat];
  };
  function bmiUi() {
    var kg = h('input', { class: 'mx-in', type: 'number', placeholder: T('الوزن كجم', 'Weight kg') });
    var cm = h('input', { class: 'mx-in', type: 'number', placeholder: T('الطول سم', 'Height cm') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:19px;min-height:26px' });
    function go() {
      var r = U.bmi(kg.value, cm.value);
      out.textContent = r ? 'BMI = ' + r.bmi + ' · ' + U.bmiLabel(r.cat) : '';
    }
    [kg, cm].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة BMI ⚖️', 'BMI calculator ⚖️'), h('div', { class: 'mx-col' }, kg, cm, out));
  }

  /* ---------- ideal weight ---------- */
  U.idealW = function (cm, male) {
    cm = +cm || 0;
    if (cm < 100) return null;
    var inch = cm / 2.54;
    var base = male === false ? 45.5 : 50;
    return +(base + 2.3 * (inch - 60)).toFixed(1);
  };
  function idealUi() {
    var cm = h('input', { class: 'mx-in', type: 'number', placeholder: T('الطول سم', 'Height cm') });
    var male = h('select', { class: 'mx-in', style: 'width:110px' },
      h('option', { value: 'm' }, T('ولد', 'Male')), h('option', { value: 'f' }, T('بنت', 'Female')));
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      var w = U.idealW(cm.value, male.value === 'm');
      out.textContent = w ? T('الوزن المثالي ≈ ', 'Ideal weight ≈ ') + w + T(' كجم', ' kg') : '';
    }
    cm.addEventListener('input', go); male.addEventListener('change', go);
    MX.modal(T('الوزن المثالي 🎯', 'Ideal weight 🎯'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('معادلة Devine التقريبية', 'The Devine formula estimate')),
      cm, male, out));
  }

  /* ---------- water ---------- */
  U.water = function (kg, activeMin) {
    kg = +kg || 0; activeMin = +activeMin || 0;
    if (!kg) return null;
    var ml = kg * 33 + activeMin * 12;
    return { ml: ml, liters: +(ml / 1000).toFixed(1), cups: Math.round(ml / 250) };
  };
  function waterUi() {
    var kg = h('input', { class: 'mx-in', type: 'number', placeholder: T('الوزن كجم', 'Weight kg') });
    var act = h('input', { class: 'mx-in', type: 'number', placeholder: T('دقائق رياضة يوميا', 'Daily exercise min') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:19px;min-height:26px' });
    function go() {
      var r = U.water(kg.value, act.value);
      out.textContent = r ? '💧 ' + r.liters + T(' لتر يوميا ≈ ', ' L daily ≈ ') + r.cups + T(' كوباية', ' cups') : '';
    }
    [kg, act].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('احتياجك من المية 💧', 'Water intake 💧'), h('div', { class: 'mx-col' }, kg, act, out));
  }

  /* ---------- pace ---------- */
  U.pace = function (km, mins) {
    km = +km || 0; mins = +mins || 0;
    if (!km || !mins) return null;
    var p = mins / km;
    var pm = Math.floor(p), ps = Math.round((p - pm) * 60);
    return { perKm: pm + ':' + (ps < 10 ? '0' : '') + ps, speed: +(km / (mins / 60)).toFixed(1) };
  };
  U.paceTime = function (km, perKmMin) {
    return +(km * perKmMin).toFixed(1);
  };
  function paceUi() {
    var km = h('input', { class: 'mx-in', type: 'number', placeholder: T('مسافة كم', 'Distance km') });
    var mins = h('input', { class: 'mx-in', type: 'number', placeholder: T('الوقت بالدقائق', 'Time in minutes') });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px' });
    function go() {
      var r = U.pace(km.value, mins.value);
      out.textContent = r ? '🏃 ' + r.perKm + T(' دقيقة/كم · سرعتك ', ' min/km · speed ') + r.speed + T(' كم/س', ' km/h') : '';
    }
    [km, mins].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة الجري 🏃', 'Running pace 🏃'), h('div', { class: 'mx-col' }, km, mins, out));
  }

  /* ---------- sleep ---------- */
  U.sleep = function (wakeHour, wakeMin) {
    wakeHour = +wakeHour || 0; wakeMin = +wakeMin || 0;
    var wake = wakeHour * 60 + wakeMin, times = [];
    for (var c = 6; c >= 4; c--) {
      var bed = (wake - c * 90 - 15 + 1440) % 1440;
      var hh = Math.floor(bed / 60), mm = bed % 60;
      times.push((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm);
    }
    return times;
  };
  function sleepUi() {
    var hh = h('input', { class: 'mx-in', type: 'number', value: '7', min: '0', max: '23', style: 'width:70px' });
    var mm = h('input', { class: 'mx-in', type: 'number', value: '0', min: '0', max: '59', style: 'width:70px' });
    var out = h('div', { class: 'mx-col', style: 'gap:4px' });
    function go() {
      out.innerHTML = '';
      U.sleep(hh.value, mm.value).forEach(function (t, i) {
        out.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;background:#222;border-radius:8px;padding:5px' },
          t + '  (' + (6 - i) + T(' دورات نوم', ' sleep cycles') + ')'));
      });
    }
    [hh, mm].forEach(function (i) { i.addEventListener('input', go); });
    MX.modal(T('حاسبة النوم 😴', 'Sleep calculator 😴'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl', style: 'text-align:center' }, T('هتصحى الساعة كام؟ النوم بيتقسم لدورات ٩٠ دقيقة، الصحيان بين دورتين بيخلك أريح', 'When do you wake up? Sleep runs in 90-minute cycles; waking between cycles feels better')),
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, hh, mm), out));
    go();
  }
  MX.addTool({ id: 'sleepcalc', group: 'tools', icon: '😴', ar: 'حاسبة مواعيد النوم', en: 'Sleep cycle calculator', run: sleepUi });
  MX.feature('sleepcalc', 'بيقولك تنام الساعة كام عشان تصحى نشيط حسب دورات النوم', 'Tells you when to sleep to wake up refreshed based on sleep cycles');
  MX.addTool({ id: 'bmic', group: 'tools', icon: '⚖️', ar: 'حاسبة كتلة الجسم BMI', en: 'BMI calculator', run: bmiUi });
MX.feature('bmic', 'بيحسب مؤشر كتلة الجسم ويقولك فئتك', 'Calculates body mass index and tells your category');
  MX.addTool({ id: 'idealwc', group: 'tools', icon: '🎯', ar: 'حاسبة الوزن المثالي', en: 'Ideal weight calculator', run: idealUi });
MX.feature('idealwc', 'بيقدر وزنك المثالي حسب طولك', 'Estimates your ideal weight from your height');
  MX.addTool({ id: 'waterc', group: 'tools', icon: '💧', ar: 'حاسبة شرب المية اليومية', en: 'Daily water calculator', run: waterUi });
MX.feature('waterc', 'بيحسب احتياجك اليومي من المية حسب وزنك ونشاطك', 'Calculates your daily water needs from weight and activity');
  MX.addTool({ id: 'pacec', group: 'tools', icon: '🏃', ar: 'حاسبة سرعة الجري', en: 'Running pace calculator', run: paceUi });
MX.feature('pacec', 'بيحسب سرعتك في الجري بالدقيقة لكل كيلومتر', 'Calculates your running pace per kilometer and speed');
});/* fancy unicode text, kaomoji picker, text repeater, numeral converter, emoji stats */
window.__mx && window.__mx.module('text2', function (MX) {
  var h = MX.h, T = MX.T;
  var U = MX.text2 = {};

  /* ---------- fancy text ---------- */
  function mapRange(lower, upper, targetLower, targetUpper) {
    var m = {};
    for (var c = lower; c <= upper; c++) m[String.fromCharCode(c)] = String.fromCodePoint(targetLower + (c - lower));
    for (c = 65; c <= 90; c++) m[String.fromCharCode(c)] = String.fromCodePoint(targetUpper + (c - 65));
    return m;
  }
  var STYLES = {
    bold: mapRange(97, 122, 0x1D41E, 0x1D41E - 97 + 65),
    italic: mapRange(97, 122, 0x1D452, 0x1D452 - 97 + 65),
    mono: mapRange(97, 122, 0x1D68A, 0x1D68A - 97 + 65),
    double: mapRange(97, 122, 0x1D556, 0x1D556 - 97 + 65),
    script: mapRange(97, 122, 0x1D4EA, 0x1D4EA - 97 + 65)
  };
  U.fancy = function (text, style) {
    var m = STYLES[style];
    if (!m) return null;
    return Array.from(text).map(function (c) { return m[c] || c; }).join('');
  };
  U.fancyStyles = Object.keys(STYLES);
  function fancyUi() {
    var inp = h('input', { class: 'mx-in', placeholder: 'hello world' });
    var out = h('div', { class: 'mx-col', style: 'gap:6px;max-height:34vh;overflow:auto' });
    function go() {
      out.innerHTML = '';
      if (!inp.value.trim()) return;
      U.fancyStyles.forEach(function (s) {
        out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:start', onclick: function () { MX.insert(U.fancy(inp.value, s)); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, U.fancy(inp.value, s)));
      });
    }
    inp.addEventListener('input', go);
    MX.modal(T('زخرفة إنجليزي 🅱', 'Fancy text 🅱'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('للحروف الإنجليزية بس', 'English letters only')),
      inp, out));
  }
  MX.addTool({ id: 'fancy', group: 'fun', icon: '🅱', ar: 'زخرفة النص الإنجليزي', en: 'Fancy unicode text', run: fancyUi });
  MX.feature('fancy', 'بيحول الإنجليزي لأشكال مزخرفة: عريض ومائل ومونو ومزدوج', 'Transforms English text into bold, italic, mono and double-struck styles');

  /* ---------- kaomoji ---------- */
  var KAO = {
    happy: ['(◕‿◕)', '(^_^)', '(≧◡≦)', '(ﾉ◕ヮ◕)ﾉ*:・ﾟ✧', '＼(＾▽＾)／', '(¬‿¬)'],
    sad: ['(T_T)', '(;_;)', '(︶︹︺)', '(╥﹏╥)', '(-_-)', '(._.)'],
    love: ['(♥‿♥)', '(◍•ᴗ•◍)❤', '(っ◕‿◕)っ♡', '(˘︶˘).｡.:*♡'],
    cool: ['(⌐■_■)', '(•_•)>⌐■-■', '(¬‿¬)っ', '(☞ﾟヮﾟ)☞'],
    shrug: ['¯\\_(ツ)_/¯', '┐(´ー`)┌', '╮(︶▽︶)╭'],
    angry: ['(╬◣д◢)', '(ノಠ益益ಠ)ノ彡┻━┻', '(ง\'̀-\'́)ง']
  };
  U.kaomoji = function (cat) { return KAO[cat] || []; };
  U.kaoCats = Object.keys(KAO);
  function kaoUi() {
    var out = h('div', { class: 'mx-col', style: 'gap:6px;max-height:34vh;overflow:auto' });
    var tabs = h('div', { class: 'mx-row', style: 'gap:4px;flex-wrap:wrap;justify-content:center' });
    var names = { happy: ['سعيد 😄', 'Happy 😄'], sad: ['زعل 😢', 'Sad 😢'], love: ['حب ❤', 'Love ❤'], cool: ['كول 😎', 'Cool 😎'], shrug: ['مش عارف 🤷', 'Shrug 🤷'], angry: ['غضبان 😠', 'Angry 😠'] };
    function show(cat) {
      out.innerHTML = '';
      U.kaomoji(cat).forEach(function (k) {
        out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:center;font-size:15px', onclick: function () { MX.insert(k); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, k));
      });
    }
    U.kaoCats.forEach(function (c) {
      tabs.appendChild(h('button', { type: 'button', class: 'mx-b sm', onclick: function () { show(c); } }, T(names[c][0], names[c][1])));
    });
    MX.modal(T('كاوموجي (◕‿◕)', 'Kaomoji (◕‿◕)'), h('div', { class: 'mx-col' }, tabs, out));
    show('happy');
  }
  MX.addTool({ id: 'kaolib', group: 'fun', icon: '(◕‿◕)', ar: 'كاوموجي ياباني للرسائل', en: 'Japanese kaomoji picker', run: kaoUi });
  MX.feature('kaolib', 'مكتبة كاوموجي يابانية مرتبة بالمود للرسائل', 'A mood-sorted Japanese kaomoji library for your messages');

  /* ---------- text repeater ---------- */
  U.repeat = function (text, n, sep) {
    n = Math.max(1, Math.min(50, n | 0 || 1));
    var parts = [];
    for (var i = 0; i < n; i++) parts.push(text);
    var out = parts.join(sep == null ? ' ' : sep);
    return out.length > 5000 ? out.slice(0, 5000) : out;
  };
  function repeatUi() {
    var inp = h('input', { class: 'mx-in', placeholder: T('النص…', 'Text…') });
    var n = h('input', { class: 'mx-in', type: 'number', value: '5', min: '1', max: '50', style: 'width:70px' });
    var out = h('div', { class: 'mx-lbl', style: 'word-break:break-all;max-height:20vh;overflow:auto;text-align:center' });
    MX.modal(T('مكرر النصوص 🔁', 'Text repeater 🔁'), h('div', { class: 'mx-col' },
      inp,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px' }, n,
        h('button', { type: 'button', class: 'mx-b', onclick: function () { out.textContent = U.repeat(inp.value, +n.value, ' '); } }, T('كرر', 'Repeat')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
          var r = U.repeat(inp.value, +n.value, ' ');
          if (r.trim()) { MX.insert(r); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); }
        } }, T('للرسالة', 'To message'))),
      out));
  }

  /* ---------- numeral converter ---------- */
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  U.toArabicDigits = function (s) { return String(s).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }); };
  U.toWesternDigits = function (s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); }); };
  var ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  U.toRoman = function (n) {
    n = n | 0;
    if (n < 1 || n > 3999) return null;
    var out = '';
    ROMAN.forEach(function (r) { while (n >= r[0]) { out += r[1]; n -= r[0]; } });
    return out;
  };
  U.fromRoman = function (s) {
    var vals = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    var n = 0, prev = 0;
    s = String(s).toUpperCase().trim();
    if (!/^[IVXLCDM]+$/.test(s)) return null;
    for (var i = s.length - 1; i >= 0; i--) {
      var v = vals[s[i]];
      if (v < prev) n -= v; else { n += v; prev = v; }
    }
    return n;
  };
  function numUi() {
    var inp = h('input', { class: 'mx-in', placeholder: '123 أو XIV' });
    var out = h('div', { class: 'mx-lbl', style: 'text-align:center;min-height:24px;font-size:18px;user-select:all' });
    MX.modal(T('محول الأرقام ١٢٣', 'Number converter 123'), h('div', { class: 'mx-col' },
      inp, out,
      h('div', { class: 'mx-row', style: 'justify-content:center;gap:6px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = U.toArabicDigits(inp.value); } }, T('لأرقام عربية ١٢٣', 'To Arabic digits ١٢٣')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = U.toWesternDigits(inp.value); } }, T('لأرقام إنجليزية 123', 'To Western digits 123')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var r = U.toRoman(+inp.value); out.textContent = r || T('رقم من ١ لـ ٣٩٩٩', 'Number 1-3999'); } }, T('لروماني IV', 'To Roman IV')),
        h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var r = U.fromRoman(inp.value); out.textContent = r == null ? T('روماني غير صالح', 'Invalid Roman') : String(r); } }, T('من روماني', 'From Roman')))));
  }
  MX.addTool({ id: 'numconv', group: 'tools', icon: '١٢٣', ar: 'محول الأرقام عربي وإنجليزي وروماني', en: 'Arabic/Western/Roman numeral converter', run: numUi });
  MX.feature('numconv', 'بيحول الأرقام بين العربية ١٢٣ والإنجليزية 123 والرومانية IV', 'Converts numbers between Arabic-Indic, Western and Roman numerals');

  /* ---------- emoji stats ---------- */
  U.emojiStats = function (text) {
    var re = /\p{Extended_Pictographic}/gu;
    var found = String(text).match(re) || [];
    var counts = {};
    found.forEach(function (e) { counts[e] = (counts[e] || 0) + 1; });
    var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 5);
    return { total: found.length, unique: Object.keys(counts).length, top: top.map(function (e) { return { e: e, n: counts[e] }; }) };
  };
  function emoUi() {
    var ta = h('textarea', { class: 'mx-in', rows: '4', style: 'width:100%', placeholder: T('الصق رسالة مليانة إيموجي… 😂🔥❤', 'Paste a message full of emoji… 😂🔥❤') });
    var out = h('div', { class: 'mx-col', style: 'gap:4px' });
    ta.addEventListener('input', function () {
      var r = U.emojiStats(ta.value);
      out.innerHTML = '';
      if (!r.total) return;
      out.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center' }, r.total + T(' إيموجي · ', ' emoji · ') + r.unique + T(' مختلف', ' unique')));
      r.top.forEach(function (t) {
        out.appendChild(h('div', { class: 'mx-lbl', style: 'text-align:center;font-size:17px' }, t.e + ' × ' + t.n));
      });
    });
    MX.modal(T('إحصائيات الإيموجي 📊', 'Emoji stats 📊'), h('div', { class: 'mx-col' }, ta, out));
  }
  MX.addTool({ id: 'emojistats', group: 'fun', icon: '📊', ar: 'إحصائيات الإيموجي في النص', en: 'Emoji statistics for text', run: emoUi });
  MX.feature('emojistats', 'بيعد الإيموجي في أي نص ويطلع الأكثر استخداما', 'Counts emoji in any text and ranks the most used');
  MX.addTool({ id: 'repeatx', group: 'fun', icon: '🔁', ar: 'مكرر النصوص', en: 'Text repeater', run: repeatUi });
MX.feature('repeatx', 'بيكرر أي نص لحد ٥٠ مرة بأمان', 'Repeats any text up to 50 times safely');
});/* batch 30: password meter, case converter, url codec, base64, html entities, json formatter, text diff, lorem generator, random picker, stopwatch, countdown, data-unit converter */
window.__mx && window.__mx.module('batch30', function (MX) {
  var h = MX.h, T = MX.T;

  /* ---------- password strength meter ---------- */
  function pwScore(p) {
    var s = 0;
    if (p.length >= 8) s++; if (p.length >= 12) s++; if (p.length >= 16) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    if (/(.)\1{2,}/.test(p)) s--;
    if (/^(password|123456|qwerty)/i.test(p)) s = 0;
    return Math.max(0, Math.min(6, s));
  }
  function pwUi() {
    var inp = h('input', { class: 'mx-in', type: 'text', placeholder: '••••••••', dir: 'ltr' });
    var bar = h('div', { style: 'height:10px;border-radius:6px;background:#444;transition:all .2s;width:0%' });
    var lbl = h('div', { class: 'mx-lbl' }, '—');
    function go() {
      var s = pwScore(inp.value);
      var names = [['ضعيفة جدا', 'Very weak'], ['ضعيفة', 'Weak'], ['ضعيفة', 'Weak'], ['وسط', 'Fair'], ['كويسة', 'Good'], ['قوية', 'Strong'], ['قوية جدا', 'Very strong']];
      var cols = ['#e74c3c', '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#2ecc71', '#27ae60'];
      bar.style.width = (inp.value ? (s + 1) / 7 * 100 : 0) + '%';
      bar.style.background = cols[s];
      lbl.textContent = inp.value ? T(names[s][0], names[s][1]) + ' · ' + inp.value.length : '—';
    }
    inp.addEventListener('input', go);
    MX.modal(T('قوة الباسورد 🔐', 'Password strength 🔐'), h('div', { class: 'mx-col' }, inp, bar, lbl));
  }

  /* ---------- case converter ---------- */
  function caseUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', dir: 'auto' });
    var out = h('div', { class: 'mx-col', style: 'gap:6px' });
    var modes = [
      ['UPPER', function (s) { return s.toUpperCase(); }],
      ['lower', function (s) { return s.toLowerCase(); }],
      ['Title', function (s) { return s.replace(/\w\S*/g, function (w) { return w[0].toUpperCase() + w.slice(1).toLowerCase(); }); }],
      ['camelCase', function (s) { return s.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, function (m, c) { return c.toUpperCase(); }); }],
      ['snake_case', function (s) { return s.trim().toLowerCase().replace(/[^a-zA-Z0-9]+/g, '_'); }],
      ['kebab-case', function (s) { return s.trim().toLowerCase().replace(/[^a-zA-Z0-9]+/g, '-'); }],
      ['aLtErNaTe', function (s) { var r = '', u = false; for (var i = 0; i < s.length; i++) { var c = s[i]; if (/[a-zA-Z]/.test(c)) { r += u ? c.toUpperCase() : c.toLowerCase(); u = !u; } else r += c; } return r; }]
    ];
    function go() {
      out.innerHTML = '';
      var v = inp.value;
      if (!v.trim()) return;
      modes.forEach(function (m) {
        out.appendChild(h('button', { type: 'button', class: 'mx-b sm', style: 'text-align:start;direction:ltr', onclick: function () { MX.insert(m[1](v)); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, m[0] + ': ' + m[1](v)));
      });
    }
    inp.addEventListener('input', go);
    MX.modal(T('تحويل حالة الحروف 🔠', 'Case converter 🔠'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'textcase', group: 'text', icon: '🔠', ar: 'محول حالة الحروف', en: 'Case converter', run: caseUi });
  MX.feature('textcase', 'بيحول النص: كبير وصغير وعنوان وcamelCase وsnake_case', 'Converts text: UPPER, lower, Title, camelCase, snake_case and more');

  /* ---------- url encode/decode ---------- */
  function urlUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', dir: 'ltr', placeholder: 'https://example.com/?q=مرحبا' });
    var out = h('div', { class: 'mx-out', style: 'direction:ltr;word-break:break-all' });
    function mk(label, fn) {
      return h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
        try { out.textContent = fn(inp.value); } catch (e) { out.textContent = T('مش صالح', 'Invalid input'); }
      } }, label);
    }
    var copy = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('نسخ للرسالة 📋', 'Copy to message 📋'));
    MX.modal(T('ترميز الروابط 🔗', 'URL codec 🔗'), h('div', { class: 'mx-col' }, inp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, mk(T('رمّز', 'Encode'), encodeURIComponent), mk(T('فك الترميز', 'Decode'), decodeURIComponent)),
      out, copy));
  }

  /* ---------- base64 ---------- */
  function b64Ui() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', dir: 'ltr' });
    var out = h('div', { class: 'mx-out', style: 'direction:ltr;word-break:break-all' });
    function enc(s) { return btoa(unescape(encodeURIComponent(s))); }
    function dec(s) { return decodeURIComponent(escape(atob(s.trim()))); }
    function mk(label, fn) {
      return h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
        try { out.textContent = fn(inp.value); } catch (e) { out.textContent = T('مش Base64 صالح', 'Not valid Base64'); }
      } }, label);
    }
    var copy = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('نسخ للرسالة 📋', 'Copy to message 📋'));
    MX.modal(T('Base64 🧬', 'Base64 🧬'), h('div', { class: 'mx-col' }, inp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, mk(T('رمّز', 'Encode'), enc), mk(T('فك الترميز', 'Decode'), dec)),
      out, copy));
  }

  /* ---------- html entities ---------- */
  function htmlUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '3', dir: 'ltr' });
    var out = h('div', { class: 'mx-out', style: 'direction:ltr;word-break:break-all' });
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function un(s) { var d = document.createElement('textarea'); d.innerHTML = s; return d.value; }
    function mk(label, fn) {
      return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = fn(inp.value); } }, label);
    }
    var copy = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('نسخ للرسالة 📋', 'Copy to message 📋'));
    MX.modal(T('رموز HTML 🏷', 'HTML entities 🏷'), h('div', { class: 'mx-col' }, inp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, mk(T('هرّب <>', 'Escape <>'), esc), mk(T('ارجاع', 'Unescape'), un)),
      out, copy));
  }

  /* ---------- json formatter ---------- */
  function jsonUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '5', dir: 'ltr', placeholder: '{"a":1}' });
    var out = h('pre', { class: 'mx-out', style: 'direction:ltr;max-height:30vh;overflow:auto' });
    var stat = h('div', { class: 'mx-lbl' }, '—');
    function fmt() {
      try {
        var o = JSON.parse(inp.value);
        out.textContent = JSON.stringify(o, null, 2);
        var k = 0; JSON.stringify(o, function (key, v) { k++; return v; });
        stat.textContent = T('صالح ✅ عناصر: ', 'Valid ✅ keys: ') + k;
      } catch (e) { out.textContent = ''; stat.textContent = T('غلط ❌ ', 'Invalid ❌ ') + e.message.slice(0, 80); }
    }
    var mini = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { try { out.textContent = JSON.stringify(JSON.parse(inp.value)); } catch (e) {} } }, T('اضغطه', 'Minify'));
    inp.addEventListener('input', fmt);
    MX.modal(T('منسق JSON 🧾', 'JSON formatter 🧾'), h('div', { class: 'mx-col' }, inp, stat, out, mini));
  }

  /* ---------- line diff ---------- */
  function diffUi() {
    var a = h('textarea', { class: 'mx-in', rows: '4', dir: 'auto', placeholder: T('النص الأول', 'First text') });
    var b = h('textarea', { class: 'mx-in', rows: '4', dir: 'auto', placeholder: T('النص التاني', 'Second text') });
    var out = h('div', { class: 'mx-col', style: 'gap:2px;max-height:30vh;overflow:auto;direction:ltr' });
    function go() {
      out.innerHTML = '';
      var la = a.value.split('\n'), lb = b.value.split('\n');
      var n = Math.max(la.length, lb.length), same = 0, diffn = 0;
      for (var i = 0; i < n; i++) {
        var x = la[i], y = lb[i];
        if (x === y) { same++; if (x !== undefined && x !== '') out.appendChild(h('div', { style: 'opacity:.6' }, '  ' + x)); }
        else {
          diffn++;
          if (x !== undefined) out.appendChild(h('div', { style: 'background:rgba(231,76,60,.25)' }, '- ' + x));
          if (y !== undefined) out.appendChild(h('div', { style: 'background:rgba(46,204,113,.25)' }, '+ ' + y));
        }
      }
      out.appendChild(h('div', { class: 'mx-lbl' }, T('متطابق: ', 'Same: ') + same + T(' · مختلف: ', ' · changed: ') + diffn));
    }
    var btn = h('button', { type: 'button', class: 'mx-b', onclick: go }, T('قارن 🔍', 'Compare 🔍'));
    MX.modal(T('مقارنة نصين 🔍', 'Compare two texts 🔍'), h('div', { class: 'mx-col' }, a, b, btn, out));
  }

  /* ---------- lorem generator ---------- */
  function loremUi() {
    var AR = 'في عالم التقنية تتسارع الخطى وتحمل كل لحظة جديدا مدهشا يفتح آفاقا لم تكن في الحسبان ويمضي الناس نحو غد أجمل بأدوات أذكى وأحلام أكبر تلامس عنان السماء'.split(' ');
    var EN = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud'.split(' ');
    var n = h('input', { class: 'mx-in', type: 'number', value: '30', min: '5', max: '300', dir: 'ltr' });
    var out = h('div', { class: 'mx-out', style: 'max-height:30vh;overflow:auto' });
    function gen(words) {
      var k = parseInt(n.value, 10) || 30, r = [];
      for (var i = 0; i < k; i++) r.push(words[Math.floor(Math.random() * words.length)]);
      var s = r.join(' ');
      out.textContent = s[0].toUpperCase() + s.slice(1) + '.';
    }
    var b1 = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { gen(AR); } }, T('عربي 🇪🇬', 'Arabic 🇪🇬'));
    var b2 = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { gen(EN); } }, 'English 🇬🇧');
    var copy = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { MX.insert(out.textContent); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } }, T('نسخ للرسالة 📋', 'Copy to message 📋'));
    MX.modal(T('نص عشوائي 📄', 'Lorem generator 📄'), h('div', { class: 'mx-col' }, n,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, b1, b2), out, copy));
  }

  /* ---------- random picker ---------- */
  function pickUi() {
    var inp = h('textarea', { class: 'mx-in', rows: '5', dir: 'auto', placeholder: T('كل اختيار في سطر', 'One choice per line') });
    var out = h('div', { style: 'font-size:22px;text-align:center;padding:8px' }, '🎲');
    function go() {
      var lines = inp.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      if (!lines.length) { out.textContent = T('اكتب اختيارات الأول', 'Add choices first'); return; }
      var i = 0, spins = 14;
      var iv = setInterval(function () {
        out.textContent = lines[Math.floor(Math.random() * lines.length)];
        if (++i >= spins) clearInterval(iv);
      }, 80);
    }
    var btn = h('button', { type: 'button', class: 'mx-b', onclick: go }, T('اختار عشوائي 🎲', 'Pick randomly 🎲'));
    MX.modal(T('الاختيار العشوائي 🎲', 'Random picker 🎲'), h('div', { class: 'mx-col' }, inp, btn, out));
  }
  MX.addTool({ id: 'randpick', group: 'fun', icon: '🎲', ar: 'اختيار عشوائي من قائمة', en: 'Random picker from a list', run: pickUi });
  MX.feature('randpick', 'بيختار عشوائي من قائمة تكتبها، بأنيميشن سريع', 'Picks randomly from your list with a quick spin animation');

  /* ---------- stopwatch ---------- */
  function swUi() {
    var disp = h('div', { style: 'font-size:34px;text-align:center;direction:ltr;font-variant-numeric:tabular-nums' }, '00:00.0');
    var t0 = 0, acc = 0, iv = null;
    function fmt(ms) {
      var m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, d = Math.floor(ms / 100) % 10;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d;
    }
    function tick() { disp.textContent = fmt(acc + (iv ? Date.now() - t0 : 0)); }
    var bStart = h('button', { type: 'button', class: 'mx-b sm', onclick: function () {
      if (iv) { clearInterval(iv); iv = null; acc += Date.now() - t0; bStart.textContent = T('كمل ▶', 'Resume ▶'); }
      else { t0 = Date.now(); iv = setInterval(tick, 100); bStart.textContent = T('وقف ⏸', 'Pause ⏸'); }
    } }, T('ابدأ ▶', 'Start ▶'));
    var bReset = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { clearInterval(iv); iv = null; acc = 0; disp.textContent = '00:00.0'; bStart.textContent = T('ابدأ ▶', 'Start ▶'); } }, T('صفر 🔄', 'Reset 🔄'));
    MX.modal(T('ساعة إيقاف ⏱', 'Stopwatch ⏱'), h('div', { class: 'mx-col' }, disp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, bStart, bReset)));
  }

  /* ---------- countdown ---------- */
  function cdUi() {
    var n = h('input', { class: 'mx-in', type: 'number', value: '5', min: '1', max: '180', dir: 'ltr' });
    var disp = h('div', { style: 'font-size:34px;text-align:center;direction:ltr;font-variant-numeric:tabular-nums' }, '--:--');
    var iv = null, left = 0;
    function fmt(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    var bStart = h('button', { type: 'button', class: 'mx-b', onclick: function () {
      clearInterval(iv);
      left = Math.max(1, parseInt(n.value, 10) || 5) * 60;
      disp.textContent = fmt(left);
      iv = setInterval(function () {
        left--;
        disp.textContent = fmt(Math.max(0, left));
        if (left <= 0) { clearInterval(iv); disp.textContent = '🔔'; MX.toast(T('الوقت خلص! ⏰', 'Time is up! ⏰')); }
      }, 1000);
    } }, T('ابدأ العد ▶', 'Start ▶'));
    var bStop = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { clearInterval(iv); disp.textContent = '--:--'; } }, T('إلغاء ✖', 'Cancel ✖'));
    MX.modal(T('عد تنازلي ⏳', 'Countdown ⏳'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بالدقايق', 'In minutes')), n, disp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' }, bStart, bStop)));
  }

  /* ---------- data unit converter ---------- */
  function dataUi() {
    var UNITS = [['B', 1], ['KB', 1024], ['MB', 1048576], ['GB', 1073741824], ['TB', 1099511627776]];
    var val = h('input', { class: 'mx-in', type: 'number', value: '1', dir: 'ltr' });
    var from = h('select', { class: 'mx-in' }), to = h('select', { class: 'mx-in' });
    UNITS.forEach(function (u, i) {
      from.appendChild(h('option', { value: String(i) }, u[0]));
      to.appendChild(h('option', { value: String(i), selected: i === 2 ? 'selected' : null }, u[0]));
    });
    var out = h('div', { style: 'font-size:22px;text-align:center;direction:ltr' }, '—');
    function go() {
      var v = parseFloat(val.value) || 0;
      var bytes = v * UNITS[+from.value][1];
      var r = bytes / UNITS[+to.value][1];
      out.textContent = v + ' ' + UNITS[+from.value][0] + ' = ' + (Math.round(r * 10000) / 10000) + ' ' + UNITS[+to.value][0];
    }
    [val, from, to].forEach(function (e) { e.addEventListener('input', go); });
    MX.modal(T('تحويل وحدات البيانات 💾', 'Data units 💾'), h('div', { class: 'mx-col' }, val,
      h('div', { class: 'mx-row', style: 'gap:6px' }, from, h('span', null, '→'), to), out));
    go();
  }
  MX.addTool({ id: 'dataconv', group: 'calc', icon: '💾', ar: 'تحويل وحدات البيانات', en: 'Data unit converter', run: dataUi });
  MX.feature('dataconv', 'بيحول بين بايت وكيلو وميجا وجيجا وتيرا', 'Converts between B, KB, MB, GB and TB');
});
/* batch 31: slugify, number bases, color converter, epoch converter, aspect ratio, loan calc, gcd/lcm, prime checker, roman numerals, letter frequency, reverse text, palindrome, vowel counter, list shuffle, list sort */
window.__mx && window.__mx.module('batch31', function (MX) {
  var h = MX.h, T = MX.T;
  function field(ph, rows) { return h('textarea', { class: 'mx-in', rows: String(rows || 3), dir: 'auto', placeholder: ph || '' }); }
  function outDiv() { return h('div', { class: 'mx-out', style: 'direction:ltr;word-break:break-all;white-space:pre-wrap' }); }
  function copyBtn(get) { return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var v = get(); if (v) { MX.insert(v); MX.toast(T('اتنسخ للرسالة', 'Copied to message')); } } }, T('نسخ للرسالة 📋', 'Copy to message 📋')); }

  /* ---------- slugify ---------- */
  function slugUi() {
    var inp = field('Hello World! 2026');
    var out = outDiv();
    function go() {
      out.textContent = inp.value.toLowerCase().trim()
        .replace(/[\u064B-\u0652]/g, '')
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }
    inp.addEventListener('input', go);
    MX.modal(T('تحويل لـ slug 🔗', 'Slugify 🔗'), h('div', { class: 'mx-col' }, inp, out, copyBtn(function () { return out.textContent; })));
  }

  /* ---------- number bases ---------- */
  function baseUi() {
    var inp = h('input', { class: 'mx-in', dir: 'ltr', placeholder: '255' });
    var from = h('select', { class: 'mx-in' },
      h('option', { value: '10' }, T('عشري', 'Decimal')),
      h('option', { value: '2' }, T('ثنائي', 'Binary')),
      h('option', { value: '16' }, T('هكس', 'Hex')),
      h('option', { value: '8' }, T('ثماني', 'Octal')));
    var out = outDiv();
    function go() {
      var n = parseInt(inp.value.trim(), +from.value);
      if (isNaN(n) || n < 0) { out.textContent = T('رقم مش صالح', 'Invalid number'); return; }
      out.textContent = T('عشري: ', 'DEC: ') + n.toString(10) + '\n' +
        T('ثنائي: ', 'BIN: ') + n.toString(2) + '\n' +
        T('هكس: ', 'HEX: ') + n.toString(16).toUpperCase() + '\n' +
        T('ثماني: ', 'OCT: ') + n.toString(8);
    }
    inp.addEventListener('input', go); from.addEventListener('input', go);
    MX.modal(T('تحويل أنظمة الأرقام 🔢', 'Number bases 🔢'), h('div', { class: 'mx-col' }, inp, from, out, copyBtn(function () { return out.textContent; })));
  }
  MX.addTool({ id: 'numbase', group: 'calc', icon: '🔢', ar: 'تحويل عشري وثنائي وهكس', en: 'Decimal / binary / hex converter', run: baseUi });
  MX.feature('numbase', 'بيحول الأرقام بين العشري والثنائي والهكس والثماني', 'Converts numbers between decimal, binary, hex and octal');

  /* ---------- color converter ---------- */
  function colUi() {
    var inp = h('input', { class: 'mx-in', dir: 'ltr', placeholder: '#7C4DFF أو 124,77,255' });
    var sw = h('div', { style: 'height:44px;border-radius:10px;background:#000' });
    var out = outDiv();
    function go() {
      var v = inp.value.trim(), r, g, b;
      var m = v.match(/^#?([0-9a-f]{6})$/i);
      if (m) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); }
      else {
        var p = v.split(/[,\s]+/).map(Number);
        if (p.length === 3 && p.every(function (x) { return x >= 0 && x <= 255; })) { r = p[0]; g = p[1]; b = p[2]; }
        else { out.textContent = T('صيغة مش مفهومة', 'Unrecognized format'); return; }
      }
      var hx = '#' + [r, g, b].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('').toUpperCase();
      sw.style.background = hx;
      out.textContent = hx + '\nrgb(' + r + ', ' + g + ', ' + b + ')';
    }
    inp.addEventListener('input', go);
    MX.modal(T('محول الألوان 🎨', 'Color converter 🎨'), h('div', { class: 'mx-col' }, inp, sw, out, copyBtn(function () { return out.textContent; })));
  }

  /* ---------- epoch converter ---------- */
  function epochUi() {
    var inp = h('input', { class: 'mx-in', dir: 'ltr', placeholder: '1733300000 أو 2026-12-03 18:00' });
    var out = outDiv();
    function go() {
      var v = inp.value.trim();
      if (!v) { out.textContent = ''; return; }
      var d;
      if (/^\d{9,13}$/.test(v)) { var n = +v; d = new Date(v.length === 10 ? n * 1000 : n); }
      else { d = new Date(v.replace(' ', 'T')); }
      if (isNaN(d.getTime())) { out.textContent = T('تاريخ مش مفهوم', 'Unrecognized date'); return; }
      out.textContent = T('تايم ستامب: ', 'Epoch: ') + Math.floor(d.getTime() / 1000) + '\n' +
        T('التاريخ: ', 'Date: ') + d.toLocaleString(T('ar-EG', 'en-GB')) + '\n' +
        T('UTC: ', 'UTC: ') + d.toUTCString();
    }
    inp.addEventListener('input', go);
    var now = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { inp.value = String(Math.floor(Date.now() / 1000)); go(); } }, T('دلوقتي ⏰', 'Now ⏰'));
    MX.modal(T('محول التايم ستامب ⏱', 'Epoch converter ⏱'), h('div', { class: 'mx-col' }, inp, now, out, copyBtn(function () { return out.textContent; })));
  }

  /* ---------- aspect ratio ---------- */
  function aspectUi() {
    var w = h('input', { class: 'mx-in', type: 'number', placeholder: '1920', dir: 'ltr' });
    var hgt = h('input', { class: 'mx-in', type: 'number', placeholder: '1080', dir: 'ltr' });
    var out = outDiv();
    function go() {
      var a = +w.value, b = +hgt.value;
      if (!a || !b) { out.textContent = ''; return; }
      var g = (function gcd(x, y) { return y ? gcd(y, x % y) : x; })(a, b);
      var rw = a / g, rh = b / g;
      out.textContent = rw + ':' + rh + (rw / rh === 16 / 9 ? '' : '') + '\n' + T('النسبة: ', 'Ratio: ') + (a / b).toFixed(3) +
        (Math.abs(a / b - 16 / 9) < 0.01 ? '\n16:9 ✅' : Math.abs(a / b - 4 / 3) < 0.01 ? '\n4:3 ✅' : Math.abs(a / b - 1) < 0.01 ? '\n1:1 ✅' : '');
    }
    w.addEventListener('input', go); hgt.addEventListener('input', go);
    MX.modal(T('حاسبة أبعاد الصورة 📐', 'Aspect ratio 📐'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row', style: 'gap:6px' }, w, h('span', null, '×'), hgt), out));
  }
  MX.addTool({ id: 'aspectcalc', group: 'calc', icon: '📐', ar: 'حاسبة نسبة أبعاد الصورة', en: 'Aspect ratio calculator', run: aspectUi });
  MX.feature('aspectcalc', 'بيحسب أبسط نسبة أبعاد لأي مقاس صورة أو شاشة', 'Reduces any image or screen size to its simplest aspect ratio');

  /* ---------- loan calculator ---------- */
  function loanUi() {
    var amt = h('input', { class: 'mx-in', type: 'number', placeholder: T('المبلغ', 'Amount'), dir: 'ltr' });
    var rate = h('input', { class: 'mx-in', type: 'number', placeholder: T('الفايدة % سنويا', 'Interest % / year'), dir: 'ltr' });
    var yrs = h('input', { class: 'mx-in', type: 'number', placeholder: T('السنين', 'Years'), dir: 'ltr' });
    var out = outDiv();
    function go() {
      var P = +amt.value, r = (+rate.value) / 1200, n = (+yrs.value) * 12;
      if (!P || !n) { out.textContent = ''; return; }
      var m = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
      out.textContent = T('القسط الشهري: ', 'Monthly: ') + m.toFixed(2) + '\n' +
        T('إجمالي السداد: ', 'Total paid: ') + (m * n).toFixed(2) + '\n' +
        T('إجمالي الفوايد: ', 'Total interest: ') + (m * n - P).toFixed(2);
    }
    [amt, rate, yrs].forEach(function (e) { e.addEventListener('input', go); });
    MX.modal(T('حاسبة القروض 💰', 'Loan calculator 💰'), h('div', { class: 'mx-col' }, amt, rate, yrs, out));
  }
  MX.addTool({ id: 'loansim', group: 'calc', icon: '💰', ar: 'حاسبة القسط الشهري', en: 'Loan payment calculator', run: loanUi });
  MX.feature('loansim', 'بيحسب القسط الشهري وإجمالي الفوايد لأي قرض', 'Computes monthly payment and total interest for any loan');

  /* ---------- gcd / lcm ---------- */
  function gcdUi() {
    var inp = h('input', { class: 'mx-in', dir: 'ltr', placeholder: '12, 18, 24' });
    var out = outDiv();
    function go() {
      var ns = inp.value.split(/[,\s]+/).map(Number).filter(function (x) { return x > 0 && Number.isInteger(x); });
      if (ns.length < 2) { out.textContent = ''; return; }
      var g = function (a, b) { return b ? g(b, a % b) : a; };
      var G = ns.reduce(g), L = ns.reduce(function (a, b) { return a * b / g(a, b); });
      out.textContent = T('القاسم المشترك: ', 'GCD: ') + G + '\n' + T('المضاعف المشترك: ', 'LCM: ') + L;
    }
    inp.addEventListener('input', go);
    MX.modal(T('قاسم ومضاعف مشترك ➗', 'GCD & LCM ➗'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'gcdlcm', group: 'calc', icon: '➗', ar: 'القاسم والمضاعف المشترك', en: 'GCD and LCM', run: gcdUi });
  MX.feature('gcdlcm', 'بيحسب القاسم المشترك الأكبر والمضاعف المشترك الأصغر لمجموعة أرقام', 'Finds the GCD and LCM of a set of numbers');

  /* ---------- prime checker ---------- */
  function primeUi() {
    var inp = h('input', { class: 'mx-in', type: 'number', placeholder: '97', dir: 'ltr' });
    var out = outDiv();
    function go() {
      var n = +inp.value;
      if (!Number.isInteger(n) || n < 1) { out.textContent = ''; return; }
      if (n === 1) { out.textContent = T('١ مش أولي ولا مركب', '1 is neither prime nor composite'); return; }
      var f = [];
      for (var i = 2; i * i <= n && f.length < 200; i++) { while (n % i === 0) { f.push(i); n /= i; } }
      var orig = +inp.value;
      if (n > 1) f.push(n);
      out.textContent = f.length === 1 ? T('أولي ✅', 'Prime ✅') : T('مركب: ', 'Composite: ') + orig + ' = ' + f.join(' × ');
    }
    inp.addEventListener('input', go);
    MX.modal(T('فاحص الأرقام الأولية 🔍', 'Prime checker 🔍'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'primechk', group: 'calc', icon: '🔍', ar: 'فاحص الأرقام الأولية', en: 'Prime checker & factors', run: primeUi });
  MX.feature('primechk', 'بيقولك الرقم أولي ولا لأ، ولو مركب بيطلع عوامله', 'Tells if a number is prime, or shows its factors');

  /* ---------- roman numerals ---------- */
  function romanUi() {
    var inp = h('input', { class: 'mx-in', dir: 'ltr', placeholder: '2026 أو MMXXVI' });
    var out = outDiv();
    function toR(n) {
      var T2 = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      var r = '';
      T2.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } });
      return r;
    }
    function fromR(s) {
      var V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      var n = 0;
      for (var i = 0; i < s.length; i++) { var c = V[s[i]]; if (!c) return null; n += (c < (V[s[i + 1]] || 0)) ? -c : c; }
      return n;
    }
    function go() {
      var v = inp.value.trim();
      if (!v) { out.textContent = ''; return; }
      if (/^\d+$/.test(v)) {
        var n = +v;
        out.textContent = (n < 1 || n > 3999) ? T('من ١ لـ ٣٩٩٩ بس', 'Only 1 to 3999') : toR(n);
      } else {
        var r = fromR(v.toUpperCase());
        out.textContent = r === null ? T('روماني مش صالح', 'Invalid roman numeral') : String(r);
      }
    }
    inp.addEventListener('input', go);
    MX.modal(T('الأرقام الرومانية 🏛', 'Roman numerals 🏛'), h('div', { class: 'mx-col' }, inp, out, copyBtn(function () { return out.textContent; })));
  }
  MX.addTool({ id: 'romannum', group: 'calc', icon: '🏛', ar: 'محول الأرقام الرومانية', en: 'Roman numeral converter', run: romanUi });
  MX.feature('romannum', 'بيحول بين الأرقام العادية والرومانية في الاتجاهين', 'Converts between ordinary and roman numerals both ways');

  /* ---------- letter frequency ---------- */
  function freqUi() {
    var inp = field(T('اكتب نص هنا', 'Type text here'), 4);
    var out = outDiv();
    function go() {
      var s = inp.value;
      if (!s.trim()) { out.textContent = ''; return; }
      var m = {};
      Array.from(s.toLowerCase()).forEach(function (c) { if (/\S/.test(c)) m[c] = (m[c] || 0) + 1; });
      var arr = Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 12);
      var max = arr.length ? arr[0][1] : 1;
      out.textContent = arr.map(function (p) { return p[0] + '  ' + '█'.repeat(Math.ceil(p[1] / max * 12)) + ' ' + p[1]; }).join('\n');
    }
    inp.addEventListener('input', go);
    MX.modal(T('تكرار الحروف 📊', 'Letter frequency 📊'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'lettercount', group: 'text', icon: '📊', ar: 'إحصائيات تكرار الحروف', en: 'Letter frequency stats', run: freqUi });
  MX.feature('lettercount', 'بيرسم أكتر الحروف تكرارا في أي نص برسم بياني', 'Charts the most frequent letters of any text');

  /* ---------- reverse text ---------- */
  function revUi() {
    var inp = field(T('اكتب نص', 'Type text'), 3);
    var out = outDiv();
    function mk(label, fn) { return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { out.textContent = fn(inp.value); } }, label); }
    MX.modal(T('عكس النص 🔄', 'Reverse text 🔄'), h('div', { class: 'mx-col' }, inp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center' },
        mk(T('عكس حروف', 'Reverse letters'), function (s) { return Array.from(s).reverse().join(''); }),
        mk(T('عكس كلمات', 'Reverse words'), function (s) { return s.split(/\s+/).reverse().join(' '); }),
        mk(T('عكس سطور', 'Reverse lines'), function (s) { return s.split('\n').reverse().join('\n'); })),
      out, copyBtn(function () { return out.textContent; })));
  }
  MX.addTool({ id: 'textrev', group: 'text', icon: '🔄', ar: 'عكس النص', en: 'Reverse text', run: revUi });
  MX.feature('textrev', 'بيعكس النص حروف أو كلمات أو سطور', 'Reverses text by letters, words or lines');

  /* ---------- palindrome ---------- */
  function palUi() {
    var inp = field(T('اكتب كلمة أو جملة', 'Type a word or sentence'), 2);
    var out = outDiv();
    function go() {
      var s = Array.from(inp.value.toLowerCase()).filter(function (c) { return /[\p{L}\p{N}]/u.test(c); });
      if (!s.length) { out.textContent = ''; return; }
      var ok = s.join('') === s.slice().reverse().join('');
      out.textContent = ok ? T('باليندروم ✅ بيتقال من الاتجاهين!', 'Palindrome ✅ reads the same both ways!') : T('مش باليندروم ❌', 'Not a palindrome ❌');
    }
    inp.addEventListener('input', go);
    MX.modal(T('فاحص الباليندروم 🔁', 'Palindrome check 🔁'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'palinchk', group: 'text', icon: '🔁', ar: 'فاحص الباليندروم', en: 'Palindrome checker', run: palUi });
  MX.feature('palinchk', 'بيقولك لو الكلمة أو الجملة بتتقرا من الاتجاهين', 'Checks if a word or sentence reads the same backwards');

  /* ---------- vowel counter ---------- */
  function vowelUi() {
    var inp = field(T('اكتب نص', 'Type text'), 3);
    var out = outDiv();
    function go() {
      var s = inp.value;
      if (!s.trim()) { out.textContent = ''; return; }
      var v = (s.match(/[aeiouAEIOU]/g) || []).length;
      var ar = (s.match(/[اأإآوىي]/g) || []).length;
      var letters = (s.match(/[\p{L}]/gu) || []).length;
      var words = s.trim().split(/\s+/).length;
      out.textContent = T('كلمات: ', 'Words: ') + words + '\n' +
        T('حروف: ', 'Letters: ') + letters + '\n' +
        T('حروف علة إنجليزية: ', 'English vowels: ') + v + '\n' +
        T('حروف مد عربية: ', 'Arabic long vowels: ') + ar;
    }
    inp.addEventListener('input', go);
    MX.modal(T('عداد الحروف والكلمات 🧮', 'Letter & vowel counter 🧮'), h('div', { class: 'mx-col' }, inp, out));
  }
  MX.addTool({ id: 'vowelcnt', group: 'text', icon: '🧮', ar: 'عداد حروف العلة والكلمات', en: 'Vowel & word counter', run: vowelUi });
  MX.feature('vowelcnt', 'بيعد الكلمات والحروف وحروف العلة عربي وإنجليزي', 'Counts words, letters and vowels in Arabic and English');

  /* ---------- list shuffle ---------- */
  function shuffleUi() {
    var inp = field(T('كل عنصر في سطر', 'One item per line'), 5);
    var out = outDiv();
    var btn = h('button', { type: 'button', class: 'mx-b', onclick: function () {
      var lines = inp.value.split('\n').filter(function (s) { return s.trim(); });
      for (var i = lines.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = lines[i]; lines[i] = lines[j]; lines[j] = t; }
      out.textContent = lines.join('\n');
    } }, T('خلط 🎲', 'Shuffle 🎲'));
    MX.modal(T('خلط قائمة 🎲', 'Shuffle a list 🎲'), h('div', { class: 'mx-col' }, inp, btn, out, copyBtn(function () { return out.textContent; })));
  }
  MX.addTool({ id: 'listshuffle', group: 'text', icon: '🎲', ar: 'خلط عناصر قائمة', en: 'Shuffle list items', run: shuffleUi });
  MX.feature('listshuffle', 'بيخلط سطور أي قائمة عشوائيا', 'Shuffles the lines of any list randomly');

  /* ---------- list sort ---------- */
  function sortUi() {
    var inp = field(T('كل عنصر في سطر', 'One item per line'), 5);
    var out = outDiv();
    function mk(label, fn) { return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { var lines = inp.value.split('\n').filter(function (s) { return s.trim(); }); out.textContent = fn(lines).join('\n'); } }, label); }
    MX.modal(T('ترتيب قائمة 🔃', 'Sort a list 🔃'), h('div', { class: 'mx-col' }, inp,
      h('div', { class: 'mx-row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
        mk(T('أ-ي', 'A-Z'), function (l) { return l.sort(function (a, b) { return a.localeCompare(b, T('ar', 'en')); }); }),
        mk(T('ي-أ', 'Z-A'), function (l) { return l.sort(function (a, b) { return b.localeCompare(a, T('ar', 'en')); }); }),
        mk(T('الأقصر', 'Shortest'), function (l) { return l.sort(function (a, b) { return a.length - b.length; }); }),
        mk(T('الأطول', 'Longest'), function (l) { return l.sort(function (a, b) { return b.length - a.length; }); }),
        mk(T('شيل المكرر', 'Dedupe'), function (l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); })),
      out, copyBtn(function () { return out.textContent; })));
  }
  MX.addTool({ id: 'listsort', group: 'text', icon: '🔃', ar: 'ترتيب وتنضيف القوائم', en: 'Sort & dedupe lists', run: sortUi });
  MX.feature('listsort', 'بيرتب القوائم أبجدي أو بالطول وبيشيل المكرر', 'Sorts lists alphabetically or by length and removes duplicates');
});
