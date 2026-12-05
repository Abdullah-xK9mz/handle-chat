/* Message tools engine, part 1 of 3: platform (storage, dialogs, toasts) and the tool registry.
   Loaded by app/layout.tsx in order 1 -> 2 -> 3, before the app hydrates.
   Config comes from window.__mxConfig set in layout.tsx. No backend calls in any part. */
/* Message extras engine (tools only, no launcher UI).
   Loaded by app/layout.tsx. Configure with window.__mxConfig before this file:
     dock:false          -> no floating edge button (handle-chat uses the composer pin + /tools)
     palette:false       -> no Ctrl+K command palette
     composerButtons:false -> no buttons injected into the composer (React would wipe them)
     msgToolbar:false    -> no hover toolbar on messages (handle-chat has its own message menu)
   All tool data is local (localStorage key mx.v1). No Supabase calls in this file. */
(function () {
  if (window.__mx) return;
  var MX = (window.__mx = { v: '1.1', mods: [], feats: [] });
  var CFG = (window.__mxConfig = window.__mxConfig || {});
  var LS = 'mx.v1';
  var AR = function () { var l = ''; try { l = localStorage.getItem('handle-locale') || ''; } catch (e) {} l = l || document.documentElement.lang || 'ar'; return l.slice(0, 2) !== 'en'; };
  var T = (MX.T = function (a, e) { return AR() ? a : e; });
  var st = {};
  try { st = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { st = {}; }
  MX.get = function (k, d) { return st[k] === undefined ? d : st[k]; };
  MX.set = function (k, v) {
    st[k] = v;
    try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { MX.toast(T('المساحة ممتلئة', 'Storage full')); }
  };
  MX.all = function () { return st; };
  MX.reset = function () { st = {}; localStorage.removeItem(LS); };
  MX.$ = function (s, r) { return (r || document).querySelector(s); };
  MX.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  MX.h = function (tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) el.append(x.nodeType ? x : document.createTextNode(x)); });
      else el.append(c.nodeType ? c : document.createTextNode(c));
    }
    return el;
  };
  var h = MX.h;
  MX.css = function (txt) { var s = h('style', { 'data-mx': '1' }); s.textContent = txt; document.head.appendChild(s); return s; };
  MX.feature = function (id, ar, en) { MX.feats.push({ id: id, ar: ar, en: en }); };
  MX.module = function (name, fn) {
    MX.mods.push(name);
    var run = function () { try { fn(MX); } catch (e) { console.warn('[mx] module ' + name + ' failed', e); } };
    if (document.body) run(); else document.addEventListener('DOMContentLoaded', run);
  };
  MX.toast = function (msg, ms) {
    var t = h('div', { class: 'mx-toast', role: 'status' }, msg);
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 300); }, ms || 2200);
  };
  /* write text into the React-controlled composer */
  MX.composer = function () { return MX.$('.chat-composer textarea'); };
  MX.setText = function (val, caret) {
    var ta = MX.composer(); if (!ta) { MX.toast(T('افتح محادثة الأول', 'Open a chat first')); return false; }
    var setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, val);
    if (caret != null) { try { ta.setSelectionRange(caret, caret); } catch (e) {} }
    MX._guard = true; ta.dispatchEvent(new Event('input', { bubbles: true })); MX._guard = false;
    return true;
  };
  MX.insert = function (txt) {
    var ta = MX.composer(); if (!ta) { MX.toast(T('افتح محادثة الأول', 'Open a chat first')); return false; }
    var s = ta.selectionStart == null ? ta.value.length : ta.selectionStart, e = ta.selectionEnd == null ? s : ta.selectionEnd;
    var v = ta.value.slice(0, s) + txt + ta.value.slice(e);
    MX.setText(v, s + txt.length); ta.focus(); return true;
  };
  /* hand a generated file to one of the app's own file inputs (its own upload code does the rest) */
  MX.sendFile = function (file, kind) {
    /* handle-chat has two composer inputs: images/videos and documents. Stickers go out as images. */
    var inputs = MX.$$('.chat-composer input[type=file]');
    var want = kind === 'doc' ? /pdf|word|sheet|presentation|text/ : /image\//;
    var inp = inputs.filter(function (i) { return want.test(i.getAttribute('accept') || ''); })[0] || inputs[0];
    if (!inp) { MX.toast(T('افتح محادثة الأول', 'Open a chat first')); return false; }
    var dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true })); return true;
  };
  MX.download = function (blobOrUrl, name) {
    var url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    var a = h('a', { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove();
    if (typeof blobOrUrl !== 'string') setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };
  MX.canvasBlob = function (cv, type, q) { return new Promise(function (r) { cv.toBlob(r, type || 'image/png', q); }); };
  MX.modal = function (title, body, opts) {
    opts = opts || {};
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc, true); if (opts.onclose) opts.onclose(); };
    var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    var card = h('div', { class: 'mx-card', role: 'dialog', 'aria-label': title, style: opts.wide ? 'max-width:720px' : '' },
      h('div', { class: 'mx-card-h' }, h('b', null, title), h('button', { class: 'mx-x', 'aria-label': T('إغلاق', 'Close'), onclick: close }, '✕')),
      h('div', { class: 'mx-card-b' }, body));
    var ov = h('div', { class: 'mx-ov', onmousedown: function (e) { if (e.target === ov) close(); } }, card);
    document.body.appendChild(ov); document.addEventListener('keydown', esc, true);
    return { close: close, card: card, ov: ov };
  };
  MX.btn = function (label, fn, cls) { return h('button', { type: 'button', class: 'mx-b ' + (cls || ''), onclick: fn }, label); };
  MX.vars = function (t) {
    var d = new Date(), L = AR() ? 'ar-EG' : 'en-GB';
    return String(t).replace(/\{(date|time|day|chat|hijri)\}/g, function (m, k) {
      try {
        if (k === 'date') return new Intl.DateTimeFormat(L, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
        if (k === 'time') return new Intl.DateTimeFormat(L, { hour: '2-digit', minute: '2-digit' }).format(d);
        if (k === 'day') return new Intl.DateTimeFormat(L, { weekday: 'long' }).format(d);
        if (k === 'hijri') return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
        if (k === 'chat') return MX.chatName();
      } catch (e) {}
      return m;
    });
  };
  MX.chatName = function () {
    var n = MX.$('main header .font-semibold') || MX.$('main header .truncate') || MX.$('.chat-header .font-semibold');
    return n ? n.textContent.trim() : '';
  };

  MX.css([
    ':root{--mx-r:14px}',
    '.mx-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);opacity:0;background:var(--popover,#222);color:var(--popover-foreground,#eee);border:1px solid var(--border,#444);padding:10px 16px;border-radius:999px;font-size:13px;z-index:2147483600;transition:.25s;pointer-events:none;box-shadow:0 6px 24px #0006}',
    '.mx-toast.on{opacity:1;transform:translate(-50%,0)}',
    '.mx-ov{position:fixed;inset:0;background:#000a;z-index:2147483500;display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(3px)}',
    '.mx-card{background:var(--popover,#1c1b19);color:var(--popover-foreground,#eee);border:1px solid var(--border,#444);border-radius:20px;width:100%;max-width:520px;max-height:92dvh;display:flex;flex-direction:column;box-shadow:0 20px 60px #000a;font-family:inherit}',
    '.mx-card-h{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--border,#444);font-size:15px}',
    '.mx-card-b{padding:14px 16px;overflow:auto;display:flex;flex-direction:column;gap:12px;font-size:13px}',
    '.mx-x{background:none;border:0;color:inherit;font-size:16px;cursor:pointer;opacity:.7;padding:4px 8px}',
    '.mx-b{background:var(--secondary,#333);color:var(--secondary-foreground,#eee);border:1px solid var(--border,#444);border-radius:999px;padding:7px 14px;font-size:13px;cursor:pointer;font-family:inherit}',
    '.mx-b:hover{filter:brightness(1.2)}.mx-b.pri{background:var(--primary,#d4a84b);color:var(--primary-foreground,#111);border-color:transparent;font-weight:600}',
    '.mx-b.sm{padding:4px 10px;font-size:12px}.mx-b.on{outline:2px solid var(--primary,#d4a84b)}',
    '.mx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    '.mx-in{background:var(--muted,#2a2926);color:inherit;border:1px solid var(--input,#555);border-radius:12px;padding:8px 12px;font-size:14px;font-family:inherit;outline:none;min-width:0}',
    '.mx-in:focus{border-color:var(--primary,#d4a84b)}',
    '.mx-lbl{font-size:12px;opacity:.7}',
    '.mx-grid{display:grid;gap:6px}',
    '.mx-sec{font-size:12px;opacity:.65;margin-top:6px}',
    '@media (max-width:640px){.mx-ov{align-items:flex-end;padding:0}.mx-card{max-width:none;border-radius:20px 20px 0 0;max-height:88dvh;padding-bottom:env(safe-area-inset-bottom)}.mx-card-b{padding:12px 14px}}',
    '@media (pointer:coarse){.mx-b{min-height:40px}.mx-b.sm{min-height:34px}.mx-x{min-width:40px;min-height:40px}.mx-in{min-height:42px;font-size:16px}}',
    '.mx-card-b>*{flex-shrink:0}',
    '.mx-et{padding:3px;scrollbar-width:none}.mx-et::-webkit-scrollbar{display:none}.mx-et .mx-b{flex:none;white-space:nowrap}',
    '.mx-b{white-space:nowrap}','.mx-card .mx-del{width:28px;height:28px;font-size:13px;display:flex;align-items:center;justify-content:center;padding:0}','@media (pointer:coarse){.mx-card .mx-del{width:34px;height:34px}}','.mx-card input[type=color]{height:34px;min-width:44px}','.mx-et.mx-wrap{flex-wrap:wrap;overflow:visible}'
  ].join('\n'));

  /* ---- feature registry shown in "what's new" ---- */
  MX.feature('core', 'منصة الإضافات: تخزين محلي + نوافذ + إشعارات صغيرة', 'Extras platform: local storage, dialogs, toasts');
})();
window.__mx && window.__mx.module('emoji', function (MX) {
  var h = MX.h, T = MX.T;
  var CATS = [
    ['😀', T('وجوه', 'Faces'), '😀😃😄😁😆😅🤣😂🙂🙃😉😊😇🥰😍🤩😘😗☺️😚😙🥲😋😛😜🤪😝🤑🤗🤭🫢🫣🤫🤔🫡🤐🤨😐😑😶🫥😏😒🙄😬🤥😌😔😪🤤😴😷🤒🤕🤢🤮🤧🥵🥶🥴😵🤯🤠🥳🥸😎🤓🧐😕🫤😟🙁☹️😮😯😲😳🥺🥹😦😧😨😰😥😢😭😱😖😣😞😓😩😫🥱😤😡😠🤬😈👿💀☠️💩🤡👹👺👻👽👾🤖😺😸😹😻😼😽🙀😿😾🙈🙉🙊'],
    ['👋', T('أيادي', 'Hands'), '👋🤚🖐️✋🖖🫱🫲🫳🫴👌🤌🤏✌️🤞🫰🤟🤘🤙👈👉👆🖕👇☝️🫵👍👎✊👊🤛🤜👏🙌🫶👐🤲🤝🙏✍️💅🤳💪🦾🦵🦶👂🦻👃🧠🫀🫁🦷🦴👀👁️👅👄🫦👶🧒👦👧🧑👱👨🧔👩🧓👴👵🙍🙎🙅🙆💁🙋🧏🙇🤦🤷👮🕵️💂🥷👷🫅🤴👸👳👲🧕🤵👰🤰🫃🫄🍼👼🎅🤶🦸🦹🧙🧚🧛🧜🧝🧞🧟💆💇🚶🏃💃🕺👯🧖🧗🤺🏇⛷️🏂🏌️🏄🚣🏊⛹️🏋️🚴🚵🤸🤼🤽🤾🤹🧘🛀🛌'],
    ['❤️', T('قلوب ورموز', 'Hearts'), '❤️🧡💛💚💙💜🖤🤍🤎💔❤️‍🔥❤️‍🩹❣️💕💞💓💗💖💘💝💟☮️✝️☪️🕉️☸️✡️🔯🕎☯️☦️🛐⛎♈♉♊♋♌♍♎♏♐♑♒♓🆔⚛️🉑☢️☣️📴📳🈶🈚🈸🈺🈷️✴️🆚💮🉐㊙️㊗️🈴🈵🈹🈲🅰️🅱️🆎🆑🅾️🆘❌⭕🛑⛔📛🚫💯💢♨️🚷🚯🚳🚱🔞📵🚭❗❕❓❔‼️⁉️🔅🔆〽️⚠️🚸🔱⚜️🔰♻️✅🈯💹❇️✳️❎🌐💠Ⓜ️🌀💤🏧🚾♿🅿️🛗🈳🈂️🛂🛃🛄🛅🚹🚺🚼⚧🚻🚮🎦📶🈁🔣ℹ️🔤🔡🔠🆖🆗🆙🆒🆕🆓0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣8️⃣9️⃣🔟🔢#️⃣*️⃣⏏️▶️⏸️⏯️⏹️⏺️⏭️⏮️⏩⏪⏫⏬◀️🔼🔽➡️⬅️⬆️⬇️↗️↘️↙️↖️↕️↔️↪️↩️⤴️⤵️🔀🔁🔂🔄🔃🎵🎶➕➖➗✖️♾️💲💱™️©️®️〰️➰➿🔚🔙🔛🔝🔜✔️☑️🔘🔴🟠🟡🟢🔵🟣⚫⚪🟤🔺🔻🔸🔹🔶🔷🔳🔲▪️▫️◾◽◼️◻️🟥🟧🟨🟩🟦🟪⬛⬜🟫🔈🔇🔉🔊🔔🔕📣📢💬💭🗯️♠️♣️♥️♦️🃏🎴🀄🕐🕑🕒🕓🕔🕕🕖🕗🕘🕙🕚🕛'],
    ['🐶', T('حيوانات', 'Animals'), '🐶🐱🐭🐹🐰🦊🐻🐼🐻‍❄️🐨🐯🦁🐮🐷🐽🐸🐵🐒🦍🦧🐔🐧🐦🐤🐣🐥🦆🦅🦉🦇🐺🐗🐴🦄🐝🪱🐛🦋🐌🐞🐜🪰🪲🪳🦟🦗🕷️🕸️🦂🐢🐍🦎🦖🦕🐙🦑🦐🦞🦀🐡🐠🐟🐬🐳🐋🦈🦭🐊🐅🐆🦓🦍🦣🐘🦛🦏🐪🐫🦒🦘🦬🐃🐂🐄🐎🐖🐏🐑🦙🐐🦌🐕🐩🦮🐈🐈‍⬛🪶🐓🦃🦤🦚🦜🦢🦩🕊️🐇🦝🦨🦡🦫🦦🦥🐁🐀🐿️🦔🐾🐉🐲🌵🎄🌲🌳🌴🪵🌱🌿☘️🍀🎍🪴🎋🍃🍂🍁🍄🐚🪨🌾💐🌷🌹🥀🪷🌺🌸🌼🌻🌞🌝🌛🌜🌚🌕🌖🌗🌘🌑🌒🌓🌔🌙🌎🌍🌏🪐💫⭐🌟✨⚡☄️💥🔥🌪️🌈☀️🌤️⛅🌥️☁️🌦️🌧️⛈️🌩️🌨️❄️☃️⛄🌬️💨💧💦🫧☔☂️🌊🌫️'],
    ['🍕', T('أكل', 'Food'), '🍏🍎🍐🍊🍋🍌🍉🍇🍓🫐🍈🍒🍑🥭🍍🥥🥝🍅🍆🥑🥦🥬🥒🌶️🫑🌽🥕🫒🧄🧅🥔🍠🥐🥯🍞🥖🥨🧀🥚🍳🧈🥞🧇🥓🥩🍗🍖🦴🌭🍔🍟🍕🫓🥪🥙🧆🌮🌯🫔🥗🥘🫕🥫🍝🍜🍲🍛🍣🍱🥟🦪🍤🍙🍚🍘🍥🥠🥮🍢🍡🍧🍨🍦🥧🧁🍰🎂🍮🍭🍬🍫🍿🍩🍪🌰🥜🍯🥛🍼🫖☕🍵🧃🥤🧋🍶🍺🍻🥂🍷🥃🍸🍹🧉🍾🧊🥄🍴🍽️🥣🥡🥢🧂'],
    ['⚽', T('نشاط', 'Activity'), '⚽🏀🏈⚾🥎🎾🏐🏉🥏🎱🪀🏓🏸🏒🏑🥍🏏🪃🥅⛳🪁🏹🎣🤿🥊🥋🎽🛹🛼🛷⛸️🥌🎿⛷️🏂🪂🏋️🤼🤸⛹️🤺🤾🏌️🏇🧘🏄🏊🤽🚣🧗🚵🚴🏆🥇🥈🥉🏅🎖️🏵️🎗️🎫🎟️🎪🤹🎭🩰🎨🎬🎤🎧🎼🎹🥁🪘🎷🎺🪗🎸🪕🎻🎲♟️🎯🎳🎮🎰🧩'],
    ['🚗', T('سفر', 'Travel'), '🚗🚕🚙🚌🚎🏎️🚓🚑🚒🚐🛻🚚🚛🚜🦯🦽🦼🛴🚲🛵🏍️🛺🚨🚔🚍🚘🚖🚡🚠🚟🚃🚋🚞🚝🚄🚅🚈🚂🚆🚇🚊🚉✈️🛫🛬🛩️💺🛰️🚀🛸🚁🛶⛵🚤🛥️🛳️⛴️🚢⚓🪝⛽🚧🚦🚥🚏🗺️🗿🗽🗼🏰🏯🏟️🎡🎢🎠⛲⛱️🏖️🏝️🏜️🌋⛰️🏔️🗻🏕️⛺🛖🏠🏡🏘️🏚️🏗️🏭🏢🏬🏣🏤🏥🏦🏨🏪🏫🏩💒🏛️⛪🕌🛕🕍⛩️🕋'],
    ['💡', T('أشياء', 'Objects'), '⌚📱📲💻⌨️🖥️🖨️🖱️🖲️🕹️🗜️💽💾💿📀📼📷📸📹🎥📽️🎞️📞☎️📟📠📺📻🎙️🎚️🎛️🧭⏱️⏲️⏰🕰️⌛⏳📡🔋🪫🔌💡🔦🕯️🪔🧯🛢️💸💵💴💶💷🪙💰💳💎⚖️🪜🧰🪛🔧🔨⚒️🛠️⛏️🪚🔩⚙️🪤🧱⛓️🧲🔫💣🧨🪓🔪🗡️⚔️🛡️🚬⚰️🪦⚱️🏺🔮📿🧿💈⚗️🔭🔬🕳️🩹🩺💊💉🩸🧬🦠🧫🧪🌡️🧹🪠🧺🧻🚽🚰🚿🛁🛀🧼🪥🪒🧽🪣🧴🛎️🔑🗝️🚪🪑🛋️🛏️🛌🧸🪆🖼️🪞🪟🛍️🛒🎁🎈🎏🎀🪄🪅🎊🎉🎎🏮🎐🧧✉️📩📨📧💌📥📤📦🏷️🪧📪📫📬📭📮📯📜📃📄📑🧾📊📈📉🗒️🗓️📆📅🗑️📇🗃️🗳️🗄️📋📁📂🗂️🗞️📰📓📔📒📕📗📘📙📚📖🔖🧷🔗📎🖇️📐📏🧮📌📍✂️🖊️🖋️✒️🖌️🖍️📝✏️🔍🔎🔏🔐🔒🔓'],
    ['🏳️', T('أعلام', 'Flags'), '🏁🚩🎌🏴🏳️🏳️‍🌈🏳️‍⚧️🏴‍☠️🇪🇬🇸🇦🇦🇪🇰🇼🇶🇦🇧🇭🇴🇲🇯🇴🇱🇧🇸🇾🇮🇶🇵🇸🇾🇪🇱🇾🇹🇳🇩🇿🇲🇦🇸🇩🇹🇷🇮🇷🇵🇰🇮🇳🇨🇳🇯🇵🇰🇷🇺🇸🇬🇧🇫🇷🇩🇪🇮🇹🇪🇸🇵🇹🇳🇱🇧🇷🇦🇷🇲🇽🇨🇦🇦🇺🇷🇺🇺🇦🇿🇦🇳🇬🇰🇪🇪🇹']
  ];
  var KW = { '😂': 'ضحك laugh lol funny', '😍': 'حب love heart eyes', '😭': 'بكاء cry sad', '😎': 'cool كول', '🔥': 'نار fire hot', '❤️': 'قلب heart love', '👍': 'تمام ok like good', '👎': 'dislike سيء', '🙏': 'شكرا please thanks dua', '😊': 'سعيد smile happy', '😢': 'حزين sad', '😡': 'غضب angry', '🥰': 'حب love', '😘': 'بوسة kiss', '🤔': 'تفكير think hmm', '😴': 'نوم sleep', '🎉': 'احتفال party', '💯': 'مية 100', '👏': 'تصفيق clap', '🤝': 'اتفاق deal handshake', '🌹': 'وردة rose flower', '🕌': 'جامع مسجد mosque', '☪️': 'اسلام islam', '🌙': 'قمر moon', '⭐': 'نجمة star', '💔': 'كسر قلب broken', '😅': 'عرق sweat nervous', '🤣': 'ضحك rofl', '😁': 'ابتسامة grin', '🙄': 'ملل eyeroll', '😱': 'خوف scream', '🤯': 'مصدوم mindblown', '🥳': 'احتفال party', '😇': 'ملاك angel', '😈': 'شيطان devil', '👀': 'عيون eyes', '💀': 'جمجمة dead skull', '🤡': 'مهرج clown', '💩': 'خرا poop', '👻': 'شبح ghost', '🍕': 'بيتزا pizza', '☕': 'قهوة coffee', '🍔': 'برجر burger', '⚽': 'كورة football', '🏆': 'كأس trophy', '🚀': 'صاروخ rocket', '💻': 'لابتوب laptop', '📱': 'موبايل phone', '🎮': 'العاب game', '📚': 'كتب books study', '🇪🇬': 'مصر egypt', '🇸🇦': 'السعودية saudi' };
  var CODES = { smile: '😄', grin: '😁', joy: '😂', lol: '😂', rofl: '🤣', heart: '❤️', love: '😍', fire: '🔥', thumbsup: '👍', '+1': '👍', '-1': '👎', ok: '👌', clap: '👏', pray: '🙏', cry: '😭', sad: '😢', angry: '😡', cool: '😎', wink: '😉', kiss: '😘', think: '🤔', sleep: '😴', party: '🥳', tada: '🎉', hundred: '💯', skull: '💀', ghost: '👻', eyes: '👀', rocket: '🚀', star: '⭐', sun: '☀️', moon: '🌙', rose: '🌹', gift: '🎁', cake: '🎂', pizza: '🍕', coffee: '☕', soccer: '⚽', trophy: '🏆', egypt: '🇪🇬', mosque: '🕌', muscle: '💪', wave: '👋', shrug: '🤷', facepalm: '🤦', sweat: '😅', scream: '😱', mindblown: '🤯', angel: '😇', devil: '😈', clown: '🤡', poop: '💩', broken: '💔', check: '✅', x: '❌', warning: '⚠️', question: '❓', bulb: '💡', money: '💰', phone: '📱', laptop: '💻', book: '📚', music: '🎵', game: '🎮', camera: '📷', mail: '✉️', lock: '🔒', key: '🔑', bell: '🔔', time: '⏰', zzz: '💤', boom: '💥', sparkles: '✨', rainbow: '🌈', cloud: '☁️', snow: '❄️', coolface: '😎', nerd: '🤓', hug: '🤗', pleading: '🥺', salute: '🫡', melt: '🫠', sob: '😭', yum: '😋', rolling: '🙄', zany: '🤪', monocle: '🧐', drool: '🤤', vomit: '🤮', sneeze: '🤧', hot: '🥵', cold: '🥶', pensive: '😔', relieved: '😌', smirk: '😏', neutral: '😐', unamused: '😒' };
  var EMO = { ':)': '🙂', ':-)': '🙂', ':D': '😃', ':-D': '😃', 'xD': '😆', 'XD': '😆', ':(': '🙁', ':-(': '🙁', ":'(": '😢', ';)': '😉', ';-)': '😉', ':P': '😛', ':p': '😛', ':O': '😮', ':o': '😮', ':*': '😘', '<3': '❤️', '</3': '💔', ':/': '😕', ':|': '😐', 'B)': '😎', '^_^': '😊', '-_-': '😑', 'T_T': '😭', ':3': '😺' };
  var TONES = ['', '🏻', '🏼', '🏽', '🏾', '🏿'];
  var TONEABLE = /^[👋🤚🖐✋🖖🫱🫲🫳🫴👌🤌🤏✌🤞🫰🤟🤘🤙👈👉👆👇☝🫵👍👎✊👊🤛🤜👏🙌🫶👐🤲🙏✍💅🤳💪👂👃👶🧒👦👧🧑👱👨👩🧓👴👵]/u;
  var tone = function () { return MX.get('tone', 0); };
  var applyTone = function (e) { var t = tone(); if (!t || !TONEABLE.test(e)) return e; var cp = Array.from(e); return cp[0] + TONES[t] + cp.slice(1).join(''); };
  MX.emojiCats = CATS; MX.emojiKW = KW;
  MX.recents = function () { return MX.get('emoji.recent', []); };
  MX.pushRecent = function (e) { var r = MX.recents().filter(function (x) { return x !== e; }); r.unshift(e); MX.set('emoji.recent', r.slice(0, 32)); };

  /* ------- emoji picker panel ------- */
  var pick; // active picker
  MX.openPicker = function (onPick, opts) {
    opts = opts || {};
    var cat = 'recent', q = '';
    var grid = h('div', { class: 'mx-eg' }), tabs = h('div', { class: 'mx-et' });
    var search = h('input', { class: 'mx-in', placeholder: T('ابحث عن إيموجي (مثلاً: قلب، fire)', 'Search emoji (e.g. heart, fire)'), style: 'width:100%' });
    var toneRow = h('div', { class: 'mx-row' }, h('span', { class: 'mx-lbl' }, T('لون البشرة', 'Skin tone')),
      TONES.map(function (t, i) { return h('button', { type: 'button', class: 'mx-b sm' + (tone() === i ? ' on' : ''), onclick: function () { MX.set('tone', i); toneRow.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('on', j === i); }); render(); } }, applyTone('👍') === '👍' && i ? '👍' + t : '👍' + t); }));
    function items() {
      if (q) {
        var ql = q.toLowerCase(), out = [];
        CATS.forEach(function (c) { Array.from(c[2].match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3/gu) || []).forEach(function (e) { if ((KW[e] || KW[e + '\uFE0F'] || '').toLowerCase().indexOf(ql) > -1 && out.indexOf(e) < 0) out.push(e); }); });
        for (var k in CODES) if (k.indexOf(ql) > -1 && out.indexOf(CODES[k]) < 0) out.push(CODES[k]);
        return out;
      }
      if (cat === 'recent') return MX.recents();
      var c = CATS.filter(function (x) { return x[1] === cat; })[0];
      return c ? Array.from(c[2].match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3/gu) || []) : [];
    }
    function render() {
      grid.replaceChildren();
      var it = items();
      if (!it.length) grid.append(h('div', { class: 'mx-lbl', style: 'grid-column:1/-1;padding:20px;text-align:center' }, cat === 'recent' && !q ? T('لسه مفيش إيموجي مستخدم', 'No recent emoji yet') : T('مفيش نتايج', 'No results')));
      it.forEach(function (e) {
        var shown = applyTone(e);
        grid.append(h('button', { type: 'button', class: 'mx-eb', title: KW[e] || '', onclick: function () { MX.pushRecent(e); if (onPick) onPick(shown, e); if (opts.keep === false) pick && pick.close(); } }, shown));
      });
      tabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === cat && !q); });
    }
    [['recent', '🕘', T('الأخيرة', 'Recent')]].concat(CATS.map(function (c) { return [c[1], c[0], c[1]]; })).forEach(function (c) {
      tabs.append(h('button', { type: 'button', class: 'mx-b sm', 'data-c': c[0], title: c[2], onclick: function () { cat = c[0]; q = ''; search.value = ''; render(); } }, c[1]));
    });
    search.addEventListener('input', function () { q = search.value.trim(); render(); });
    var body = h('div', { class: 'mx-pk' }, search, tabs, grid, toneRow);
    if (opts.embed) { render(); return { el: body, render: render }; }
    if (pick) pick.close();
    pick = MX.modal(T('اختر إيموجي', 'Pick emoji'), body, { onclose: function () { pick = null; } });
    render(); setTimeout(function () { search.focus(); }, 50);
    return pick;
  };

  MX.css([
    '.mx-pk{display:flex;flex-direction:column;gap:8px}',
    '.mx-et{display:flex;gap:4px;overflow-x:auto;padding-bottom:2px}',
    '.mx-eg{display:grid;grid-template-columns:repeat(auto-fill,minmax(42px,1fr));gap:2px;max-height:300px;overflow:auto;min-height:120px}',
    '.mx-eb{font-size:26px;background:none;border:0;border-radius:10px;cursor:pointer;padding:4px;line-height:1.2;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}',
    '.mx-eb:hover{background:var(--accent,#333)}',
    '.mx-composer-emoji{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;background:none;border:0;cursor:pointer;font-size:20px;padding:0;border-radius:999px;line-height:1;opacity:.85}',
    '.chat-composer [data-composer-field],.chat-composer textarea{min-width:0}',
    '@media (max-width:520px){.mx-composer-emoji{width:32px;height:32px;font-size:18px}}',
    '.mx-composer-emoji:hover{background:var(--accent,#333);opacity:1}'
  ].join('\n'));

  /* ------- composer button injection ------- */
  function ensureBtn() {
    if ((window.__mxConfig||{}).composerButtons === false) return;
    var f = MX.$('.chat-composer [data-composer-field]');
    if (!f || f.querySelector('.mx-composer-emoji')) return;
    var b = h('button', { type: 'button', class: 'mx-composer-emoji', title: T('إيموجي وملصقات (Ctrl+E)', 'Emoji & stickers (Ctrl+E)'), 'aria-label': T('إيموجي', 'Emoji'), onclick: function () { MX.openPicker(function (e) { MX.insert(e); }); } }, '😊');
    var st = h('button', { type: 'button', class: 'mx-composer-emoji', title: T('استوديو الملصقات', 'Sticker studio'), 'aria-label': T('استوديو الملصقات', 'Sticker studio'), onclick: function () { MX.openStudio && MX.openStudio(); } }, '✨');
    f.append(b, st);
  }
  MX.ensureComposerBtn = ensureBtn;
  new MutationObserver(function () { ensureBtn(); }).observe(document.body, { childList: true, subtree: true });
  ensureBtn();
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); MX.openPicker(function (x) { MX.insert(x); }); }
  });

  /* ------- shortcodes / emoticons / text snippets auto-expand ------- */
  document.addEventListener('input', function (e) {
    if (MX._guard) return;
    var ta = e.target; if (!ta || ta.id !== 'message' || ta.tagName !== 'TEXTAREA') return;
    var s = ta.selectionStart, v = ta.value;
    if (s == null) return;
    var before = v.slice(0, s), m;
    if (MX.get('auto.codes', true) && (m = before.match(/:([a-z0-9_+\-]{2,20}):$/i)) && CODES[m[1].toLowerCase()]) {
      var em = CODES[m[1].toLowerCase()]; MX.setText(before.slice(0, before.length - m[0].length) + em + v.slice(s), before.length - m[0].length + em.length); return;
    }
    if (MX.get('auto.emoticons', true) && /[ \n]$/.test(before)) {
      var w = before.slice(0, -1).split(/[\s]/).pop();
      if (EMO[w] && (before.length - 1 - w.length === 0 || /\s/.test(before.charAt(before.length - 2 - w.length)))) {
        var nv = before.slice(0, before.length - 1 - w.length) + EMO[w] + ' ' + v.slice(s); MX.setText(nv, before.length - w.length + EMO[w].length); return;
      }
    }
    var sn = MX.get('snippets', []), mm = before.match(/(?:^|\s)(\/[\w\u0600-\u06FF]{1,20}) $/);
    if (mm) { var f = sn.filter(function (x) { return '/' + x.k === mm[1]; })[0]; if (f) { var start = before.length - mm[1].length - 1; MX.setText(before.slice(0, start) + MX.vars(f.v) + v.slice(s), start + MX.vars(f.v).length); } }
  }, true);

  MX.feature('emoji.picker', 'لوحة إيموجي كاملة جوه الشات (أكتر من 1300 إيموجي، بحث بالعربي والإنجليزي، الأخيرة)', 'Full emoji picker in the chat (1300+, bilingual search, recents)');
  MX.feature('emoji.tone', 'اختيار لون البشرة للإيموجي', 'Skin tone selector');
  MX.feature('emoji.codes', 'اكتب :fire: أو :heart: وتتحول لإيموجي (أكتر من 100 كود)', 'Shortcodes like :fire: become emoji (100+)');
  MX.feature('emoji.emoticons', 'تحويل الوجوه النصية :) <3 xD لإيموجي تلقائي', 'Auto-convert emoticons :) <3 xD');
  MX.feature('emoji.hotkey', 'اختصار Ctrl+E يفتح الإيموجي', 'Ctrl+E opens the emoji picker');
});
window.__mx && window.__mx.module('stickers', function (MX) {
  var h = MX.h, T = MX.T, S = 512;
  var FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var cur = null; // current sticker canvas
  function newCv(w, hh) { var c = document.createElement('canvas'); c.width = w || S; c.height = hh || S; return c; }
  function emojiCv(e, size) { var c = newCv(S, S), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = Math.round(size || 400) + 'px ' + FONT; x.fillText(e, S / 2, S / 2 + (size || 400) * 0.06); return c; }
  function outline(src, w, color) {
    var c = newCv(src.width, src.height), x = c.getContext('2d'), t = newCv(src.width, src.height), tx = t.getContext('2d');
    tx.drawImage(src, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = color || '#fff'; tx.fillRect(0, 0, t.width, t.height);
    for (var a = 0; a < 360; a += 15) x.drawImage(t, Math.cos(a * Math.PI / 180) * w, Math.sin(a * Math.PI / 180) * w);
    x.drawImage(src, 0, 0); return c;
  }
  function setCur(c, prevEl) { cur = c; if (prevEl) { prevEl.replaceChildren(preview(c)); } }
  function preview(c) { var p = newCv(256, 256); p.getContext('2d').drawImage(c, 0, 0, 256, 256); p.className = 'mx-pv'; return p; }
  function lib() { return MX.get('stickers', []); }
  function saveLib(l) { MX.set('stickers', l.slice(0, 80)); }
  function thumb(c, size) { var p = newCv(size, size); p.getContext('2d').drawImage(c, 0, 0, size, size); return p.toDataURL('image/webp', 0.9); }
  function toFile(c, name) { return MX.canvasBlob(c, 'image/webp', 0.95).then(function (b) { if (!b || b.type !== 'image/webp') return MX.canvasBlob(c, 'image/png').then(function (p) { return new File([p], name + '.png', { type: 'image/png' }); }); return new File([b], name + '.webp', { type: 'image/webp' }); }); }

  /* ===== 1. Emoji mixer ===== */
  var MODES = [
    ['half', T('نص ونص (زي الدمج)', 'Half and half')], ['side', T('جنب بعض', 'Side by side')], ['over', T('واحد كبير وواحد صغير', 'Big + small')],
    ['stack', T('فوق بعض', 'Stacked')], ['blend', T('شفاف متداخل', 'Blended')], ['tilt', T('مايلين ومتداخلين', 'Tilted pair')], ['cross', T('عين من كل واحد', 'Face swap crop')]
  ];
  function mixCv(a, b, mode, outl) {
    var c = newCv(), x = c.getContext('2d'), A = emojiCv(a, mode === 'half' || mode === 'blend' || mode === 'cross' ? 430 : 300), B = emojiCv(b, mode === 'half' || mode === 'blend' || mode === 'cross' ? 430 : 300);
    if (mode === 'half') { x.save(); x.beginPath(); x.rect(0, 0, S / 2, S); x.clip(); x.drawImage(A, 0, 0); x.restore(); x.save(); x.beginPath(); x.rect(S / 2, 0, S / 2, S); x.clip(); x.drawImage(B, 0, 0); x.restore(); }
    else if (mode === 'cross') { x.drawImage(A, 0, 0); x.save(); x.beginPath(); x.ellipse(S / 2, S * 0.62, 150, 70, 0, 0, 7); x.clip(); x.drawImage(B, 0, 0); x.restore(); }
    else if (mode === 'side') { x.drawImage(A, -S * 0.22, S * 0.1, S * 0.9, S * 0.9); x.drawImage(B, S * 0.32, S * 0.1, S * 0.9, S * 0.9); }
    else if (mode === 'over') { x.drawImage(emojiCv(a, 440), 0, 0); x.drawImage(emojiCv(b, 210), S * 0.42, S * 0.42); }
    else if (mode === 'stack') { x.drawImage(B, 0, -S * 0.22, S, S); x.drawImage(A, 0, S * 0.2, S, S); }
    else if (mode === 'blend') { x.globalAlpha = 0.9; x.drawImage(A, 0, 0); x.globalAlpha = 0.55; x.drawImage(B, 0, 0); x.globalAlpha = 1; }
    else if (mode === 'tilt') { x.save(); x.translate(S * 0.33, S * 0.55); x.rotate(-0.22); x.drawImage(A, -S / 2, -S / 2, S * 0.85, S * 0.85); x.restore(); x.save(); x.translate(S * 0.68, S * 0.5); x.rotate(0.25); x.drawImage(B, -S / 2, -S / 2, S * 0.85, S * 0.85); x.restore(); }
    return outl ? outline(c, 12, '#fff') : c;
  }
  function tabMix() {
    var a = MX.get('mix.a', '😎'), b = MX.get('mix.b', '🔥'), mode = 'half', outl = true, which = 'a';
    var pv = h('div', { class: 'mx-pvw' }), la = h('button', { type: 'button', class: 'mx-big on' }, a), lb = h('button', { type: 'button', class: 'mx-big' }, b);
    var modeSel = h('select', { class: 'mx-in' }, MODES.map(function (m) { return h('option', { value: m[0] }, m[1]); }));
    var chk = h('input', { type: 'checkbox', checked: true });
    var out = h('div', null);
    function draw() { MX.set('mix.a', a); MX.set('mix.b', b); setCur(mixCv(a, b, mode, outl), pv); var t = a + b; out.textContent = T('كنص: ', 'As text: ') + t; }
    la.onclick = function () { which = 'a'; la.classList.add('on'); lb.classList.remove('on'); };
    lb.onclick = function () { which = 'b'; lb.classList.add('on'); la.classList.remove('on'); };
    modeSel.onchange = function () { mode = modeSel.value; draw(); };
    chk.onchange = function () { outl = chk.checked; draw(); };
    var picker = MX.openPicker(function (e) { if (which === 'a') { a = e; la.textContent = e; } else { b = e; lb.textContent = e; } draw(); }, { embed: true });
    var rnd = MX.btn('🎲 ' + T('عشوائي', 'Random'), function () {
      var all = []; MX.emojiCats.slice(0, 2).concat(MX.emojiCats[3]).forEach(function (c) { all = all.concat(c[2].match(/\p{Extended_Pictographic}(?:\uFE0F)?/gu) || []); });
      a = all[Math.random() * all.length | 0]; b = all[Math.random() * all.length | 0]; la.textContent = a; lb.textContent = b; mode = MODES[Math.random() * MODES.length | 0][0]; modeSel.value = mode; draw();
    });
    var swap = MX.btn('⇄ ' + T('بدّل', 'Swap'), function () { var t = a; a = b; b = t; la.textContent = a; lb.textContent = b; draw(); });
    var wrap = h('div', { class: 'mx-col' },
      h('div', { class: 'mx-row' }, la, h('span', { style: 'font-size:22px' }, '+'), lb, swap, rnd), h('div', { class: 'mx-row' }, modeSel, h('label', { class: 'mx-row' }, chk, T('حد أبيض حوالين الملصق', 'White outline'))),
      pv, out, h('div', { class: 'mx-lbl' }, T('اختار الإيموجي الأول أو التاني من فوق، وبعدين دوس على إيموجي من اللوحة', 'Select slot A or B above, then tap an emoji below')), picker.el);
    setTimeout(draw, 0); return wrap;
  }

  /* ===== 2. Emoji designer (new emoji shapes) ===== */
  var COLS = ['#FFCC4D', '#FF8A5B', '#F5576C', '#B983FF', '#5AB0FF', '#48D6A8', '#A3E635', '#F9A8D4', '#E2E8F0', '#8B5E3C', '#94A3B8', '#FDE68A'];
  var SHAPES = {
    circle: function (f, s) { return '<circle cx="50" cy="52" r="42" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; },
    squircle: function (f, s) { return '<rect x="8" y="10" width="84" height="84" rx="28" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; },
    heart: function (f, s) { return '<path d="M50 90 C8 60 6 28 28 20 C40 16 48 24 50 30 C52 24 60 16 72 20 C94 28 92 60 50 90Z" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; },
    star: function (f, s) { return '<polygon points="50,6 62,36 94,38 69,58 78,90 50,72 22,90 31,58 6,38 38,36" fill="' + f + '" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>'; },
    blob: function (f, s) { return '<path d="M50 8C74 6 94 26 92 52C90 78 70 94 46 92C22 90 6 72 8 48C10 26 28 10 50 8Z" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; },
    ghost: function (f, s) { return '<path d="M12 90V46C12 22 28 8 50 8S88 22 88 46V90L74 80L62 90L50 80L38 90L26 80Z" fill="' + f + '" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>'; },
    cloud: function (f, s) { return '<path d="M26 78C10 78 6 56 22 52C20 34 42 26 52 38C62 24 86 34 82 54C98 56 96 78 78 78Z" fill="' + f + '" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>'; },
    drop: function (f, s) { return '<path d="M50 6C50 6 14 44 14 64C14 82 30 94 50 94S86 82 86 64C86 44 50 6 50 6Z" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; }
  };
  var EYES = {
    dots: '<circle cx="36" cy="50" r="5"/><circle cx="64" cy="50" r="5"/>',
    big: '<ellipse cx="36" cy="50" rx="9" ry="11" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="38" cy="52" r="5" fill="#222"/><ellipse cx="64" cy="50" rx="9" ry="11" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="62" cy="52" r="5" fill="#222"/>',
    happy: '<path d="M28 54Q36 42 44 54M56 54Q64 42 72 54" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    closed: '<path d="M28 50H44M56 50H72" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    hearts: '<path id="hh" d="M36 60C26 52 26 44 32 43C34 43 36 45 36 46C36 45 38 43 40 43C46 44 46 52 36 60Z" fill="#e11d48"/><path d="M64 60C54 52 54 44 60 43C62 43 64 45 64 46C64 45 66 43 68 43C74 44 74 52 64 60Z" fill="#e11d48"/>',
    stars: '<polygon points="36,38 39,47 48,47 41,53 44,62 36,56 28,62 31,53 24,47 33,47" fill="#f59e0b"/><polygon points="64,38 67,47 76,47 69,53 72,62 64,56 56,62 59,53 52,47 61,47" fill="#f59e0b"/>',
    x: '<path d="M30 44L42 56M42 44L30 56M58 44L70 56M70 44L58 56" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    wink: '<circle cx="36" cy="50" r="5"/><path d="M56 52Q64 44 72 52" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    sleepy: '<path d="M28 50Q36 58 44 50M56 50Q64 58 72 50" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    spiral: '<path d="M36 50m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-8 0a8 8 0 1 1 12 0M64 50m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-8 0a8 8 0 1 1 12 0" fill="none" stroke="#222" stroke-width="2.5"/>',
    sparkle: '<circle cx="36" cy="50" r="9" fill="#222"/><circle cx="33" cy="47" r="3.5" fill="#fff"/><circle cx="64" cy="50" r="9" fill="#222"/><circle cx="61" cy="47" r="3.5" fill="#fff"/>'
  };
  var MOUTHS = {
    smile: '<path d="M32 66Q50 82 68 66" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    grin: '<path d="M30 64H70Q66 84 50 84Q34 84 30 64Z" fill="#7f1d1d" stroke="#222" stroke-width="3" stroke-linejoin="round"/><path d="M32 64H68V70H32Z" fill="#fff"/>',
    flat: '<path d="M36 72H64" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    frown: '<path d="M34 76Q50 62 66 76" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    o: '<ellipse cx="50" cy="72" rx="8" ry="10" fill="#7f1d1d" stroke="#222" stroke-width="3"/>',
    tongue: '<path d="M32 64Q50 80 68 64" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/><path d="M42 72Q50 92 58 72Z" fill="#fb7185" stroke="#222" stroke-width="2.5"/>',
    smirk: '<path d="M34 72Q52 78 68 62" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    cat: '<path d="M30 66Q40 76 50 66Q60 76 70 66" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    wavy: '<path d="M30 72Q37 64 44 72T58 72T70 72" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    teeth: '<rect x="32" y="64" width="36" height="16" rx="4" fill="#fff" stroke="#222" stroke-width="3"/><path d="M41 64V80M50 64V80M59 64V80" stroke="#222" stroke-width="2"/>'
  };
  var BROWS = { none: '', up: '<path d="M26 36Q36 28 46 36M54 36Q64 28 74 36" fill="none" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>', angry: '<path d="M26 32L46 40M74 32L54 40" stroke="#222" stroke-width="4" stroke-linecap="round"/>', sad: '<path d="M26 40L46 32M74 40L54 32" stroke="#222" stroke-width="4" stroke-linecap="round"/>', raised: '<path d="M26 38H46M54 30Q64 24 74 30" fill="none" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>' };
  var ACCS = {
    none: '', glasses: '<g fill="none" stroke="#222" stroke-width="3"><circle cx="36" cy="50" r="12"/><circle cx="64" cy="50" r="12"/><path d="M48 50H52"/></g>',
    shades: '<path d="M22 42H78V52Q78 62 66 62Q56 62 54 52H46Q44 62 34 62Q22 62 22 52Z" fill="#111"/>',
    crown: '<path d="M26 22L32 6L42 18L50 4L58 18L68 6L74 22Z" fill="#facc15" stroke="#a16207" stroke-width="2.5" stroke-linejoin="round"/>',
    party: '<path d="M50 -4L34 22H66Z" fill="#a855f7" stroke="#6b21a8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="-4" r="4" fill="#facc15"/>',
    bow: '<path d="M50 14L30 4V24ZM50 14L70 4V24Z" fill="#ec4899" stroke="#9d174d" stroke-width="2"/><circle cx="50" cy="14" r="4" fill="#be185d"/>',
    phones: '<path d="M12 56Q12 8 50 8Q88 8 88 56" fill="none" stroke="#222" stroke-width="5"/><rect x="6" y="48" width="12" height="22" rx="5" fill="#222"/><rect x="82" y="48" width="12" height="22" rx="5" fill="#222"/>',
    mustache: '<path d="M30 64Q40 56 50 62Q60 56 70 64Q60 70 50 66Q40 70 30 64Z" fill="#3b2314"/>',
    blush: '<ellipse cx="24" cy="62" rx="7" ry="4" fill="#fb7185" opacity=".6"/><ellipse cx="76" cy="62" rx="7" ry="4" fill="#fb7185" opacity=".6"/>',
    tear: '<path d="M30 58C26 66 26 70 30 72C34 70 34 66 30 58Z" fill="#60a5fa"/>',
    sweat: '<path d="M80 22C74 32 74 38 80 40C86 38 86 32 80 22Z" fill="#60a5fa"/>',
    halo: '<ellipse cx="50" cy="8" rx="20" ry="6" fill="none" stroke="#facc15" stroke-width="4"/>',
    horns: '<path d="M26 22Q16 6 30 4Q30 16 38 20ZM74 22Q84 6 70 4Q70 16 62 20Z" fill="#dc2626"/>',
    mask: '<path d="M18 56H82V74Q50 98 18 74Z" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="3"/>'
  };
  function faceSvg(o) {
    var fill = o.grad ? 'url(#g)' : o.color, stroke = 'rgba(0,0,0,.28)';
    var defs = o.grad ? '<defs><radialGradient id="g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="' + o.color + '"/><stop offset="1" stop-color="' + o.color + '"/></radialGradient></defs>' : '';
    var base = SHAPES[o.shape](o.color, stroke);
    if (o.grad) base += SHAPES[o.shape]('url(#g)', 'none');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -10 112 116" width="512" height="512">' + defs + base + '<g fill="#222">' + (EYES[o.eyes] || '') + '</g>' + (BROWS[o.brows] || '') + (MOUTHS[o.mouth] || '') + (ACCS[o.acc] || '') + '</svg>';
  }
  function svgToCv(svg) {
    return new Promise(function (res) {
      var img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      img.onload = function () { var c = newCv(), x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S); URL.revokeObjectURL(url); res(c); };
      img.onerror = function () { res(newCv()); }; img.src = url;
    });
  }
  function tabDesign() {
    var o = MX.get('design', { shape: 'circle', color: COLS[0], grad: true, eyes: 'dots', mouth: 'smile', brows: 'none', acc: 'none' });
    var pv = h('div', { class: 'mx-pvw' });
    function draw() { MX.set('design', o); svgToCv(faceSvg(o)).then(function (c) { setCur(outline(c, 8, '#fff'), pv); }); }
    function sel(key, map, label) { var s = h('select', { class: 'mx-in', onchange: function () { o[key] = s.value; draw(); } }, Object.keys(map).map(function (k) { return h('option', { value: k, selected: o[key] === k }, k); })); s.dataset.k = key; return h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, label), s); }
    var sw = h('div', { class: 'mx-row' }, COLS.map(function (c) { return h('button', { type: 'button', class: 'mx-sw', style: 'background:' + c, 'aria-label': c, onclick: function () { o.color = c; draw(); } }); }));
    var custom = h('input', { type: 'color', value: o.color.length === 7 ? o.color : '#ffcc4d', oninput: function () { o.color = custom.value; draw(); } });
    var gr = h('input', { type: 'checkbox', checked: o.grad, onchange: function () { o.grad = gr.checked; draw(); } });
    var rnd = MX.btn('🎲 ' + T('تصميم عشوائي', 'Random design'), function () {
      var pk = function (m) { var k = Object.keys(m); return k[Math.random() * k.length | 0]; };
      o = { shape: pk(SHAPES), color: COLS[Math.random() * COLS.length | 0], grad: true, eyes: pk(EYES), mouth: pk(MOUTHS), brows: pk(BROWS), acc: pk(ACCS) };
      wrap.querySelectorAll('select').forEach(function (s) { s.value = o[s.dataset.k]; }); draw();
    });
    var wrap = h('div', { class: 'mx-col' }, pv, h('div', { class: 'mx-row' }, rnd), h('div', { class: 'mx-grid', style: 'grid-template-columns:1fr 1fr' }, sel('shape', SHAPES, T('الشكل', 'Shape')), sel('eyes', EYES, T('العيون', 'Eyes')), sel('mouth', MOUTHS, T('الفم', 'Mouth')), sel('brows', BROWS, T('الحواجب', 'Brows')), sel('acc', ACCS, T('إكسسوار', 'Accessory'))),
      h('div', { class: 'mx-lbl' }, T('اللون', 'Color')), sw, h('div', { class: 'mx-row' }, custom, h('label', { class: 'mx-row' }, gr, T('تدرج لامع', 'Glossy gradient'))));
    setTimeout(draw, 0); return wrap;
  }

  /* ===== 3. Text sticker ===== */
  var FONTS = [['Noto Sans Arabic, Arial Black, sans-serif', T('عريض', 'Bold sans')], ['Impact, Haettenschweiler, sans-serif', 'Impact'], ['Georgia, serif', T('سيريف', 'Serif')], ['"Courier New", monospace', T('آلة كاتبة', 'Mono')], ['"Comic Sans MS", cursive', 'Comic'], ['Tahoma, sans-serif', 'Tahoma']];
  function tabText() {
    var o = MX.get('textsticker', { t: 'تمام يا هندسة', font: 0, fg: '#ffffff', bg: '#e11d48', shape: 'bubble', stroke: '#000000' });
    var pv = h('div', { class: 'mx-pvw' });
    function draw() {
      MX.set('textsticker', o);
      var c = newCv(), x = c.getContext('2d'), lines = (o.t || ' ').split('\n').slice(0, 4);
      var fam = FONTS[o.font][0]; var size = 150;
      x.font = '800 ' + size + 'px ' + fam;
      var mw = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
      size = Math.max(36, Math.min(190, size * (410 / Math.max(mw, 1)), 380 / lines.length)); x.font = '800 ' + size + 'px ' + fam;
      var th = size * 1.15 * lines.length;
      if (o.shape !== 'none') {
        x.fillStyle = o.bg; x.beginPath();
        var pw = Math.min(480, Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; })) + 70), ph = th + 50, px = (S - pw) / 2, py = (S - ph) / 2;
        if (o.shape === 'circle') x.ellipse(S / 2, S / 2, Math.max(pw, ph) / 2 + 10, Math.max(pw, ph) / 2 + 10, 0, 0, 7);
        else if (o.shape === 'rounded') x.roundRect ? x.roundRect(px, py, pw, ph, 60) : x.rect(px, py, pw, ph);
        else { x.roundRect ? x.roundRect(px, py, pw, ph, 50) : x.rect(px, py, pw, ph); x.moveTo(S / 2 - 20, py + ph - 2); x.lineTo(S / 2 - 50, py + ph + 40); x.lineTo(S / 2 + 20, py + ph - 2); }
        x.fill();
      }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      lines.forEach(function (l, i) { var y = S / 2 - th / 2 + size * 1.15 * (i + 0.5); x.lineWidth = size / 7; x.strokeStyle = o.stroke; if (o.shape === 'none') x.strokeText(l, S / 2, y); x.fillStyle = o.fg; x.fillText(l, S / 2, y); });
      setCur(o.shape === 'none' ? outline(c, 4, '#fff') : c, pv);
    }
    var ta = h('textarea', { class: 'mx-in', rows: 2, maxlength: 80, oninput: function () { o.t = ta.value; draw(); } }); ta.value = o.t;
    var fs = h('select', { class: 'mx-in', onchange: function () { o.font = +fs.value; draw(); } }, FONTS.map(function (f, i) { return h('option', { value: i, selected: o.font === i }, f[1]); }));
    var ss = h('select', { class: 'mx-in', onchange: function () { o.shape = ss.value; draw(); } }, [['bubble', T('فقاعة', 'Bubble')], ['rounded', T('مستطيل', 'Rounded')], ['circle', T('دايرة', 'Circle')], ['none', T('من غير خلفية', 'No background')]].map(function (s) { return h('option', { value: s[0], selected: o.shape === s[0] }, s[1]); }));
    function col(k, l) { var i = h('input', { type: 'color', value: o[k], oninput: function () { o[k] = i.value; draw(); } }); return h('label', { class: 'mx-row' }, i, l); }
    var wrap = h('div', { class: 'mx-col' }, pv, ta, h('div', { class: 'mx-row' }, fs, ss), h('div', { class: 'mx-row' }, col('fg', T('لون الكلام', 'Text')), col('bg', T('الخلفية', 'Bubble')), col('stroke', T('الحد', 'Edge'))));
    setTimeout(draw, 0); return wrap;
  }

  /* ===== 4. Photo sticker ===== */
  function tabImage() {
    var o = { mask: 'circle', outl: true, cap: '', zoom: 1, img: null };
    var pv = h('div', { class: 'mx-pvw' }, h('div', { class: 'mx-lbl' }, T('اختار صورة', 'Choose a photo')));
    var cap = h('input', { class: 'mx-in', placeholder: T('كلام على الملصق (اختياري)', 'Caption (optional)'), oninput: function () { o.cap = cap.value; draw(); } });
    var file = h('input', { type: 'file', accept: 'image/*', onchange: function () { var f = file.files[0]; if (!f) return; var im = new Image(); im.onload = function () { o.img = im; draw(); }; im.src = URL.createObjectURL(f); } });
    var mask = h('select', { class: 'mx-in', onchange: function () { o.mask = mask.value; draw(); } }, [['circle', T('دايرة', 'Circle')], ['rounded', T('مستطيل مدور', 'Rounded')], ['square', T('مربع', 'Square')], ['star', T('نجمة', 'Star')], ['heart', T('قلب', 'Heart')]].map(function (m) { return h('option', { value: m[0] }, m[1]); }));
    var zoom = h('input', { type: 'range', min: 1, max: 3, step: 0.05, value: 1, oninput: function () { o.zoom = +zoom.value; draw(); } });
    var ol = h('input', { type: 'checkbox', checked: true, onchange: function () { o.outl = ol.checked; draw(); } });
    function draw() {
      if (!o.img) return; var c = newCv(), x = c.getContext('2d'), m = 24, sz = S - m * 2;
      x.save(); x.beginPath();
      if (o.mask === 'circle') x.arc(S / 2, S / 2, sz / 2, 0, 7);
      else if (o.mask === 'rounded') { x.roundRect ? x.roundRect(m, m, sz, sz, 90) : x.rect(m, m, sz, sz); }
      else if (o.mask === 'star') { for (var i = 0; i < 10; i++) { var r = i % 2 ? sz * 0.24 : sz * 0.52, a = -Math.PI / 2 + i * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); } x.closePath(); }
      else if (o.mask === 'heart') { var t = new Path2D('M256 470C60 330 40 160 150 110C206 86 246 120 256 150C266 120 306 86 362 110C472 160 452 330 256 470Z'); x.clip(t); }
      else x.rect(m, m, sz, sz);
      if (o.mask !== 'heart') x.clip();
      var iw = o.img.width, ih = o.img.height, sc = Math.max(S / iw, S / ih) * o.zoom; x.drawImage(o.img, (S - iw * sc) / 2, (S - ih * sc) / 2, iw * sc, ih * sc); x.restore();
      var res = o.outl ? outline(c, 10, '#fff') : c;
      if (o.cap) { var y = res.getContext('2d'); y.font = '800 56px Noto Sans Arabic, Arial Black, sans-serif'; y.textAlign = 'center'; y.lineJoin = 'round'; y.lineWidth = 10; y.strokeStyle = '#000'; y.strokeText(o.cap, S / 2, S - 36, 460); y.fillStyle = '#fff'; y.fillText(o.cap, S / 2, S - 36, 460); }
      setCur(res, pv);
    }
    return h('div', { class: 'mx-col' }, file, pv, h('div', { class: 'mx-row' }, mask, h('label', { class: 'mx-row' }, ol, T('حد أبيض', 'Outline'))), h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, T('تكبير', 'Zoom')), zoom), cap);
  }

  /* ===== 5. library ===== */
  function tabLib() {
    var wrap = h('div', { class: 'mx-col' });
    function render() {
      wrap.replaceChildren();
      var l = lib();
      var top = h('div', { class: 'mx-row' },
        MX.btn(T('تصدير المكتبة', 'Export library'), function () { MX.download(new Blob([JSON.stringify(l)], { type: 'application/json' }), 'message-stickers.json'); }, 'sm'),
        h('label', { class: 'mx-b sm' }, T('استيراد', 'Import'), h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: function (e) { var f = e.target.files[0]; if (!f) return; f.text().then(function (t) { try { var j = JSON.parse(t); if (Array.isArray(j)) { var have = {}; lib().forEach(function (x) { have[x.d] = 1; }); var add = j.filter(function (x) { return x && typeof x.d === 'string' && x.d.indexOf('data:image/') === 0 && !have[x.d]; }); saveLib(add.concat(lib())); MX.toast(T('اتضاف ' + add.length + ' ملصق جديد', add.length + ' new stickers added')); render(); } } catch (er) { MX.toast(T('ملف غير صالح', 'Invalid file')); } }); } })));
      wrap.append(top);
      if (!l.length) { wrap.append(h('div', { class: 'mx-lbl', style: 'padding:24px;text-align:center' }, T('مكتبتك فاضية. اعمل ملصق واضغط "حفظ".', 'Your library is empty. Make a sticker and press Save.'))); return; }
      var g = h('div', { class: 'mx-lib' });
      l.forEach(function (s, i) {
        var im = h('img', { src: s.d, alt: 'sticker', class: 'mx-ls', onclick: function () { sendData(s.d); } });
        var del = h('button', { type: 'button', class: 'mx-del', 'aria-label': T('حذف', 'Delete'), onclick: function (e) { e.stopPropagation(); var a = lib(); a.splice(i, 1); saveLib(a); render(); } }, '✕');
        g.append(h('div', { class: 'mx-lw' }, im, del));
      });
      wrap.append(g, h('div', { class: 'mx-lbl' }, T('اضغط على ملصق لإرساله في المحادثة المفتوحة', 'Tap a sticker to send it in the open chat')));
    }
    render(); wrap.refresh = render; return wrap;
  }
  function dataToFile(d) { return fetch(d).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], 'sticker.' + (b.type.split('/')[1] || 'png'), { type: b.type }); }); }
  function sendData(d) { dataToFile(d).then(function (f) { if (MX.sendFile(f, 'sticker')) { MX.toast(T('اتبعت كملصق', 'Sent as sticker')); if (studio) studio.close(); } }); }

  /* ===== 6. animate + sound -> video sticker ===== */
  var SOUNDS = {
    none: [T('من غير صوت', 'Silent'), null],
    pop: [T('بوب', 'Pop'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.12); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); return [o, g, t, t + 0.2]; }],
    boing: [T('بوينج', 'Boing'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.1); o.frequency.exponentialRampToValueAtTime(200, t + 0.5); var l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 22; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.6); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g); return [o, g, t, t + 0.6]; }],
    ding: [T('دينج', 'Ding'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = 1320; g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2); o.connect(g); return [o, g, t, t + 1.3]; }],
    coin: [T('عملة', 'Coin'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.setValueAtTime(988, t); o.frequency.setValueAtTime(1319, t + 0.09); g.gain.setValueAtTime(0.25, t); g.gain.setValueAtTime(0.25, t + 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); return [o, g, t, t + 0.5]; }],
    wow: [T('واااو', 'Wow'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(900, t + 0.35); o.frequency.linearRampToValueAtTime(400, t + 0.9); var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; g.gain.setValueAtTime(0.35, t); g.gain.linearRampToValueAtTime(0.0001, t + 0.95); o.connect(f); f.connect(g); return [o, g, t, t + 1]; }],
    sad: [T('ترومبون حزين', 'Sad trombone'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; [[233, 0], [220, 0.4], [208, 0.8]].forEach(function (n) { o.frequency.setValueAtTime(n[0], t + n[1]); }); o.frequency.linearRampToValueAtTime(150, t + 1.8); var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.4, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.8); o.connect(f); f.connect(g); return [o, g, t, t + 1.9]; }],
    laugh: [T('ضحكة', 'Laugh'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; for (var i = 0; i < 6; i++) { o.frequency.setValueAtTime(420 - i * 18, t + i * 0.16); g.gain.setValueAtTime(0.4, t + i * 0.16); g.gain.exponentialRampToValueAtTime(0.02, t + i * 0.16 + 0.12); } var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; o.connect(f); f.connect(g); return [o, g, t, t + 1.1]; }],
    whoosh: [T('ووش', 'Whoosh'), function (a, t) { var n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 0.8, a.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; var f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.6); var g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.8, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 0.8); n.connect(f); f.connect(g); return [n, g, t, t + 0.8]; }],
    drum: [T('طبلة', 'Drum'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g); return [o, g, t, t + 0.4]; }],
    magic: [T('سحر', 'Magic'), function (a, t) { var g = a.createGain(); g.gain.value = 0.3; var last; [1046, 1318, 1568, 2093, 2637].forEach(function (fq, i) { var o = a.createOscillator(), e = a.createGain(); o.type = 'sine'; o.frequency.value = fq; e.gain.setValueAtTime(0.0001, t + i * 0.09); e.gain.linearRampToValueAtTime(0.8, t + i * 0.09 + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.5); o.connect(e); e.connect(g); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.6); }); return [null, g, t, t + 1]; }],
    kiss: [T('بوسة', 'Smooch'), function (a, t) { var o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(400, t + 0.07); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(g); return [o, g, t, t + 0.12]; }]
  };
  var ANIMS = {
    bounce: [T('نط', 'Bounce'), function (p) { return { y: -Math.abs(Math.sin(p * Math.PI * 3)) * 90, s: 1 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.05 }; }],
    shake: [T('رعشة', 'Shake'), function (p) { return { x: Math.sin(p * 60) * 24 * (1 - p * 0.5), r: Math.sin(p * 40) * 0.08 }; }],
    spin: [T('لف', 'Spin'), function (p) { return { r: p * Math.PI * 4 }; }],
    pulse: [T('نبض', 'Pulse'), function (p) { return { s: 1 + Math.sin(p * Math.PI * 6) * 0.18 }; }],
    wobble: [T('تمايل', 'Wobble'), function (p) { return { r: Math.sin(p * Math.PI * 6) * 0.35 }; }],
    zoom: [T('زووم', 'Zoom in'), function (p) { var e = Math.min(1, p * 2.2); return { s: 0.2 + 0.8 * (1 - Math.pow(1 - e, 3)) + Math.sin(p * 12) * 0.03 * p }; }],
    flip: [T('قلب', 'Flip'), function (p) { return { sx: Math.cos(p * Math.PI * 4) }; }],
    float: [T('طفو', 'Float'), function (p) { return { y: Math.sin(p * Math.PI * 4) * 40, r: Math.sin(p * Math.PI * 2) * 0.1 }; }]
  };
  function renderVideo(src, animKey, soundKey, bg, secs, onProgress, micBlob) {
    return new Promise(function (resolve, reject) {
      var pre = Promise.resolve(null), wantAudio = (SOUNDS[soundKey] && SOUNDS[soundKey][1]) || micBlob;
      if (wantAudio) { var tc = new (window.AudioContext || window.webkitAudioContext)(); pre = Promise.race([tc.resume().then(function () { return tc.state === 'running' ? tc : null; }), new Promise(function (r) { setTimeout(function () { r(null); }, 600); })]).then(function (c) { if (!c) { tc.close(); MX.toast(T('المتصفح منع الصوت، هيطلع من غير صوت. دوس تاني.', 'Browser blocked audio; making it silent. Try again.')); } return c; }); }
      pre.then(function (preCtx) { run(preCtx, !!wantAudio && !!preCtx); });
      function run(preCtx, audioOk) {
      var W = 384, cv = newCv(W, W), x = cv.getContext('2d'), fps = 30, total = secs * 1000;
      var stream = cv.captureStream(fps), actx = null, nodes = [];
      var snd = SOUNDS[soundKey];
      var finishAudio = Promise.resolve();
      if (audioOk) {
        actx = preCtx; var dest = actx.createMediaStreamDestination();
        if (snd && snd[1]) { var n = snd[1](actx, actx.currentTime + 0.05); var gn = n[1]; gn.connect(dest); if (n[0]) n[0].start(n[2]); if (n[0] && n[0].stop) n[0].stop(n[3]); }
        if (micBlob) finishAudio = micBlob.arrayBuffer().then(function (ab) { return actx.decodeAudioData(ab); }).then(function (buf) { var bs = actx.createBufferSource(); bs.buffer = buf; bs.connect(dest); bs.start(actx.currentTime + 0.05); }).catch(function () {});
        dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      }
      var mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].filter(function (m) { return window.MediaRecorder && MediaRecorder.isTypeSupported(m); })[0];
      if (!mime) return reject(new Error('no recorder'));
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1800000 }), chunks = [];
      rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      rec.onstop = function () { if (actx) actx.close(); resolve(new Blob(chunks, { type: mime.split(';')[0] })); };
      var fn = ANIMS[animKey][1], t0 = null;
      function frame(ts) {
        if (!t0) t0 = ts; var el = ts - t0, p = Math.min(1, el / total), a = fn(p);
        x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = bg; x.fillRect(0, 0, W, W);
        x.translate(W / 2 + (a.x || 0) * W / S, W / 2 + (a.y || 0) * W / S); x.rotate(a.r || 0); x.scale((a.s || 1) * (a.sx == null ? 1 : a.sx), a.s || 1);
        x.drawImage(src, -W * 0.45, -W * 0.45, W * 0.9, W * 0.9);
        if (onProgress) onProgress(p);
        if (p < 1) requestAnimationFrame(frame); else setTimeout(function () { finishAudio.then(function () { rec.stop(); }); }, 120);
      }
      rec.start(); requestAnimationFrame(frame);
      }
    });
  }
  function openAnimator(srcCanvas) {
    var o = { anim: 'bounce', sound: 'pop', bg: '#1c1b19', secs: 3, mic: null };
    var pv = h('div', { class: 'mx-pvw' }, preview(srcCanvas)), prog = h('div', { class: 'mx-lbl' }), vid = null, blob = null;
    var as = h('select', { class: 'mx-in', onchange: function () { o.anim = as.value; } }, Object.keys(ANIMS).map(function (k) { return h('option', { value: k }, ANIMS[k][0]); }));
    var ss = h('select', { class: 'mx-in', onchange: function () { o.sound = ss.value; } }, Object.keys(SOUNDS).map(function (k) { return h('option', { value: k, selected: k === 'pop' }, SOUNDS[k][0]); }));
    ss.append(h('option', { value: 'mic' }, T('صوتي (تسجيل)', 'My voice (record)')), h('option', { value: 'file' }, T('ملف صوت من جهازي', 'Audio file')));
    var bg = h('input', { type: 'color', value: o.bg, oninput: function () { o.bg = bg.value; } });
    var secs = h('select', { class: 'mx-in', onchange: function () { o.secs = +secs.value; } }, [2, 3, 4, 5].map(function (n) { return h('option', { value: n, selected: n === 3 }, n + 's'); }));
    var extra = h('div', null), micInfo = h('span', { class: 'mx-lbl' });
    var filein = h('input', { type: 'file', accept: 'audio/*', style: 'display:none', onchange: function () { if (filein.files[0]) { o.mic = filein.files[0]; micInfo.textContent = '✓ ' + filein.files[0].name; } } });
    ss.addEventListener('change', function () {
      extra.replaceChildren();
      if (ss.value === 'file') { extra.append(MX.btn(T('اختار ملف صوت', 'Choose audio'), function () { filein.click(); }, 'sm'), micInfo, filein); }
      if (ss.value === 'mic') {
        var recBtn = MX.btn('🎙️ ' + T('ابدأ التسجيل', 'Start recording'), null, 'sm'), mr = null, ch = [];
        recBtn.onclick = function () {
          if (mr && mr.state === 'recording') { mr.stop(); return; }
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { ch = []; mr = new MediaRecorder(st); mr.ondataavailable = function (e) { ch.push(e.data); }; mr.onstop = function () { st.getTracks().forEach(function (t) { t.stop(); }); o.mic = new Blob(ch, { type: mr.mimeType }); micInfo.textContent = '✓ ' + T('تم التسجيل', 'Recorded'); recBtn.textContent = '🎙️ ' + T('سجل تاني', 'Record again'); }; mr.start(); recBtn.textContent = '⏹ ' + T('وقف', 'Stop'); setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 5000); }).catch(function () { MX.toast(T('مفيش إذن للميكروفون', 'Microphone not allowed')); });
        };
        extra.append(recBtn, micInfo);
      }
    });
    var actions = h('div', { class: 'mx-row' });
    var go = MX.btn('▶ ' + T('اعمل المعاينة', 'Render preview'), function () {
      go.disabled = true; prog.textContent = T('جاري التصوير…', 'Rendering…');
      var sk = o.sound === 'mic' || o.sound === 'file' ? 'none' : o.sound;
      renderVideo(srcCanvas, o.anim, sk, o.bg, o.secs, function (p) { prog.textContent = Math.round(p * 100) + '%'; }, (o.sound === 'mic' || o.sound === 'file') ? o.mic : null).then(function (b) {
        blob = b; go.disabled = false; prog.textContent = T('جاهز ', 'Ready ') + (b.size / 1024 | 0) + 'KB';
        vid = h('video', { src: URL.createObjectURL(b), controls: true, autoplay: true, loop: true, playsinline: true, style: 'width:240px;height:240px;border-radius:16px;background:#000' }); pv.replaceChildren(vid);
        actions.replaceChildren(MX.btn('📤 ' + T('ابعته في الشات', 'Send in chat'), function () { var ext = b.type.indexOf('mp4') > -1 ? 'mp4' : 'webm'; if (MX.sendFile(new File([b], 'sticker.' + ext, { type: b.type }), 'media')) { MX.toast(T('اتبعت', 'Sent')); m.close(); if (studio) studio.close(); } }, 'pri'), MX.btn('⬇ ' + T('تحميل', 'Download'), function () { MX.download(b, 'sticker.' + (b.type.indexOf('mp4') > -1 ? 'mp4' : 'webm')); }));
      }).catch(function () { go.disabled = false; prog.textContent = T('المتصفح مش بيدعم التسجيل', 'Recording not supported in this browser'); });
    }, 'pri');
    var m = MX.modal(T('ملصق متحرك بصوت', 'Animated sticker with sound'), h('div', { class: 'mx-col' }, pv, h('div', { class: 'mx-row' }, h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, T('الحركة', 'Motion')), as), h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, T('الصوت', 'Sound')), ss), h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, T('المدة', 'Length')), secs), h('label', { class: 'mx-col' }, h('span', { class: 'mx-lbl' }, T('الخلفية', 'Background')), bg)), extra, h('div', { class: 'mx-row' }, go, prog), actions, h('div', { class: 'mx-lbl' }, T('بيتبعت كفيديو قصير لأن الملصقات العادية صور بس.', 'Sent as a short video, since normal stickers are images only.'))));
  }

  /* ===== studio shell ===== */
  var studio = null;
  MX.openStudio = function (start) {
    if (studio) studio.close();
    var tabs = [['mix', '🧬 ' + T('دمج إيموجي', 'Emoji mixer'), tabMix], ['design', '🎨 ' + T('صمم إيموجي', 'Design emoji'), tabDesign], ['text', '🔤 ' + T('ملصق كلام', 'Text sticker'), tabText], ['photo', '🖼️ ' + T('من صورة', 'From photo'), tabImage], ['lib', '📚 ' + T('مكتبتي', 'My stickers'), tabLib]];
    var body = h('div', { class: 'mx-col' }), bar = h('div', { class: 'mx-et mx-wrap' }), content = h('div', null), libEl = null;
    var actions = h('div', { class: 'mx-row mx-sticky' });
    function show(id) {
      cur = null; content.replaceChildren(); var t = tabs.filter(function (x) { return x[0] === id; })[0]; var el = t[2](); content.append(el); libEl = id === 'lib' ? el : null;
      bar.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === id); });
      actions.style.display = id === 'lib' ? 'none' : 'flex'; MX.set('studio.tab', id);
    }
    tabs.forEach(function (t) { bar.append(h('button', { type: 'button', class: 'mx-b sm', 'data-t': t[0], onclick: function () { show(t[0]); } }, t[1])); });
    function need() { if (!cur) { MX.toast(T('اعمل ملصق الأول', 'Make a sticker first')); return false; } return true; }
    actions.append(
      MX.btn('📤 ' + T('ابعت كملصق', 'Send as sticker'), function () { if (!need()) return; toFile(cur, 'sticker').then(function (f) { if (MX.sendFile(f, 'sticker')) { MX.toast(T('اتبعت كملصق', 'Sent as sticker')); studio.close(); } }); }, 'pri'),
      MX.btn('💾 ' + T('حفظ في مكتبتي', 'Save'), function () { if (!need()) return; var l = lib(); l.unshift({ d: thumb(cur, 320), t: Date.now() }); saveLib(l); MX.toast(T('اتحفظ في مكتبتك', 'Saved to your library')); }),
      MX.btn('🎬 ' + T('حرّكه وضيف صوت', 'Animate + sound'), function () { if (need()) openAnimator(cur); }),
      MX.btn('⬇ PNG', function () { if (need()) MX.canvasBlob(cur).then(function (b) { MX.download(b, 'sticker.png'); }); }),
      MX.btn('📋 ' + T('نسخ', 'Copy'), function () { if (!need()) return; MX.canvasBlob(cur).then(function (b) { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { MX.toast(T('اتنسخ', 'Copied')); }); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }); }));
    body.append(bar, content, actions);
    studio = MX.modal(T('استوديو الملصقات والإيموجي', 'Sticker & emoji studio'), body, { wide: true, onclose: function () { studio = null; } });
    show(start || MX.get('studio.tab', 'mix'));
  };

  MX.css([
    '.mx-col{display:flex;flex-direction:column;gap:10px}',
    '.mx-pvw{display:flex;align-items:center;justify-content:center;min-height:256px;background:repeating-conic-gradient(#8883 0 25%,#0000 0 50%) 0 0/20px 20px;border-radius:16px}',
    '.mx-pv{width:256px;height:256px;max-width:100%}',
    '.mx-big{font-size:34px;background:var(--muted,#2a2926);border:2px solid transparent;border-radius:18px;width:68px;height:68px;cursor:pointer;font-family:' + FONT + '}',
    '.mx-big.on,.mx-et .mx-b.on{outline:2px solid var(--primary,#d4a84b)}',
    '.mx-sw{width:28px;height:28px;border-radius:50%;border:2px solid #fff6;cursor:pointer}',
    '.mx-lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}',
    '.mx-lw{position:relative;background:var(--muted,#2a2926);border-radius:14px;padding:4px}',
    '.mx-ls{width:100%;aspect-ratio:1;object-fit:contain;cursor:pointer;display:block}',
    '.mx-del{position:absolute;top:2px;inset-inline-end:2px;background:#000a;color:#fff;border:0;border-radius:50%;width:20px;height:20px;font-size:10px;cursor:pointer}',
    '.mx-sticky{position:sticky;bottom:-14px;background:var(--popover,#1c1b19);padding:8px 0;border-top:1px solid var(--border,#444)}'
  ].join('\n'));

  MX.feature('sticker.mix', 'دمج إيموجيين في ملصق واحد (7 طرق دمج + عشوائي + حد أبيض)', 'Merge two emojis into one sticker (7 blend styles, random, outline)');
  MX.feature('sticker.design', 'مصمم إيموجي جديد: 8 أشكال × 11 عيون × 10 أفواه × حواجب × 13 إكسسوار + ألوان وتدرج وعشوائي', 'New emoji designer: 8 shapes, 11 eyes, 10 mouths, brows, 13 accessories, colors, random');
  MX.feature('sticker.text', 'ملصق كلام (خطوط وألوان وخلفيات، عربي وإنجليزي)', 'Text stickers (fonts, colors, backgrounds)');
  MX.feature('sticker.photo', 'ملصق من صورة بقناع دايرة/نجمة/قلب وحد وكلام', 'Photo to sticker with circle/star/heart mask, outline, caption');
  MX.feature('sticker.send', 'إرسال الملصق مباشرة في الشات المفتوح (بيستخدم رفع الملصقات بتاع الموقع)', 'Send a sticker straight into the open chat');
  MX.feature('sticker.lib', 'مكتبة ملصقاتي: حفظ، إرسال بضغطة، حذف، تصدير واستيراد', 'My stickers library: save, one-tap send, delete, export/import');
  MX.feature('sticker.anim', 'ملصق متحرك بصوت: 8 حركات و12 صوت جاهز، أو صوتك، أو ملف صوت، أو من غير صوت (يتبعت كفيديو)', 'Animated sticker: 8 motions, 12 built-in sounds, your voice, audio file or silent (sent as video)');
  MX.feature('sticker.copy', 'نسخ الملصق كصورة أو تحميله PNG', 'Copy sticker as image or download PNG');
});
window.__mx && window.__mx.module('hub', function (MX) {
  var h = MX.h, T = MX.T;
  MX.tools = []; MX.cmdHooks = [];
  MX.addTool = function (t) { MX.tools.push(t); };
  var GROUPS = function(){ return { chat: T('المحادثة', 'Chat'), emoji: T('إيموجي وملصقات', 'Emoji & stickers'), tools: T('أدوات', 'Tools'), prod: T('إنتاجية', 'Productivity'), privacy: T('الخصوصية', 'Privacy'), look: T('المظهر', 'Appearance'), more: T('المزيد', 'More') }; };

  /* ---- extras hub ---- */
  MX.openHub = function () {
    var body = h('div', { class: 'mx-col' });
    var q = h('input', { class: 'mx-in', placeholder: T('ابحث في الأدوات…', 'Search tools…') });
    var list = h('div', { class: 'mx-col' });
    function render() {
      list.replaceChildren(); var s = q.value.trim().toLowerCase();
      var favs = MX.get('hub.favs', []);
      function tile(t) {
        var on = favs.indexOf(t.id) > -1;
        return h('div', { class: 'mx-hubw' },
          h('button', { type: 'button', class: 'mx-hubb', onclick: function () { m.close(); setTimeout(t.run, 30); } }, h('span', { class: 'mx-hi' }, t.icon), h('span', null, T(t.ar, t.en))),
          h('button', { type: 'button', class: 'mx-fav' + (on ? ' on' : ''), 'aria-label': on ? T('شيل من المفضلة', 'Remove from favorites') : T('ضيف للمفضلة', 'Add to favorites'), onclick: function () { var f = MX.get('hub.favs', []); var i = f.indexOf(t.id); if (i > -1) f.splice(i, 1); else f.push(t.id); MX.set('hub.favs', f); render(); } }, on ? '★' : '☆'));
      }
      var fl = MX.tools.filter(function (t) { return favs.indexOf(t.id) > -1 && (!s || (t.ar + ' ' + t.en).toLowerCase().indexOf(s) > -1); });
      if (fl.length) list.append(h('div', { class: 'mx-sec' }, '★ ' + T('المفضلة', 'Favorites')), h('div', { class: 'mx-hubg' }, fl.map(tile)));
      var GR = GROUPS(); Object.keys(GR).forEach(function (g) {
        var ts = MX.tools.filter(function (t) { return t.group === g && (!s || (t.ar + ' ' + t.en).toLowerCase().indexOf(s) > -1); });
        if (!ts.length) return;
        list.append(h('div', { class: 'mx-sec' }, GR[g]), h('div', { class: 'mx-hubg' }, ts.map(tile)));
      });
    }
    q.addEventListener('input', render); body.append(q, list, h('div', { class: 'mx-lbl' }, T('كل حاجة هنا بتتفتح بالزرار. الاختصارات (زي Ctrl+K) على الكمبيوتر بس، وليها بديل بالضغط.', 'Everything here opens with a button. Keyboard shortcuts (like Ctrl+K) are for computers only and always optional.')));
    var m = MX.modal(T('أدوات Message الإضافية', 'Message extras'), body, { wide: true }); render(); setTimeout(function () { q.focus(); }, 50);
  };
  if ((window.__mxConfig||{}).dock === false) { MX.dock = null; } else {
    var dock = h('button', { type: 'button', class: 'mx-dock', title: T('أدوات إضافية (Ctrl+K)', 'Extras (Ctrl+K)'), 'aria-label': T('أدوات إضافية', 'Extras'), onclick: function () { MX.openHub(); } }, '✦');
    document.body.appendChild(dock);
    MX.dock = dock;
  }

  /* ---- command palette (Ctrl+K) ---- */
  function calc(q) {
    if (!/^[0-9+\-*/().,%^\s]+$/.test(q) || !/[0-9]/.test(q) || !/[+\-*/%^]/.test(q)) return null;
    try { var v = Function('"use strict";return (' + q.replace(/,/g, '.').replace(/\^/g, '**').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)') + ')')(); if (typeof v === 'number' && isFinite(v)) return Math.round(v * 1e10) / 1e10; } catch (e) {}
    return null;
  }
  MX.openPalette = function () {
    var inp = h('input', { class: 'mx-in', style: 'width:100%;font-size:16px', placeholder: T('اكتب أمر أو احسب (مثلاً 12*7) أو note: فكرة', 'Type a command, math (12*7) or note: idea'), 'aria-label': 'command' });
    var list = h('div', { class: 'mx-pl', role: 'listbox' }), sel = 0, items = [];
    var m = MX.modal(T('لوحة الأوامر', 'Command palette'), h('div', { class: 'mx-col' }, inp, list));
    function run(i) { var it = items[i]; if (!it) return; m.close(); setTimeout(it.run, 30); }
    function render() {
      var s = inp.value.trim(), ls = s.toLowerCase(); items = [];
      var c = calc(s); if (c !== null) items.push({ icon: '🧮', label: s + ' = ' + c, run: function () { MX.insert(String(c)) || navigator.clipboard && navigator.clipboard.writeText(String(c)); MX.toast(T('اتحط الناتج', 'Result inserted')); } });
      MX.cmdHooks.forEach(function (fn) { try { (fn(s, ls) || []).forEach(function (x) { items.push(x); }); } catch (e) {} });
      MX.tools.forEach(function (t) { if (!ls || (t.ar + ' ' + t.en).toLowerCase().indexOf(ls) > -1) items.push({ icon: t.icon, label: T(t.ar, t.en), run: t.run }); });
      items = items.slice(0, 40); sel = Math.min(sel, Math.max(0, items.length - 1));
      list.replaceChildren.apply(list, items.map(function (it, i) { return h('button', { type: 'button', class: 'mx-pi' + (i === sel ? ' on' : ''), role: 'option', onclick: function () { run(i); }, onmousemove: function () { sel = i; mark(); } }, h('span', { class: 'mx-hi' }, it.icon), h('span', null, it.label)); }));
      if (!items.length) list.append(h('div', { class: 'mx-lbl', style: 'padding:14px' }, T('مفيش نتايج', 'No results')));
    }
    function mark() { list.querySelectorAll('.mx-pi').forEach(function (b, i) { b.classList.toggle('on', i === sel); }); var on = list.querySelector('.mx-pi.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    inp.addEventListener('input', function () { sel = 0; render(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    });
    render(); setTimeout(function () { inp.focus(); }, 40);
  };
  document.addEventListener('keydown', function (e) {
    if ((window.__mxConfig||{}).palette === false) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.mx-ov')) MX.openPalette(); }
  });

  /* ---- shortcuts help ---- */
  MX.openKeys = function () {
    var rows = MX.keys || [];
    MX.modal(T('اختصارات لوحة المفاتيح', 'Keyboard shortcuts'), h('div', { class: 'mx-col' }, h('div', { class: 'mx-lbl' }, T('على الكمبيوتر بس. كل ميزة ليها زرار بديل في قائمة ✦.', 'Computer only. Every feature also has a button in the ✦ menu.')), rows.map(function (r) { return h('div', { class: 'mx-row', style: 'justify-content:space-between;border-bottom:1px solid var(--border,#444);padding:6px 0' }, h('span', null, T(r[1], r[2])), h('kbd', { class: 'mx-kbd' }, r[0])); })));
  };
  MX.keys = [['Ctrl+K', 'لوحة الأوامر', 'Command palette'], ['Ctrl+E', 'إيموجي', 'Emoji picker'], ['Ctrl+F', 'بحث داخل المحادثة', 'Search in chat'], ['Ctrl+/', 'الاختصارات', 'Shortcuts'], ['Alt+S', 'استوديو الملصقات', 'Sticker studio'], ['Alt+L', 'قفل التطبيق', 'Lock app'], ['Alt+H', 'إخفاء فوري', 'Panic hide'], ['Esc', 'إغلاق أي نافذة', 'Close dialog']];
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); MX.openKeys(); }
    if (e.altKey && e.key.toLowerCase() === 's' && !document.querySelector('.mx-ov')) { e.preventDefault(); MX.openStudio(); }
  });
  MX.addTool({ id: 'studio', group: 'emoji', icon: '✨', ar: 'استوديو الملصقات والإيموجي', en: 'Sticker & emoji studio', run: function () { MX.openStudio(); } });
  MX.addTool({ id: 'emoji', group: 'emoji', icon: '😊', ar: 'لوحة الإيموجي', en: 'Emoji picker', run: function () { MX.openPicker(function (e) { MX.insert(e); }); } });
  MX.addTool({ id: 'mix', group: 'emoji', icon: '🧬', ar: 'دمج إيموجي', en: 'Emoji mixer', run: function () { MX.openStudio('mix'); } });
  MX.addTool({ id: 'design', group: 'emoji', icon: '🎨', ar: 'صمم إيموجي جديد', en: 'Design a new emoji', run: function () { MX.openStudio('design'); } });
  MX.addTool({ id: 'mylib', group: 'emoji', icon: '📚', ar: 'مكتبة ملصقاتي', en: 'My stickers', run: function () { MX.openStudio('lib'); } });
  MX.addTool({ id: 'keys', group: 'more', icon: '⌨️', ar: 'اختصارات لوحة المفاتيح', en: 'Keyboard shortcuts', run: function () { MX.openKeys(); } });

  MX.css([
    '.mx-dock{position:fixed;left:0;top:46%;z-index:2147483000;width:22px;height:54px;border:1px solid var(--border,#444);border-inline-start:0;border-radius:0 14px 14px 0;background:var(--popover,#222);color:var(--primary,#d4a84b);font-size:13px;cursor:pointer;opacity:.45;transition:.2s;padding:0}',
    '@media (pointer:coarse){.mx-dock{width:20px;height:56px;opacity:.55}}','.mx-dock:hover,.mx-dock:focus-visible{opacity:1;width:30px}',
    '.mx-hubg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:8px}@media (min-width:640px){.mx-hubg{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.mx-hubb{min-height:54px;line-height:1.3;display:flex;align-items:center;gap:8px;background:var(--muted,#2a2926);color:inherit;border:1px solid var(--border,#444);border-radius:14px;padding:10px 12px;cursor:pointer;font-size:13px;font-family:inherit;text-align:start}',
    '.mx-hubw{position:relative;display:flex}.mx-hubw .mx-hubb{flex:1;min-width:0;padding-inline-end:30px}.mx-fav{position:absolute;top:50%;transform:translateY(-50%);inset-inline-end:6px;background:none;border:0;color:var(--muted-foreground,#999);font-size:16px;cursor:pointer;width:28px;height:28px;padding:0}.mx-fav.on{color:var(--primary,#d4a84b)}.mx-hubb:hover{border-color:var(--primary,#d4a84b)}.mx-hi{font-size:18px;flex:none}',
    '.mx-pl{display:flex;flex-direction:column;gap:2px;max-height:50dvh;overflow:auto}',
    '.mx-pi{display:flex;align-items:center;gap:10px;background:none;border:0;color:inherit;padding:9px 10px;border-radius:12px;cursor:pointer;font-size:14px;font-family:inherit;text-align:start}',
    '.mx-pi.on{background:var(--accent,#333)}',
    '.mx-kbd{background:var(--muted,#2a2926);border:1px solid var(--border,#444);border-radius:6px;padding:2px 8px;font-size:12px;font-family:monospace;direction:ltr}'
  ].join('\n'));

  MX.feature('hub.menu', 'قائمة "أدوات Message" (زرار ✦ على حافة الشاشة) فيها كل الإضافات ببحث', 'Extras hub (✦ edge button) with searchable list of all add-ons');
  MX.feature('hub.palette', 'لوحة أوامر Ctrl+K: تفتح أي أداة، وتحسب (مثلاً 12*7) وتدخل الناتج', 'Command palette (Ctrl+K) with built-in calculator');
  MX.feature('hub.keys', 'نافذة اختصارات لوحة المفاتيح (Ctrl+/) واختصار Alt+S للملصقات', 'Shortcuts help (Ctrl+/) and Alt+S for the sticker studio');
});
window.__mx && window.__mx.module('chat', function (MX) {
  var h = MX.h, T = MX.T;
  var isAr = function (s) { return /[\u0600-\u06FF]/.test(s); };
  function msgs() { return MX.$$('li[id^=message-]'); }
  function info(li) {
    var b = li.querySelector('[data-message-bubble]'), p = li.querySelector('.chat-message-text'), tm = li.querySelector('time');
    var mine = /justify-end/.test(li.className);
    var txt = p ? p.textContent.trim() : (b ? b.textContent.replace(tm ? tm.textContent : '', '').trim() : '');
    var raw = b ? b.textContent.replace(tm ? tm.textContent : '', '').trim() : '';
    return { id: li.id, li: li, mine: mine, text: txt, attach: !txt && raw ? '[' + raw + ']' : (!txt && b && b.querySelector('img,video,audio') ? '[media]' : ''), time: tm ? tm.getAttribute('datetime') : '', timeTxt: tm ? tm.textContent.trim() : '' };
  }
  MX.msgInfo = info;

  /* ===== in-chat search (CSS highlight API, no DOM changes) ===== */
  var bar = null, ranges = [], cur = 0;
  var hl = window.CSS && CSS.highlights;
  function clearHL() { if (hl) { hl.delete('mx-find'); hl.delete('mx-find-cur'); } ranges = []; }
  function run(q, cnt) {
    clearHL(); cur = 0; if (!q) { cnt.textContent = ''; return; }
    var ql = q.toLowerCase();
    MX.$$('.chat-message-text').forEach(function (p) {
      var w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) {
        var t = n.nodeValue.toLowerCase(), i = 0;
        while ((i = t.indexOf(ql, i)) > -1) { var r = new Range(); r.setStart(n, i); r.setEnd(n, i + ql.length); ranges.push(r); i += ql.length; }
      }
    });
    if (hl && ranges.length) hl.set('mx-find', new Highlight(...ranges));
    ranges.length ? (cur = ranges.length - 1, show(cnt)) : (cnt.textContent = T('مفيش نتايج', 'No results'));
  }
  function show(cnt) {
    if (!ranges.length) return; var r = ranges[cur];
    if (hl) hl.set('mx-find-cur', new Highlight(r));
    var el = r.startContainer.parentElement; if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    cnt.textContent = (cur + 1) + ' / ' + ranges.length;
  }
  MX.openSearch = function () {
    if (!MX.$('[role=log]')) { MX.toast(T('افتح محادثة الأول', 'Open a chat first')); return; }
    if (bar) { bar.q.focus(); bar.q.select(); return; }
    var q = h('input', { class: 'mx-in', placeholder: T('ابحث في المحادثة…', 'Search this chat…'), style: 'flex:1;min-width:0' }), cnt = h('span', { class: 'mx-lbl', style: 'min-width:56px;text-align:center' });
    var go = function (d) { if (!ranges.length) return; cur = (cur + d + ranges.length) % ranges.length; show(cnt); };
    var el = h('div', { class: 'mx-sbar' }, q, cnt, h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'prev', onclick: function () { go(-1); } }, '▲'), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'next', onclick: function () { go(1); } }, '▼'), h('button', { type: 'button', class: 'mx-b sm', 'aria-label': 'close', onclick: close }));
    el.lastChild.textContent = '✕';
    function close() { clearHL(); el.remove(); bar = null; }
    q.addEventListener('input', function () { run(q.value.trim(), cnt); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? 1 : -1); } if (e.key === 'Escape') close(); });
    document.body.appendChild(el); bar = { q: q, close: close }; q.focus();
  };
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && MX.$('[role=log]') && MX.get('search.hijack', true)) { e.preventDefault(); MX.openSearch(); }
  });
  MX.addTool({ id: 'search', group: 'chat', icon: '🔎', ar: 'بحث داخل المحادثة', en: 'Search in this chat', run: MX.openSearch });

  /* ===== per-message tools ===== */
  var tb = null, tbFor = null, tbTimer = 0;
  function speak(text) {
    if (!window.speechSynthesis) { MX.toast(T('القراءة الصوتية مش مدعومة', 'Speech not supported')); return; }
    speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = isAr(text) ? 'ar-EG' : 'en-US'; u.rate = MX.get('tts.rate', 1);
    var v = speechSynthesis.getVoices().filter(function (x) { return x.lang.toLowerCase().indexOf(u.lang.slice(0, 2)) === 0; })[0]; if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  MX.speak = speak;
  function bookmark(i) {
    var l = MX.get('bookmarks', []);
    if (l.some(function (b) { return b.key === i.id + '|' + MX.chatName(); })) { MX.toast(T('متحفوظة قبل كده', 'Already saved')); return; }
    l.unshift({ key: i.id + '|' + MX.chatName(), text: i.text || i.attach, chat: MX.chatName(), mine: i.mine, time: i.time, saved: Date.now() }); MX.set('bookmarks', l.slice(0, 300)); MX.toast('⭐ ' + T('اتحفظت في المفضلة', 'Saved to bookmarks'));
  }
  function copyText(t) { try { if (MX.tpl && MX.get('clipOn', true)) MX.tpl.addClip(t); } catch (e) {} try { navigator.clipboard.writeText(t).then(function () { MX.toast(T('اتنسخ', 'Copied')); }); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }
  function translateUrl(t) { return 'https://translate.google.com/?sl=auto&tl=' + (isAr(t) ? 'en' : 'ar') + '&op=translate&text=' + encodeURIComponent(t.slice(0, 1500)); }
  MX.msgActions = MX.msgActions || [];
  MX.openMsgSheet = function (li) {
    var i = info(li), t = i.text; var words = t ? t.split(/\s+/).filter(Boolean).length : 0;
    var rows = [];
    if (t) {
      rows.push(MX.btn('📋 ' + T('نسخ النص', 'Copy text'), function () { copyText(t); }));
      rows.push(MX.btn('🔊 ' + T('اقرأه بصوت', 'Read aloud'), function () { speak(t); }));
      rows.push(MX.btn('🛑 ' + T('وقف القراءة', 'Stop'), function () { window.speechSynthesis && speechSynthesis.cancel(); }));
      rows.push(MX.btn('🌐 ' + T('ترجمة (جوجل)', 'Translate (Google)'), function () { window.open(translateUrl(t), '_blank', 'noopener'); }));
      rows.push(MX.btn('💬 ' + T('اقتبس في الرد', 'Quote in reply'), function () { m.close(); MX.insert('« ' + t.slice(0, 300) + ' »\n'); }));
      rows.push(MX.btn('🔗 ' + T('استخرج الروابط', 'Extract links'), function () { var u = t.match(/https?:\/\/[^\s]+/g); if (!u) return MX.toast(T('مفيش روابط', 'No links')); copyText(u.join('\n')); }));
      rows.push(MX.btn('🔢 ' + T('استخرج الأرقام', 'Extract numbers'), function () { var u = t.match(/[+]?\d[\d\s\-]{5,}\d/g); if (!u) return MX.toast(T('مفيش أرقام', 'No numbers')); copyText(u.join('\n')); }));
    }
    rows.push(MX.btn('⭐ ' + T('احفظ في المفضلة', 'Bookmark'), function () { bookmark(i); }));
    (MX.msgActions || []).forEach(function (a) { rows.push(MX.btn(a.icon + ' ' + a.label(), function () { a.run(i, function () { m.close(); }); })); });
    var m = MX.modal(T('أدوات الرسالة', 'Message tools'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-quote', dir: 'auto' }, t || i.attach || T('(رسالة بدون نص)', '(no text)')),
      h('div', { class: 'mx-lbl' }, (i.mine ? T('أنا', 'Me') : MX.chatName()) + ' · ' + i.timeTxt + (t ? ' · ' + t.length + ' ' + T('حرف', 'chars') + ' · ' + words + ' ' + T('كلمة', 'words') : '')),
      h('div', { class: 'mx-row' }, rows)));
  };
  /* hover toolbar (desktop) */
  function hideTb() { if (tb) { tb.remove(); tb = null; tbFor = null; } }
  document.addEventListener('mouseover', function (e) {
    if ((window.__mxConfig||{}).msgToolbar === false) return;
    if (!MX.get('msg.hover', true)) return;
    var b = e.target.closest && e.target.closest('[data-message-bubble]');
    if (e.target.closest && e.target.closest('.mx-tb')) { clearTimeout(tbTimer); return; }
    if (!b) { clearTimeout(tbTimer); tbTimer = setTimeout(hideTb, 400); return; }
    clearTimeout(tbTimer); if (tbFor === b) return; hideTb(); tbFor = b;
    var li = b.closest('li'); var r = b.getBoundingClientRect(); if (!li) return;
    tb = h('div', { class: 'mx-tb', style: 'top:' + Math.max(60, r.top - 30) + 'px;' + (/justify-end/.test(li.className) ? 'left:' + Math.max(4, r.left) + 'px' : 'left:' + Math.max(4, r.right - 150) + 'px') },
      h('button', { type: 'button', title: T('أدوات الرسالة', 'Message tools'), onclick: function () { MX.openMsgSheet(li); } }, '⋯'),
      h('button', { type: 'button', title: T('اقرأ', 'Read aloud'), onclick: function () { var t = info(li).text; if (t) speak(t); } }, '🔊'),
      h('button', { type: 'button', title: T('نسخ', 'Copy'), onclick: function () { var t = info(li).text; if (t) copyText(t); } }, '📋'),
      h('button', { type: 'button', title: T('مفضلة', 'Bookmark'), onclick: function () { bookmark(info(li)); } }, '⭐'));
    document.body.appendChild(tb);
  });
  window.addEventListener('scroll', hideTb, true);
  /* pick mode (touch friendly) */
  var pick = false, pickBar = null;
  function endPick() { pick = false; document.documentElement.classList.remove('mx-pick'); if (pickBar) { pickBar.remove(); pickBar = null; } }
  MX.pickMessage = function () {
    if (!MX.$('[role=log]')) return MX.toast(T('افتح محادثة الأول', 'Open a chat first'));
    pick = true; document.documentElement.classList.add('mx-pick');
    pickBar = h('div', { class: 'mx-pickbar' }, T('اضغط على أي رسالة لفتح أدواتها', 'Tap any message to open its tools'), h('button', { type: 'button', class: 'mx-b sm', onclick: endPick }, T('إلغاء', 'Cancel'))); document.body.appendChild(pickBar);
  };
  document.addEventListener('click', function (e) {
    if (!pick) return; var b = e.target.closest && e.target.closest('[data-message-bubble]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); var li = b.closest('li'); endPick(); MX.openMsgSheet(li);
  }, true);
  MX.addTool({ id: 'pick', group: 'chat', icon: '👆', ar: 'أدوات رسالة (اختار رسالة)', en: 'Message tools (pick a message)', run: MX.pickMessage });
  MX.addTool({ id: 'lastmsg', group: 'chat', icon: '🔊', ar: 'اقرأ آخر رسالة بصوت', en: 'Read the last message aloud', run: function () { var l = msgs().map(info).filter(function (x) { return x.text; }).pop(); if (l) speak(l.text); else MX.toast(T('مفيش رسايل', 'No messages')); } });

  /* ===== bookmarks viewer ===== */
  MX.openBookmarks = function () {
    var body = h('div', { class: 'mx-col' }), q = h('input', { class: 'mx-in', placeholder: T('ابحث في المفضلة…', 'Search bookmarks…') }), list = h('div', { class: 'mx-col' });
    function render() {
      var s = q.value.trim().toLowerCase(), l = MX.get('bookmarks', []).filter(function (b) { return !s || (b.text + b.chat).toLowerCase().indexOf(s) > -1; });
      list.replaceChildren(); if (!l.length) list.append(h('div', { class: 'mx-lbl', style: 'padding:20px;text-align:center' }, T('مفيش رسايل مفضلة. افتح أدوات الرسالة واختار ⭐', 'No bookmarks yet. Use message tools and tap ⭐')));
      l.forEach(function (b) {
        list.append(h('div', { class: 'mx-bm' }, h('div', { dir: 'auto' }, b.text), h('div', { class: 'mx-lbl' }, b.chat + ' · ' + (b.time ? new Date(b.time).toLocaleString() : '')), h('div', { class: 'mx-row' },
          MX.btn(T('نسخ', 'Copy'), function () { copyText(b.text); }, 'sm'), MX.btn(T('حذف', 'Delete'), function () { MX.set('bookmarks', MX.get('bookmarks', []).filter(function (x) { return x !== b && x.key !== b.key; })); render(); }, 'sm'))));
      });
    }
    q.addEventListener('input', render); body.append(q, list, MX.btn(T('تصدير JSON', 'Export JSON'), function () { MX.download(new Blob([JSON.stringify(MX.get('bookmarks', []), null, 2)], { type: 'application/json' }), 'message-bookmarks.json'); }, 'sm'));
    MX.modal(T('الرسايل المفضلة', 'Bookmarked messages'), body); render();
  };
  MX.addTool({ id: 'bookmarks', group: 'chat', icon: '⭐', ar: 'الرسايل المفضلة', en: 'Bookmarked messages', run: MX.openBookmarks });

  /* ===== export chat ===== */
  function collect() {
    var out = [], day = '';
    MX.$$('[role=log] ol > li').forEach(function (li) {
      if (!li.id) { var d = li.textContent.trim(); if (d) day = d; return; }
      var i = info(li); out.push({ day: day, from: i.mine ? T('أنا', 'Me') : MX.chatName(), time: i.time, timeTxt: i.timeTxt, text: i.text || i.attach });
    });
    return out;
  }
  MX.openExport = function () {
    if (!MX.$('[role=log]')) return MX.toast(T('افتح محادثة الأول', 'Open a chat first'));
    var rows = collect(), name = (MX.chatName() || 'chat').replace(/[^\w\u0600-\u06FF]+/g, '_');
    var esc = function (s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    var txt = function () { var d = ''; return rows.map(function (r) { var hd = r.day !== d ? '\n== ' + r.day + ' ==\n' : ''; d = r.day; return hd + '[' + r.timeTxt + '] ' + r.from + ': ' + r.text; }).join('\n'); };
    var html = function () { return '<!doctype html><meta charset=utf-8><title>' + esc(MX.chatName()) + '</title><style>body{font-family:system-ui,Tahoma;max-width:640px;margin:20px auto;background:#111;color:#eee}.m{margin:6px 0;padding:8px 12px;border-radius:12px;background:#222;white-space:pre-wrap}.me{background:#3a3220;margin-inline-start:60px}.t{font-size:11px;opacity:.6}</style><h2>' + esc(MX.chatName()) + '</h2>' + rows.map(function (r) { return '<div class="m' + (r.from === T('أنا', 'Me') ? ' me' : '') + '"><div>' + esc(r.text) + '</div><div class="t">' + esc(r.from + ' · ' + r.day + ' ' + r.timeTxt) + '</div></div>'; }).join('') + '</div>'; };
    MX.modal(T('تصدير المحادثة', 'Export chat'), h('div', { class: 'mx-col' },
      h('div', { class: 'mx-lbl' }, T('بيصدّر الرسايل المحمّلة على الشاشة (' + rows.length + ' رسالة). اسحب لفوق عشان تحمّل أقدم لو عايز.', 'Exports the messages loaded on screen (' + rows.length + '). Scroll up first to load older ones.')),
      h('div', { class: 'mx-row' },
        MX.btn('TXT', function () { MX.download(new Blob([txt()], { type: 'text/plain' }), name + '.txt'); }),
        MX.btn('HTML', function () { MX.download(new Blob([html()], { type: 'text/html' }), name + '.html'); }),
        MX.btn('JSON', function () { MX.download(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }), name + '.json'); }),
        MX.btn(T('نسخ كنص', 'Copy as text'), function () { copyText(txt()); }),
        MX.btn(T('طباعة', 'Print'), function () { var w = window.open('', '_blank'); if (w) { w.document.write(html()); w.document.close(); w.focus(); w.print(); } }))));
  };
  MX.addTool({ id: 'export', group: 'chat', icon: '📤', ar: 'تصدير المحادثة', en: 'Export chat', run: MX.openExport });

  /* ===== snippets (quick replies) ===== */
  MX.openSnippets = function () {
    var list = h('div', { class: 'mx-col' }), k = h('input', { class: 'mx-in', placeholder: T('الاسم المختصر (مثلاً: شكرا)', 'Short name (e.g. thanks)'), maxlength: 20 }), v = h('textarea', { class: 'mx-in', rows: 2, placeholder: T('النص الكامل ({date} {time} {chat} متاحة)', 'Full text ({date} {time} {chat} available)') });
    function render() {
      list.replaceChildren(); var l = MX.get('snippets', []);
      if (!l.length) list.append(h('div', { class: 'mx-lbl' }, T('مفيش ردود جاهزة لسه. اكتب اسم ونص واضغط إضافة. بعدها اكتب /الاسم + مسافة في الشات.', 'No snippets yet. Add one, then type /name + space in the chat.')));
      l.forEach(function (s, i) { list.append(h('div', { class: 'mx-bm' }, h('b', null, '/' + s.k), h('div', { dir: 'auto' }, s.v), h('div', { class: 'mx-row' }, MX.btn(T('أدخل', 'Insert'), function () { MX.insert(MX.vars(s.v)); }, 'sm'), MX.btn(T('حذف', 'Delete'), function () { var a = MX.get('snippets', []); a.splice(i, 1); MX.set('snippets', a); render(); }, 'sm')))); });
    }
    var add = MX.btn(T('إضافة', 'Add'), function () { var key = k.value.trim().replace(/^\//, '').replace(/\s+/g, '_'), val = v.value; if (!key || !val.trim()) return MX.toast(T('اكتب الاسم والنص', 'Enter name and text')); var a = MX.get('snippets', []).filter(function (x) { return x.k !== key; }); a.unshift({ k: key, v: val }); MX.set('snippets', a); k.value = v.value = ''; render(); }, 'pri');
    MX.modal(T('ردود جاهزة', 'Quick replies'), h('div', { class: 'mx-col' }, k, v, add, list)); render();
  };
  MX.addTool({ id: 'snippets', group: 'chat', icon: '⚡', ar: 'ردود جاهزة', en: 'Quick replies', run: MX.openSnippets });
  MX.cmdHooks.push(function (s, ls) { return MX.get('snippets', []).filter(function (x) { return ls && (x.k.toLowerCase().indexOf(ls) > -1); }).slice(0, 5).map(function (x) { return { icon: '⚡', label: '/' + x.k + ' · ' + x.v.slice(0, 40), run: function () { MX.insert(MX.vars(x.v)); } }; }); });

  /* ===== text styles ===== */
  function mapChars(s, up, lo, dg) { return Array.from(s).map(function (c) { var n = c.codePointAt(0); if (n >= 65 && n <= 90 && up) return String.fromCodePoint(up + n - 65); if (n >= 97 && n <= 122 && lo) return String.fromCodePoint(lo + n - 97); if (n >= 48 && n <= 57 && dg) return String.fromCodePoint(dg + n - 48); return c; }).join(''); }
  var FLIP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙', ',': "'" };
  var SC = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  var STYLES = [
    [T('عريض', 'Bold'), function (s) { return mapChars(s, 0x1D400, 0x1D41A, 0x1D7CE); }],
    [T('مائل', 'Italic'), function (s) { return mapChars(s, 0x1D434, 0x1D44E, 0); }],
    [T('عريض مائل', 'Bold italic'), function (s) { return mapChars(s, 0x1D468, 0x1D482, 0); }],
    [T('خط يد', 'Script'), function (s) { return mapChars(s, 0x1D4D0, 0x1D4EA, 0); }],
    [T('مزدوج', 'Double-struck'), function (s) { return mapChars(s, 0x1D538, 0x1D552, 0x1D7D8); }],
    [T('آلة كاتبة', 'Monospace'), function (s) { return mapChars(s, 0x1D670, 0x1D68A, 0x1D7F6); }],
    [T('دوائر', 'Circled'), function (s) { return mapChars(s, 0x24B6, 0x24D0, 0).replace(/[1-9]/g, function (d) { return String.fromCodePoint(0x2460 + (+d) - 1); }); }],
    [T('كابس صغيرة', 'Small caps'), function (s) { return Array.from(s.toLowerCase()).map(function (c) { return SC[c] || c; }).join(''); }],
    [T('مشطوب', 'Strikethrough'), function (s) { return Array.from(s).map(function (c) { return c === ' ' ? c : c + '\u0336'; }).join(''); }],
    [T('تحته خط', 'Underline'), function (s) { return Array.from(s).map(function (c) { return c === ' ' ? c : c + '\u0332'; }).join(''); }],
    [T('مقلوب', 'Upside down'), function (s) { return Array.from(s.toLowerCase()).reverse().map(function (c) { return FLIP[c] || c; }).join(''); }],
    [T('معكوس', 'Reversed'), function (s) { return Array.from(s).reverse().join(''); }],
    [T('متباعد', 'Spaced'), function (s) { return Array.from(s).join(' '); }],
    [T('تطويل عربي (كشيدة)', 'Arabic kashida'), function (s) { return s.replace(/([\u0628\u062A\u062B\u062C\u062D\u062E\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u064A\u0626])(?=[\u0621-\u064A])/g, '$1\u0640\u0640'); }]
  ];
  MX.textStyles = STYLES;
  MX.openStyles = function () {
    var ta = MX.composer(); var inp = h('textarea', { class: 'mx-in', rows: 2, placeholder: T('اكتب النص هنا', 'Type text here') }); inp.value = ta ? ta.value : '';
    var out = h('div', { class: 'mx-col' });
    function render() { out.replaceChildren(); var s = inp.value || T('مرحبا Hello', 'Hello 123'); STYLES.forEach(function (st) { var r = st[1](s); out.append(h('div', { class: 'mx-bm' }, h('div', { class: 'mx-lbl' }, st[0]), h('div', { dir: 'auto', style: 'font-size:16px;word-break:break-word' }, r), h('div', { class: 'mx-row' }, MX.btn(T('أدخل في الشات', 'Insert in chat'), function () { if (ta && ta.value === inp.value) MX.setText(r, r.length); else MX.insert(r); }, 'sm'), MX.btn(T('نسخ', 'Copy'), function () { copyText(r); }, 'sm')))); }); }
    inp.addEventListener('input', render); MX.modal(T('أنماط الكتابة', 'Text styles'), h('div', { class: 'mx-col' }, inp, out)); render();
  };
  MX.addTool({ id: 'styles', group: 'tools', icon: '🔤', ar: 'أنماط الكتابة', en: 'Text styles', run: MX.openStyles });

  MX.css([
    '::highlight(mx-find){background:#ffd54a88;color:inherit}',
    '::highlight(mx-find-cur){background:#ff9800;color:#000}',
    '.mx-sbar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483200;display:flex;align-items:center;gap:6px;background:var(--popover,#222);border:1px solid var(--border,#444);border-radius:999px;padding:6px 10px;box-shadow:0 8px 28px #0008;width:min(440px,94vw)}',
    '.mx-tb{position:fixed;z-index:2147483100;display:flex;gap:2px;background:var(--popover,#222);border:1px solid var(--border,#444);border-radius:999px;padding:2px 4px;box-shadow:0 4px 16px #0007}',
    '.mx-tb button{background:none;border:0;cursor:pointer;font-size:14px;padding:3px 7px;border-radius:999px;color:inherit}.mx-tb button:hover{background:var(--accent,#333)}',
    '.mx-pick [data-message-bubble]{outline:2px dashed var(--primary,#d4a84b);cursor:pointer}',
    '.mx-pickbar{position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:2147483300;background:var(--popover,#222);border:1px solid var(--primary,#d4a84b);border-radius:999px;padding:8px 14px;display:flex;gap:10px;align-items:center;font-size:13px}',
    '.mx-quote{background:var(--muted,#2a2926);border-inline-start:3px solid var(--primary,#d4a84b);padding:10px 12px;border-radius:10px;max-height:30dvh;overflow:auto;white-space:pre-wrap;word-break:break-word}',
    '.mx-bm{background:var(--muted,#2a2926);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}'
  ].join('\n'));

  MX.feature('chat.search', 'بحث داخل المحادثة (Ctrl+F) بتظليل النتايج والتنقل بينها', 'In-chat search (Ctrl+F) with highlighted matches and next/prev');
  MX.feature('msg.hover', 'شريط أدوات يظهر فوق الرسالة (قراءة صوتية، نسخ، مفضلة، المزيد)', 'Hover toolbar on messages (read aloud, copy, bookmark, more)');
  MX.feature('msg.sheet', 'أدوات الرسالة: نسخ، قراءة صوتية، ترجمة، اقتباس، استخراج الروابط والأرقام، إحصائيات الرسالة', 'Message tools: copy, read aloud, translate, quote, extract links/numbers, stats');
  MX.feature('msg.pick', 'وضع "اختار رسالة" مناسب للموبايل', 'Pick-a-message mode for touch screens');
  MX.feature('msg.tts', 'قراءة الرسايل بصوت (عربي أو إنجليزي تلقائي)', 'Read messages aloud (auto Arabic/English)');
  MX.feature('msg.bookmarks', 'مفضلة الرسايل مع بحث وتصدير', 'Bookmarked messages with search and export');
  MX.feature('chat.export', 'تصدير المحادثة TXT / HTML / JSON / نسخ / طباعة', 'Export chat as TXT / HTML / JSON / copy / print');
  MX.feature('snippets.vars', 'متغيرات في الردود الجاهزة: {date} {time} {day} {hijri} {chat} بتتبدل وقت الكتابة', 'Variables in quick replies: {date} {time} {day} {hijri} {chat} are filled in when used');
  MX.feature('snippets', 'ردود جاهزة: احفظ نص واكتب /اسم + مسافة لتوسيعه', 'Quick replies: save text, type /name + space to expand');
  MX.feature('text.styles', '14 نمط كتابة (عريض، مائل، مشطوب، مقلوب، دوائر، كشيدة عربي…)', '14 text styles (bold, italic, strike, flipped, circled, Arabic kashida…)');
});
window.__mx && window.__mx.module('privacy', function (MX) {
  var h = MX.h, T = MX.T;
  MX.css([
    '.mx-lock{position:fixed;inset:0;z-index:2147483640;background:var(--background,#111);color:var(--foreground,#eee);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:inherit;padding:20px;text-align:center}',
    '.mx-lock .pin{display:flex;gap:10px;direction:ltr}.mx-lock .pin i{width:14px;height:14px;border-radius:50%;border:2px solid var(--primary,#d4a84b)}.mx-lock .pin i.f{background:var(--primary,#d4a84b)}',
    '.mx-pad{display:grid;grid-template-columns:repeat(3,64px);gap:10px;direction:ltr}.mx-pad button{height:56px;border-radius:50%;border:1px solid var(--border,#444);background:var(--secondary,#2a2a2a);color:inherit;font-size:20px;cursor:pointer}',
    '.mx-pad button:active{filter:brightness(1.5)}',
    '.mx-shake{animation:mxsh .3s}@keyframes mxsh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}',
    'html.mx-blur [data-message-bubble] .chat-message-text,html.mx-blur [data-message-bubble] img,html.mx-blur [data-message-bubble] video{filter:blur(7px);transition:filter .2s}',
    'html.mx-blur [data-message-bubble]:hover .chat-message-text,html.mx-blur [data-message-bubble]:hover img,html.mx-blur [data-message-bubble]:hover video,html.mx-blur [data-message-bubble]:active .chat-message-text{filter:none}',
    'html.mx-blur main header img,html.mx-blur nav img,html.mx-blur aside img{filter:blur(6px)}',
    '.mx-panic{position:fixed;inset:0;z-index:2147483645;background:#fff;color:#999;display:flex;align-items:center;justify-content:center;font:14px sans-serif;cursor:default}'
  ].join('\n'));

  function sha(s) {
    var enc = new TextEncoder().encode('mx-salt:' + s);
    return crypto.subtle.digest('SHA-256', enc).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  var lockEl = null, last = Date.now();
  function pad(onDigits, len, title, sub, onCancel) {
    var val = '', dots = h('div', { class: 'pin' });
    var msg = h('div', { class: 'mx-lbl' }, sub || '');
    function draw() { dots.innerHTML = ''; for (var i = 0; i < len; i++) dots.appendChild(h('i', { class: i < val.length ? 'f' : '' })); }
    function press(d) {
      if (d === 'x') val = val.slice(0, -1); else if (val.length < len) val += d;
      draw();
      if (val.length === len) { var v = val; val = ''; Promise.resolve(onDigits(v, function (err) { msg.textContent = err || ''; dots.classList.add('mx-shake'); setTimeout(function () { dots.classList.remove('mx-shake'); draw(); }, 320); })); setTimeout(draw, 50); }
    }
    var keys = ['1','2','3','4','5','6','7','8','9', onCancel ? 'c' : '', '0', 'x'];
    var g = h('div', { class: 'mx-pad' }, keys.map(function (k) {
      if (!k) return h('span');
      return h('button', { type: 'button', 'aria-label': k === 'x' ? T('مسح', 'Delete') : k === 'c' ? T('إلغاء', 'Cancel') : k, onclick: function () { if (k === 'c') onCancel(); else press(k); } }, k === 'x' ? '⌫' : k === 'c' ? '✕' : k);
    }));
    draw();
    var box = h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:14px' }, h('div', { style: 'font-size:34px' }, '🔒'), h('b', null, title), dots, msg, g);
    box._press = press;
    return box;
  }
  function lockNow() {
    var cfg = MX.get('lock', null);
    if (!cfg || !cfg.hash) { MX.toast(T('فعّل قفل التطبيق الأول', 'Set up the app lock first')); return setupLock(); }
    if (lockEl) return;
    lockEl = h('div', { class: 'mx-lock', role: 'dialog', 'aria-label': T('التطبيق مقفول', 'App locked') });
    var box = pad(function (v, bad) {
      return sha(v).then(function (hh) {
        if (hh === cfg.hash) { lockEl.remove(); lockEl = null; last = Date.now(); } else bad(T('الرمز غلط', 'Wrong PIN'));
      });
    }, cfg.len || 4, T('التطبيق مقفول', 'App locked'), T('اكتب الرمز', 'Enter your PIN'));
    lockEl.appendChild(box); lockEl._box = box;
    document.body.appendChild(lockEl);
  }
  MX.lockNow = lockNow;
  function setupLock() {
    var cfg = MX.get('lock', null), body = h('div', { class: 'mx-card-b' });
    var m = MX.modal(T('قفل التطبيق', 'App lock'), body);
    function render() {
      cfg = MX.get('lock', null); body.innerHTML = '';
      body.append(h('div', { class: 'mx-lbl' }, T('قفل بالرمز على الجهاز ده فقط. ده بيحجب الشاشة من اللي حواليك، مش تشفير للبيانات.', 'PIN lock on this device only. It hides the screen from people nearby; it is not data encryption.')));
      if (cfg && cfg.hash) {
        var sel = h('select', { class: 'mx-in' }, [0, 1, 2, 5, 15, 30].map(function (n) { return h('option', { value: n, selected: (cfg.auto || 0) === n }, n ? T('قفل تلقائي بعد ' + n + ' دقيقة', 'Auto-lock after ' + n + ' min') : T('بدون قفل تلقائي', 'No auto-lock')); }));
        sel.onchange = function () { cfg.auto = +sel.value; MX.set('lock', cfg); MX.toast(T('اتحفظ', 'Saved')); };
        var cb = h('input', { type: 'checkbox', checked: !!cfg.hide }); cb.onchange = function () { cfg.hide = cb.checked; MX.set('lock', cfg); };
        body.append(sel, h('label', { class: 'mx-row' }, cb, T('اقفل لما أغيّر التبويب', 'Lock when I switch tabs')),
          h('div', { class: 'mx-row' }, MX.btn(T('اقفل دلوقتي', 'Lock now'), function () { m.close(); setTimeout(lockNow, 50); }, 'pri'), MX.btn(T('غيّر الرمز', 'Change PIN'), function () { ask(); }), MX.btn(T('احذف القفل', 'Remove lock'), function () { MX.set('lock', null); MX.toast(T('اتشال القفل', 'Lock removed')); render(); })));
      } else body.append(MX.btn(T('اعمل رمز', 'Set a PIN'), function () { ask(); }, 'pri'));
    }
    function ask() {
      var first = null; body.innerHTML = '';
      var pb;
      function mk(title, fn) { if (pb) pb.remove(); pb = pad(fn, 4, title, T('4 أرقام', '4 digits'), render); body.appendChild(pb); }
      mk(T('اكتب رمز جديد', 'Enter a new PIN'), function (v) { first = v; mk(T('أعد كتابة الرمز', 'Repeat the PIN'), function (v2, bad) {
        if (v2 !== first) { bad(T('مش متطابق', 'No match')); return; }
        return sha(v2).then(function (hh) { var old = MX.get('lock', {}) || {}; MX.set('lock', { hash: hh, len: 4, auto: old.auto || 0, hide: old.hide || false }); MX.toast(T('القفل اتفعّل', 'Lock enabled')); render(); });
      }); });
    }
    render();
  }
  MX.addTool({ id: 'lock', group: 'privacy', icon: '🔒', ar: 'قفل التطبيق بالرمز', en: 'App lock (PIN)', run: setupLock });
  MX.addTool({ id: 'locknow', group: 'privacy', icon: '🔐', ar: 'اقفل التطبيق دلوقتي', en: 'Lock now', run: lockNow });
  var lk = MX.get('lock', null);
  if (lk && lk.hash) lockNow();
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { last = Date.now(); }, true); });
  setInterval(function () { var c = MX.get('lock', null); if (c && c.hash && c.auto && !lockEl && Date.now() - last > c.auto * 60000) lockNow(); }, 10000);
  document.addEventListener('visibilitychange', function () { var c = MX.get('lock', null); if (document.hidden && c && c.hash && c.hide && !lockEl) lockNow(); });
  MX.feature('lock', 'قفل التطبيق بـ PIN (SHA-256) + قفل تلقائي + قفل عند تغيير التبويب', 'PIN app lock (SHA-256) with auto-lock and lock on tab switch');

  /* blur mode */
  function setBlur(on) { document.documentElement.classList.toggle('mx-blur', on); MX.set('blur', on); }
  if (MX.get('blur', false)) setBlur(true);
  MX.addTool({ id: 'blur', group: 'privacy', icon: '🫥', ar: 'وضع التمويه (يخفي الرسايل لحد ما تلمسها)', en: 'Blur mode (hides messages until you hover/tap)', run: function () { var on = !MX.get('blur', false); setBlur(on); MX.toast(on ? T('التمويه شغال', 'Blur on') : T('التمويه مقفول', 'Blur off')); } });
  MX.feature('blur', 'وضع التمويه للرسايل والصور', 'Blur mode for messages and pictures');

  /* panic hide */
  var oldTitle = null, panicEl = null;
  function panic() {
    if (panicEl) return;
    oldTitle = document.title; document.title = 'New Tab';
    var taps = 0;
    panicEl = h('div', { class: 'mx-panic', onclick: function () { taps++; setTimeout(function () { taps = 0; }, 1200); if (taps >= 3) unpanic(); } }, '');
    document.body.appendChild(panicEl);
    MX.toast(T('اضغط 3 مرات على الشاشة للرجوع', 'Tap the screen 3 times to go back'), 2600);
  }
  function unpanic() { if (panicEl) { panicEl.remove(); panicEl = null; document.title = oldTitle || document.title; } }
  MX.panic = panic;
  MX.addTool({ id: 'panic', group: 'privacy', icon: '🙈', ar: 'إخفاء فوري (شاشة بيضاء)', en: 'Panic hide (blank screen)', run: panic });
  document.addEventListener('keydown', function (e) { if (e.altKey && (e.key === 'h' || e.key === 'H' || e.key === 'ا')) { e.preventDefault(); panicEl ? unpanic() : panic(); } });
  MX.feature('panic', 'إخفاء فوري بشاشة بيضاء (زرار أو Alt+H على الكمبيوتر)', 'Panic hide blank screen (button, or Alt+H on desktop)');
});
window.__mx && window.__mx.module('prod', function (MX) {
  var h = MX.h, T = MX.T;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var beepCtx = null;
  function beep(n) {
    try {
      beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
      for (var i = 0; i < (n || 3); i++) {
        var o = beepCtx.createOscillator(), g = beepCtx.createGain(); o.connect(g); g.connect(beepCtx.destination);
        o.frequency.value = 880; g.gain.value = 0.15; o.start(beepCtx.currentTime + i * 0.35); o.stop(beepCtx.currentTime + i * 0.35 + 0.2);
      }
    } catch (e) {}
  }
  function notify(title, body) {
    MX.toast('🔔 ' + title + (body ? ': ' + body : ''), 5000); beep(3);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body: body || '' }); } catch (e) {}
  }
  MX.notify = notify;

  /* ---------- notes ---------- */
  function notes() {
    var body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('ملاحظاتي', 'My notes'), body, { wide: true });
    var q = '';
    function render(editId) {
      var list = MX.get('notes', []); body.innerHTML = '';
      if (editId) {
        var n = list.filter(function (x) { return x.id === editId; })[0] || { id: uid(), t: '', b: '' };
        var ti = h('input', { class: 'mx-in', placeholder: T('العنوان', 'Title'), value: n.t }), bo = h('textarea', { class: 'mx-in', rows: 9, placeholder: T('اكتب ملاحظتك…', 'Write your note…') }); bo.value = n.b;
        body.append(ti, bo, h('div', { class: 'mx-row' },
          MX.btn(T('حفظ', 'Save'), function () {
            if (!ti.value.trim() && !bo.value.trim()) return render();
            n.t = ti.value.trim(); n.b = bo.value; n.at = Date.now();
            var l = MX.get('notes', []).filter(function (x) { return x.id !== n.id; }); l.unshift(n); MX.set('notes', l); MX.toast(T('اتحفظت', 'Saved')); render();
          }, 'pri'),
          MX.btn(T('حطها في الرسالة', 'Put in message'), function () { if (MX.insert(bo.value)) m.close(); }),
          MX.btn(T('رجوع', 'Back'), function () { render(); })));
        return;
      }
      var s = h('input', { class: 'mx-in', placeholder: T('ابحث في الملاحظات', 'Search notes'), value: q, oninput: function (e) { q = e.target.value; drawList(); } });
      var lw = h('div', { class: 'mx-grid' });
      function drawList() {
        lw.innerHTML = ''; var f = list.filter(function (x) { return (x.t + ' ' + x.b).toLowerCase().indexOf(q.toLowerCase()) > -1; });
        if (!f.length) lw.append(h('div', { class: 'mx-lbl' }, T('مفيش ملاحظات', 'No notes')));
        f.forEach(function (x) {
          lw.append(h('div', { class: 'mx-row', style: 'justify-content:space-between;border:1px solid var(--border,#444);border-radius:12px;padding:8px 10px' },
            h('div', { style: 'min-width:0;flex:1;cursor:pointer', onclick: function () { render(x.id); } }, h('b', null, x.t || T('(بدون عنوان)', '(untitled)')), h('div', { class: 'mx-lbl', style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, x.b.slice(0, 80))),
            MX.btn('🗑', function () { MX.set('notes', MX.get('notes', []).filter(function (y) { return y.id !== x.id; })); render(); }, 'sm')));
        });
      }
      body.append(h('div', { class: 'mx-row' }, s, MX.btn(T('+ ملاحظة', '+ Note'), function () { render('new'); }, 'pri')), lw); drawList();
    }
    render();
  }
  MX.addTool({ id: 'notes', group: 'prod', icon: '📝', ar: 'ملاحظاتي', en: 'My notes', run: notes });
  MX.feature('notes', 'ملاحظات شخصية مع بحث وإرسال محتواها للرسالة', 'Personal notes with search and insert into message');

  /* ---------- todo ---------- */
  function todo() {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('المهام', 'To-do list'), body);
    function render() {
      var list = MX.get('todos', []); body.innerHTML = '';
      var inp = h('input', { class: 'mx-in', style: 'flex:1', placeholder: T('مهمة جديدة…', 'New task…') });
      function add() { var v = inp.value.trim(); if (!v) return; list.push({ id: uid(), t: v, d: false }); MX.set('todos', list); render(); }
      inp.onkeydown = function (e) { if (e.key === 'Enter') add(); };
      body.append(h('div', { class: 'mx-row' }, inp, MX.btn(T('إضافة', 'Add'), add, 'pri')));
      var done = list.filter(function (x) { return x.d; }).length;
      body.append(h('div', { class: 'mx-lbl' }, T('خلصت ' + done + ' من ' + list.length, done + ' of ' + list.length + ' done')));
      list.forEach(function (x) {
        var cb = h('input', { type: 'checkbox', checked: x.d }); cb.onchange = function () { x.d = cb.checked; MX.set('todos', list); render(); };
        body.append(h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('label', { class: 'mx-row', style: 'flex:1;' + (x.d ? 'text-decoration:line-through;opacity:.55' : '') }, cb, x.t),
          MX.btn('✕', function () { MX.set('todos', list.filter(function (y) { return y.id !== x.id; })); render(); }, 'sm')));
      });
      if (done) body.append(MX.btn(T('امسح اللي خلص', 'Clear completed'), function () { MX.set('todos', list.filter(function (y) { return !y.d; })); render(); }));
    }
    render();
  }
  MX.addTool({ id: 'todo', group: 'prod', icon: '✅', ar: 'قائمة المهام', en: 'To-do list', run: todo });
  MX.feature('todo', 'قائمة مهام بعدّاد الإنجاز', 'To-do list with progress count');

  /* ---------- reminders ---------- */
  function reminders() {
    var body = h('div', { class: 'mx-card-b' }); MX.modal(T('التذكيرات', 'Reminders'), body);
    function render() {
      var list = MX.get('rem', []).sort(function (a, b) { return a.at - b.at; }); body.innerHTML = '';
      var txt = h('input', { class: 'mx-in', placeholder: T('فكّرني بـ…', 'Remind me to…') });
      var mins = h('input', { class: 'mx-in', type: 'number', min: 1, value: 10, style: 'width:80px' });
      var when = h('input', { class: 'mx-in', type: 'datetime-local' });
      body.append(txt,
        h('div', { class: 'mx-row' }, h('span', { class: 'mx-lbl' }, T('بعد', 'In')), mins, h('span', { class: 'mx-lbl' }, T('دقيقة', 'min')), MX.btn(T('أضف', 'Add'), function () {
          if (!txt.value.trim()) return MX.toast(T('اكتب التذكير', 'Write the reminder'));
          var n = Math.max(1, +mins.value || 1); add(txt.value.trim(), Date.now() + n * 60000);
        }, 'pri')),
        h('div', { class: 'mx-row' }, h('span', { class: 'mx-lbl' }, T('أو وقت محدد', 'Or at')), when, MX.btn(T('أضف', 'Add'), function () {
          if (!txt.value.trim() || !when.value) return MX.toast(T('اكتب التذكير والوقت', 'Add text and time'));
          var t = new Date(when.value).getTime(); if (t < Date.now()) return MX.toast(T('الوقت فات', 'That time has passed')); add(txt.value.trim(), t);
        })),
        MX.btn(T('اسمح بإشعارات المتصفح', 'Allow browser notifications'), function () { if ('Notification' in window) Notification.requestPermission().then(function (p) { MX.toast(p === 'granted' ? T('تمام', 'Allowed') : T('مش مسموح', 'Not allowed')); }); else MX.toast(T('المتصفح مش بيدعم', 'Not supported')); }, 'sm'),
        h('div', { class: 'mx-lbl' }, T('التذكير بيشتغل والتطبيق مفتوح.', 'Reminders fire while the app is open.')));
      if (!list.length) body.append(h('div', { class: 'mx-lbl' }, T('مفيش تذكيرات', 'No reminders')));
      list.forEach(function (r) { body.append(h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, '⏰ ' + new Date(r.at).toLocaleString() + ' · ' + r.t), MX.btn('✕', function () { MX.set('rem', MX.get('rem', []).filter(function (y) { return y.id !== r.id; })); render(); }, 'sm'))); });
    }
    function add(t, at) { var l = MX.get('rem', []); l.push({ id: uid(), t: t, at: at }); MX.set('rem', l); MX.toast(T('اتضاف التذكير', 'Reminder added')); render(); }
    render();
  }
  function tick() {
    var l = MX.get('rem', []), now = Date.now(), due = l.filter(function (r) { return r.at <= now; });
    if (!due.length) return;
    MX.set('rem', l.filter(function (r) { return r.at > now; }));
    due.forEach(function (r) { notify(T('تذكير', 'Reminder'), r.t); });
  }
  MX._tick = tick; setInterval(tick, 5000); setTimeout(tick, 1500);
  MX.addTool({ id: 'rem', group: 'prod', icon: '⏰', ar: 'تذكيرات', en: 'Reminders', run: reminders });
  MX.feature('reminders', 'تذكيرات بعد مدة أو في وقت محدد (إشعار + صوت)', 'Reminders after a delay or at a set time (notification + sound)');

  /* ---------- timer / stopwatch / pomodoro ---------- */
  var timer = { mode: 'timer', end: 0, left: 0, run: false, sw: 0, swStart: 0, label: '' };
  function fmt(ms) { var s = Math.max(0, Math.round(ms / 1000)), hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60; return (hh ? hh + ':' : '') + ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2); }
  var chip = null;
  function updChip() {
    var active = timer.run && timer.mode !== 'sw';
    if (!active) { if (chip) { chip.remove(); chip = null; } return; }
    if (!chip) { chip = h('button', { type: 'button', class: 'mx-chip', title: T('المؤقت', 'Timer'), onclick: clocks }); document.body.appendChild(chip); }
    chip.textContent = '⏱ ' + fmt(timer.end - Date.now());
  }
  MX.css('.mx-chip{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483000;background:var(--primary,#d4a84b);color:var(--primary-foreground,#111);border:0;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 2px 10px #0006}');
  setInterval(function () {
    if (timer.run && timer.mode !== 'sw' && Date.now() >= timer.end) { timer.run = false; notify(timer.label || T('انتهى الوقت', 'Time is up'), ''); if (timer.mode === 'pomo') { timer.pomoNext = !timer.pomoNext; } }
    updChip();
  }, 500);
  function clocks() {
    var body = h('div', { class: 'mx-card-b' }), disp = h('div', { style: 'font-size:44px;text-align:center;font-variant-numeric:tabular-nums;direction:ltr' }, '00:00'), iv;
    var m = MX.modal(T('مؤقت وساعة إيقاف', 'Timer & stopwatch'), body, { onclose: function () { clearInterval(iv); } });
    function paint() {
      if (timer.mode === 'sw') disp.textContent = fmt(timer.run ? Date.now() - timer.swStart + timer.sw : timer.sw);
      else disp.textContent = fmt(timer.run ? timer.end - Date.now() : timer.left);
    }
    iv = setInterval(paint, 250);
    function render() {
      body.innerHTML = '';
      var tabs = h('div', { class: 'mx-row' }, [['timer', T('مؤقت', 'Timer')], ['sw', T('ساعة إيقاف', 'Stopwatch')], ['pomo', T('بومودورو', 'Pomodoro')]].map(function (x) {
        return MX.btn(x[1], function () { if (timer.run) return MX.toast(T('أوقف الحالي الأول', 'Stop the current one first')); timer.mode = x[0]; if (x[0] === 'pomo') timer.left = (timer.pomoNext ? 5 : 25) * 60000; render(); }, timer.mode === x[0] ? 'on' : '');
      }));
      body.append(tabs, disp);
      if (timer.mode === 'timer') {
        var mn = h('input', { class: 'mx-in', type: 'number', min: 1, value: Math.max(1, Math.round((timer.left || 300000) / 60000)), style: 'width:90px' });
        body.append(h('div', { class: 'mx-row' }, [1, 5, 10, 15, 30].map(function (n) { return MX.btn(n + 'm', function () { if (!timer.run) { timer.left = n * 60000; mn.value = n; paint(); } }, 'sm'); }), mn, h('span', { class: 'mx-lbl' }, T('دقيقة', 'min'))));
        body.append(h('div', { class: 'mx-row' }, MX.btn(timer.run ? T('إيقاف', 'Stop') : T('ابدأ', 'Start'), function () {
          if (timer.run) { timer.left = timer.end - Date.now(); timer.run = false; } else { if (!timer.left || timer.left < 1000) timer.left = Math.max(1, +mn.value || 1) * 60000; timer.end = Date.now() + timer.left; timer.run = true; timer.label = T('انتهى المؤقت', 'Timer finished'); }
          render(); }, 'pri'), MX.btn(T('صفّر', 'Reset'), function () { timer.run = false; timer.left = 0; render(); })));
        if (!timer.run && !timer.left) timer.left = +mn.value * 60000;
      } else if (timer.mode === 'pomo') {
        body.append(h('div', { class: 'mx-lbl' }, timer.pomoNext ? T('وقت الراحة (5 دقايق)', 'Break (5 min)') : T('وقت التركيز (25 دقيقة)', 'Focus (25 min)')));
        body.append(h('div', { class: 'mx-row' }, MX.btn(timer.run ? T('إيقاف', 'Stop') : T('ابدأ', 'Start'), function () {
          if (timer.run) { timer.left = timer.end - Date.now(); timer.run = false; } else { if (!timer.left || timer.left < 1000) timer.left = (timer.pomoNext ? 5 : 25) * 60000; timer.end = Date.now() + timer.left; timer.run = true; timer.label = timer.pomoNext ? T('الراحة خلصت، ارجع اشتغل', 'Break over, back to work') : T('جلسة التركيز خلصت، خد راحة', 'Focus done, take a break'); }
          render(); }, 'pri'), MX.btn(T('صفّر', 'Reset'), function () { timer.run = false; timer.pomoNext = false; timer.left = 25 * 60000; render(); })));
      } else {
        body.append(h('div', { class: 'mx-row' }, MX.btn(timer.run ? T('إيقاف', 'Stop') : T('ابدأ', 'Start'), function () {
          if (timer.run) { timer.sw += Date.now() - timer.swStart; timer.run = false; } else { timer.swStart = Date.now(); timer.run = true; } render(); }, 'pri'),
          MX.btn(T('صفّر', 'Reset'), function () { timer.run = false; timer.sw = 0; render(); })));
      }
      paint();
    }
    render();
  }
});
window.__mx && window.__mx.module('look', function (MX) {
  var h = MX.h, T = MX.T;
  var sty = h('style', { 'data-mx': 'look' }); document.head.appendChild(sty);
  var DEF = { fs: 0, rad: 0, gap: 0, font: '', bidi: false, motion: false, accent: '', bg: '', bgimg: '' };
  function cfg() { var c = MX.get('look', {}); var o = {}; for (var k in DEF) o[k] = c[k] === undefined ? DEF[k] : c[k]; return o; }
  function save(c) { MX.set('look', c); apply(); }
  function FONTS() { return { '': T('الافتراضي', 'Default'), 'Georgia,serif': 'Serif', 'ui-monospace,Menlo,Consolas,monospace': 'Mono', 'Tahoma,Arial,sans-serif': 'Tahoma', 'Trebuchet MS,sans-serif': 'Trebuchet', 'Comic Sans MS,cursive': 'Casual' }; }
  function BGS() { return [['', T('الأصلية', 'Original')], ['#0b141a', T('داكن', 'Dark')], ['#101820', T('أزرق ليلي', 'Night blue')], ['#1a1410', T('بني', 'Brown')], ['#0f1a14', T('أخضر غامق', 'Deep green')], ['linear-gradient(160deg,#1a1033,#0b1d3a)', T('بنفسجي/أزرق', 'Violet/blue')], ['linear-gradient(160deg,#2b1200,#3a0b1d)', T('غروب', 'Sunset')], ['#f4efe6', T('فاتح', 'Light')], ['#e7f0ea', T('أخضر فاتح', 'Light green')]]; }
  function apply() {
    var c = cfg(), css = [], root = document.documentElement;
    if (c.fs) css.push('[data-message-bubble] .chat-message-text{font-size:' + c.fs + 'px!important;line-height:1.5!important}');
    if (c.rad) css.push('[data-message-bubble]{border-radius:' + c.rad + 'px!important}');
    if (c.gap) css.push('[role=log] ol>li[id^=message-]{padding-block:' + c.gap + 'px!important}');
    if (c.font) css.push('[data-message-bubble] .chat-message-text,.chat-composer textarea{font-family:' + c.font + '!important}');
    if (c.bidi) css.push('[data-message-bubble] .chat-message-text{unicode-bidi:plaintext;text-align:start}');
    if (c.motion) css.push('*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}');
    sty.textContent = css.join('\n');
    if (c.accent) { root.style.setProperty('--primary', c.accent); root.style.setProperty('--ring', c.accent); } else { root.style.removeProperty('--primary'); root.style.removeProperty('--ring'); }
    var bg = c.bgimg ? 'center/cover url(' + c.bgimg + ')' : c.bg;
    if (bg) root.style.setProperty('--chat-bg', bg); else root.style.removeProperty('--chat-bg');
  }
  apply();
  function look() {
    var body = h('div', { class: 'mx-card-b' }), m = MX.modal(T('المظهر', 'Appearance'), body);
    function slider(label, key, min, max, unit, dv) {
      var c = cfg(), val = h('span', { class: 'mx-lbl' }, c[key] ? c[key] + unit : T('الافتراضي', 'Default'));
      var r = h('input', { type: 'range', min: min, max: max, value: c[key] || dv, style: 'flex:1;min-width:0', oninput: function () { var cc = cfg(); cc[key] = +r.value; val.textContent = r.value + unit; save(cc); } });
      return h('div', null, h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, label), val), h('div', { class: 'mx-row' }, r, MX.btn('↺', function () { var cc = cfg(); cc[key] = 0; save(cc); r.value = dv; val.textContent = T('الافتراضي', 'Default'); }, 'sm')));
    }
    function toggle(label, key) { var c = cfg(), cb = h('input', { type: 'checkbox', checked: !!c[key] }); cb.onchange = function () { var cc = cfg(); cc[key] = cb.checked; save(cc); }; return h('label', { class: 'mx-row' }, cb, label); }
    var fsel = h('select', { class: 'mx-in', onchange: function (e) { var c = cfg(); c.font = e.target.value; save(c); } }, (function () { var F = FONTS(); return Object.keys(F).map(function (k) { return h('option', { value: k, selected: cfg().font === k }, F[k]); }); })());
    var col = h('input', { type: 'color', value: cfg().accent || '#d4a84b', style: 'width:44px;height:36px;border:0;background:none;padding:0', onchange: function (e) { var c = cfg(); c.accent = e.target.value; save(c); } });
    var bgrow = h('div', { class: 'mx-row' }, BGS().map(function (b) { return h('button', { type: 'button', class: 'mx-b sm', style: 'background:' + (b[0] || 'var(--secondary)') + ';color:' + (/f4efe6|e7f0ea/.test(b[0]) ? '#111' : 'inherit'), onclick: function () { var c = cfg(); c.bg = b[0]; c.bgimg = ''; save(c); } }, b[1]); }));
    var file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function () {
      var f = file.files[0]; if (!f) return; var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () { var s = Math.min(1, 1000 / Math.max(img.width, img.height)), cv = h('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var c = cfg(); c.bgimg = cv.toDataURL('image/jpeg', 0.7); save(c); MX.toast(T('اتغيرت الخلفية', 'Wallpaper set')); URL.revokeObjectURL(u); };
      img.src = u; } });
    body.append(
      slider(T('حجم خط الرسايل', 'Message font size'), 'fs', 12, 26, 'px', 14),
      slider(T('استدارة الفقاعات', 'Bubble roundness'), 'rad', 2, 32, 'px', 12),
      slider(T('المسافة بين الرسايل', 'Message spacing'), 'gap', 1, 14, 'px', 4),
      h('div', null, h('div', { class: 'mx-lbl' }, T('نوع الخط', 'Font')), fsel),
      h('div', { class: 'mx-row' }, h('span', null, T('لون مميز مخصص', 'Custom accent color')), col, MX.btn(T('إلغاء', 'Reset'), function () { var c = cfg(); c.accent = ''; save(c); col.value = '#d4a84b'; }, 'sm')),
      h('div', null, h('div', { class: 'mx-lbl' }, T('خلفية المحادثة', 'Chat wallpaper')), bgrow),
      h('div', { class: 'mx-row' }, file, MX.btn(T('خلفية من صورة', 'Wallpaper from photo'), function () { file.click(); }), MX.btn(T('إرجاع الأصلية', 'Restore default'), function () { var c = cfg(); c.bg = ''; c.bgimg = ''; save(c); })),
      toggle(T('اتجاه النص تلقائي لكل رسالة (عربي/إنجليزي)', 'Auto text direction per message'), 'bidi'),
      toggle(T('تقليل الحركة', 'Reduce motion'), 'motion'),
      MX.btn(T('رجّع كل إعدادات المظهر', 'Reset all appearance'), function () { MX.set('look', {}); apply(); m.close(); MX.toast(T('اترجعت', 'Reset')); }));
  }
  MX.addTool({ id: 'look', group: 'look', icon: '🎨', ar: 'المظهر: خط، فقاعات، خلفية، لون', en: 'Appearance: font, bubbles, wallpaper, color', run: look });
  MX.feature('look.fs', 'حجم خط الرسايل بشريط تمرير', 'Message font size slider');
  MX.feature('look.rad', 'استدارة الفقاعات', 'Bubble roundness');
  MX.feature('look.gap', 'المسافة بين الرسايل (كثافة)', 'Message spacing (density)');
  MX.feature('look.font', 'اختيار نوع الخط', 'Font family choice');
  MX.feature('look.accent', 'لون مميز مخصص', 'Custom accent color');
  MX.feature('look.bg', 'خلفيات محادثة جاهزة وخلفية من صورتك', 'Chat wallpapers: presets and your own photo');
  MX.feature('look.bidi', 'اتجاه النص تلقائي لكل رسالة', 'Auto text direction per message');
  MX.feature('look.motion', 'وضع تقليل الحركة', 'Reduce-motion mode');
});
window.__mx && window.__mx.module('utils', function (MX) {
  var h = MX.h, T = MX.T;
  MX.css([
    '.mx-off{position:fixed;top:0;left:0;right:0;z-index:2147483100;background:#b3261e;color:#fff;text-align:center;font-size:13px;padding:6px;font-family:inherit}',
    '.mx-down{position:fixed;z-index:2147483000;width:40px;height:40px;border-radius:50%;border:1px solid var(--border,#444);background:var(--popover,#222);color:var(--primary,#d4a84b);font-size:18px;cursor:pointer;box-shadow:0 4px 14px #0006;display:flex;align-items:center;justify-content:center;padding:0}',
    '.mx-cnt{position:fixed;z-index:2147483000;font-size:11px;opacity:.65;background:var(--popover,#222);border:1px solid var(--border,#444);border-radius:999px;padding:1px 8px;pointer-events:none;color:var(--popover-foreground,#eee)}'
  ].join('\n'));
  /* offline banner */
  var off = null;
  function net() {
    if (!navigator.onLine) { if (!off) { off = h('div', { class: 'mx-off', role: 'alert' }, T('مفيش إنترنت. الرسايل هتتبعت لما يرجع.', 'You are offline. Messages will send when you are back.')); document.body.appendChild(off); } }
    else if (off) { off.remove(); off = null; MX.toast(T('الإنترنت رجع', 'Back online')); }
  }
  window.addEventListener('offline', net); window.addEventListener('online', net); net();
  MX.feature('offline', 'شريط تنبيه لما الإنترنت يقطع', 'Offline banner');
  /* scroll to bottom */
  function scroller() { var l = MX.$('[role=log]'); var e = l; while (e && e !== document.body) { var o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 5) return e; e = e.parentElement; } return null; }
  var down = h('button', { type: 'button', class: 'mx-down', 'aria-label': T('انزل لآخر رسالة', 'Jump to latest'), style: 'display:none', onclick: function () { var s = scroller(); if (s) s.scrollTo({ top: s.scrollHeight, behavior: 'smooth' }); } }, '↓');
  document.body.appendChild(down);
  setInterval(function () {
    var s = scroller(), c = MX.composer();
    if (!s || !c) { down.style.display = 'none'; return; }
    var far = s.scrollHeight - s.scrollTop - s.clientHeight > 400;
    down.style.display = far ? 'flex' : 'none';
    var r = s.getBoundingClientRect(), cr = c.closest('.chat-composer').getBoundingClientRect();
    down.style.left = Math.round(r.left + 16) + 'px'; down.style.top = Math.round(cr.top - 56) + 'px';
  }, 400);
  MX.feature('scrolldown', 'زرار "انزل لآخر رسالة"', 'Jump-to-latest button');
  /* char counter */
  var cnt = h('div', { class: 'mx-cnt', style: 'display:none' });
  document.body.appendChild(cnt);
  setInterval(function () {
    var c = MX.composer(); if (!c || !c.value) { cnt.style.display = 'none'; return; }
    var v = c.value, w = v.trim().split(/\s+/).filter(Boolean).length, r = c.closest('.chat-composer').getBoundingClientRect();
    cnt.textContent = v.length + ' ' + T('حرف', 'chars') + ' · ' + w + ' ' + T('كلمة', 'words');
    cnt.style.display = 'block'; cnt.style.left = Math.round(r.right - cnt.offsetWidth - 10) + 'px'; cnt.style.top = Math.round(r.top - 22) + 'px';
  }, 400);
  MX.feature('counter', 'عدّاد حروف وكلمات أثناء الكتابة', 'Live character and word counter while typing');
  /* chat stats */
  function stats() {
    var lis = MX.$$('[role=log] ol > li[id^=message-]'), mine = 0, theirs = 0, words = 0, chars = 0, links = 0, emo = 0, freq = {};
    lis.forEach(function (li) {
      var t = li.querySelector('.chat-message-text'); if (/justify-end/.test(li.className)) mine++; else theirs++;
      if (!t) return; var s = t.textContent; chars += s.length; var w = s.split(/\s+/).filter(Boolean); words += w.length;
      links += (s.match(/https?:\/\/\S+/g) || []).length; emo += (s.match(/\p{Extended_Pictographic}/gu) || []).length;
      w.forEach(function (x) { x = x.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(); if (x.length > 2) freq[x] = (freq[x] || 0) + 1; });
    });
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 8).map(function (k) { return k + ' (' + freq[k] + ')'; }).join('، ');
    var rows = [[T('رسايل محمّلة', 'Loaded messages'), lis.length], [T('رسايلك', 'Yours'), mine], [T('رسايل الطرف التاني', 'Theirs'), theirs], [T('كلمات', 'Words'), words], [T('حروف', 'Characters'), chars], [T('روابط', 'Links'), links], [T('إيموجي', 'Emoji'), emo]];
    MX.modal(T('إحصائيات المحادثة', 'Chat statistics') + (MX.chatName() ? ' · ' + MX.chatName() : ''), h('div', { class: 'mx-card-b' },
      h('div', { class: 'mx-lbl' }, T('بتحسب الرسايل المحمّلة على الشاشة (انزل لفوق لتحميل أكتر).', 'Counts loaded messages (scroll up to load more).')),
      rows.map(function (r) { return h('div', { class: 'mx-row', style: 'justify-content:space-between' }, h('span', null, r[0]), h('b', null, String(r[1]))); }),
      h('div', { class: 'mx-lbl' }, T('أكتر كلمات: ', 'Top words: ') + (top || '-'))));
  }
  MX.addTool({ id: 'stats', group: 'chat', icon: '📊', ar: 'إحصائيات المحادثة', en: 'Chat statistics', run: stats });
  MX.feature('chatstats', 'إحصائيات المحادثة: عدد الرسايل والكلمات وأكتر الكلمات', 'Chat statistics: message counts, words, top words');
  /* fullscreen */
  MX.addTool({ id: 'full', group: 'more', icon: '⛶', ar: 'ملء الشاشة', en: 'Fullscreen', run: function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { MX.toast(T('المتصفح منع ملء الشاشة', 'Fullscreen blocked')); }); else MX.toast(T('مش مدعوم هنا', 'Not supported here')); } });
  MX.feature('fullscreen', 'زرار ملء الشاشة', 'Fullscreen button');
  /* install */
  var ip = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ip = e; });
  MX.addTool({ id: 'install', group: 'more', icon: '📲', ar: 'ثبّت التطبيق', en: 'Install app', run: function () { if (ip) { ip.prompt(); ip = null; } else MX.toast(T('من قايمة المتصفح اختار "إضافة للشاشة الرئيسية"', 'Use your browser menu: "Add to Home screen"'), 4000); } });
  MX.feature('install', 'زرار تثبيت التطبيق', 'Install-app button');
  /* backup / restore */
  function backup() {
    var file = h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: function () {
      var f = file.files[0]; if (!f) return; f.text().then(function (t) { try { var o = JSON.parse(t); if (!o || o.app !== 'mx') throw 0; localStorage.setItem('mx.v1', JSON.stringify(o.data)); MX.toast(T('اتسترجعت، هعمل ريفرش', 'Restored, reloading…')); setTimeout(function () { location.reload(); }, 900); } catch (e) { MX.toast(T('ملف غير صالح', 'Invalid file')); } }); } });
    MX.modal(T('نسخة احتياطية للإعدادات', 'Settings backup'), h('div', { class: 'mx-card-b' },
      h('div', { class: 'mx-lbl' }, T('بيحفظ كل بيانات الإضافات: ملصقاتك، ملاحظاتك، مهامك، ردودك، المظهر. (الرمز السري بيتحفظ كـ hash).', 'Saves all extras data: stickers, notes, tasks, quick replies, appearance. (The PIN is stored as a hash.)')),
      file, h('div', { class: 'mx-row' }, MX.btn(T('نزّل نسخة', 'Download backup'), function () { MX.download(new Blob([JSON.stringify({ app: 'mx', at: Date.now(), data: MX.all() })], { type: 'application/json' }), 'message-extras-backup.json'); }, 'pri'), MX.btn(T('استرجع من ملف', 'Restore from file'), function () { file.click(); }))));
  }
  MX.addTool({ id: 'backup', group: 'more', icon: '💾', ar: 'نسخة احتياطية واسترجاع الإعدادات', en: 'Backup & restore settings', run: backup });
  MX.feature('backup', 'نسخة احتياطية واسترجاع لكل بيانات الإضافات', 'Backup and restore of all extras data');
  /* what's new */
  function whatsnew() {
    MX.modal(T('اللي اتضاف (' + MX.feats.length + ')', 'What was added (' + MX.feats.length + ')'), h('div', { class: 'mx-card-b' }, MX.feats.map(function (f, i) { return h('div', null, (i + 1) + '. ' + T(f.ar, f.en)); })), { wide: true });
  }
  MX.addTool({ id: 'whatsnew', group: 'more', icon: '🆕', ar: 'قايمة كل الإضافات', en: 'List of all additions', run: whatsnew });
  MX.feature('whatsnew', 'شاشة تعرض قايمة كل الإضافات', 'Screen listing every addition');
});
window.__mx && window.__mx.module('more', function (MX) {
  var h = MX.h, T = MX.T;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function sendBtn() { var c = MX.$('.chat-composer'); if (!c) return null; return MX.$$('button', c).filter(function (b) { return /إرسال|send/i.test(b.getAttribute('aria-label') || '') && !/ملصق|صوت|voice|sticker/i.test(b.getAttribute('aria-label') || ''); })[0] || MX.$('button[type=submit]', c); }

  /* ---------- text tools ---------- */
  var AI = '٠١٢٣٤٥٦٧٨٩';
  var OPS = [
    ['٣', T('أرقام عربية ٠١٢', 'Digits to Arabic ٠١٢'), function (s) { return s.replace(/[0-9]/g, function (d) { return AI[+d]; }); }],
    ['3', T('أرقام إنجليزية 012', 'Digits to Western 012'), function (s) { return s.replace(/[٠-٩]/g, function (d) { return AI.indexOf(d); }); }],
    ['ـ', T('شيل التشكيل والتطويل', 'Remove diacritics'), function (s) { return s.replace(/[\u064B-\u065F\u0670\u0640]/g, ''); }],
    ['␣', T('نضّف المسافات الزايدة', 'Collapse spaces'), function (s) { return s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }],
    ['AA', T('حروف كبيرة', 'UPPERCASE'), function (s) { return s.toUpperCase(); }],
    ['aa', T('حروف صغيرة', 'lowercase'), function (s) { return s.toLowerCase(); }],
    ['Aa', T('أول حرف كبير', 'Title Case'), function (s) { return s.toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }],
    ['⇄', T('اعكس النص', 'Reverse text'), function (s) { return Array.from(s).reverse().join(''); }],
    ['A↓', T('رتّب السطور', 'Sort lines'), function (s) { return s.split('\n').sort(function (a, b) { return a.localeCompare(b); }).join('\n'); }],
    ['≠', T('احذف السطور المكررة', 'Remove duplicate lines'), function (s) { var seen = {}; return s.split('\n').filter(function (l) { if (seen[l]) return false; seen[l] = 1; return true; }).join('\n'); }],
    ['1.', T('رقّم السطور', 'Number the lines'), function (s) { return s.split('\n').map(function (l, i) { return (i + 1) + '. ' + l; }).join('\n'); }],
    ['🔗', T('نضّف الروابط من التتبع', 'Strip link tracking'), function (s) { return s.replace(/https?:\/\/[^\s]+/g, function (u) { try { var x = new URL(u); var del = []; x.searchParams.forEach(function (v, k) { if (/^(utm_|fbclid|gclid|igshid|mc_|ref_?src|si$)/i.test(k)) del.push(k); }); del.forEach(function (k) { x.searchParams.delete(k); }); return x.toString(); } catch (e) { return u; } }); }]
  ];
  MX.textOps = OPS;
  function textTools() {
    var ta = h('textarea', { class: 'mx-in', rows: 6, placeholder: T('الصق أو اكتب نص هنا…', 'Paste or type text here…') });
    var c = MX.composer(); if (c) ta.value = c.value;
    var info = h('div', { class: 'mx-lbl' });
    function upd() { var v = ta.value; info.textContent = v.length + ' ' + T('حرف', 'chars') + ' · ' + (v.trim() ? v.trim().split(/\s+/).length : 0) + ' ' + T('كلمة', 'words') + ' · ' + (v ? v.split('\n').length : 0) + ' ' + T('سطر', 'lines'); }
    ta.oninput = upd; upd();
    var undo = [];
    var grid = h('div', { class: 'mx-row' }, OPS.map(function (o) { return h('button', { type: 'button', class: 'mx-b sm', onclick: function () { undo.push(ta.value); ta.value = o[2](ta.value); upd(); } }, o[0] + ' ' + o[1]); }));
    var m = MX.modal(T('أدوات النص', 'Text tools'), h('div', { class: 'mx-card-b' }, ta, info, grid, h('div', { class: 'mx-row' },
      MX.btn(T('تراجع', 'Undo'), function () { if (undo.length) { ta.value = undo.pop(); upd(); } }),
      MX.btn(T('انسخ', 'Copy'), function () { navigator.clipboard.writeText(ta.value).then(function () { MX.toast(T('اتنسخ', 'Copied')); }); }),
      MX.btn(T('حطه في الرسالة', 'Put in message'), function () { if (MX.setText(ta.value)) m.close(); }, 'pri'))), { wide: true });
  }
  MX.addTool({ id: 'texttools', group: 'tools', icon: '🧰', ar: 'أدوات النص (أرقام، تشكيل، ترتيب، روابط)', en: 'Text tools (digits, diacritics, sort, links)', run: textTools });
  MX.feature('texttools', 'أدوات النص: تحويل الأرقام، شيل التشكيل، تنضيف المسافات، حروف كبيرة/صغيرة، عكس، ترتيب، ترقيم، حذف المكرر، تنضيف روابط التتبع (12 عملية)', 'Text tools: digit conversion, diacritics removal, whitespace cleanup, case, reverse, sort, numbering, dedupe, tracking-link cleaner (12 operations)');

  /* ---------- fun / decision tools ---------- */
  function fun() {
    var res = h('div', { style: 'font-size:22px;text-align:center;min-height:34px;word-break:break-word' }, '—'), cur = '';
    function show(t) { cur = t; res.textContent = t; }
    var lo = h('input', { class: 'mx-in', type: 'number', value: 1, style: 'width:80px' }), hi = h('input', { class: 'mx-in', type: 'number', value: 100, style: 'width:80px' });
    var list = h('textarea', { class: 'mx-in', rows: 4, placeholder: T('اكتب اختيارات، كل اختيار في سطر', 'One option per line') });
    function opts() { return list.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
    function rnd(n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
    var ANS = [T('أيوه', 'Yes'), T('لأ', 'No'), T('غالبا أيوه', 'Probably yes'), T('غالبا لأ', 'Probably no'), T('مش متأكد، اسأل تاني', 'Not sure, ask again'), T('أكيد', 'Definitely'), T('مفيش فرصة', 'No chance')];
    var body = h('div', { class: 'mx-card-b' }, res,
      h('div', { class: 'mx-row' },
        MX.btn(T('🪙 عملة', '🪙 Coin'), function () { show(rnd(2) ? T('صورة', 'Heads') : T('كتابة', 'Tails')); }),
        MX.btn('🎲 d6', function () { show('🎲 ' + (rnd(6) + 1)); }), MX.btn('🎲 d20', function () { show('🎲 ' + (rnd(20) + 1)); }),
        MX.btn(T('🎱 اسأل الكرة', '🎱 Magic 8'), function () { show('🎱 ' + ANS[rnd(ANS.length)]); })),
      h('div', { class: 'mx-row' }, h('span', { class: 'mx-lbl' }, T('رقم من', 'Number from')), lo, h('span', { class: 'mx-lbl' }, T('لـ', 'to')), hi,
        MX.btn(T('اطلع', 'Pick'), function () { var a = Math.floor(+lo.value), b = Math.floor(+hi.value); if (b < a) { var t = a; a = b; b = t; } show('🔢 ' + (a + rnd(b - a + 1))); })),
      list,
      h('div', { class: 'mx-row' },
        MX.btn(T('اختار واحد', 'Pick one'), function () { var o = opts(); if (!o.length) return MX.toast(T('اكتب اختيارات', 'Add options')); show('👉 ' + o[rnd(o.length)]); }),
        MX.btn(T('اعمل فريقين', 'Split in 2 teams'), function () { var o = opts(); if (o.length < 2) return MX.toast(T('محتاج اسمين على الأقل', 'Need at least 2 names')); for (var i = o.length - 1; i > 0; i--) { var j = rnd(i + 1), t = o[i]; o[i] = o[j]; o[j] = t; } var k = Math.ceil(o.length / 2); show(T('الفريق 1: ', 'Team 1: ') + o.slice(0, k).join('، ') + '\n' + T('الفريق 2: ', 'Team 2: ') + o.slice(k).join('، ')); res.style.whiteSpace = 'pre-line'; res.style.fontSize = '16px'; }),
        MX.btn(T('اخلط الترتيب', 'Shuffle order'), function () { var o = opts(); if (o.length < 2) return; for (var i = o.length - 1; i > 0; i--) { var j = rnd(i + 1), t = o[i]; o[i] = o[j]; o[j] = t; } show(o.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n')); res.style.whiteSpace = 'pre-line'; res.style.fontSize = '16px'; })),
      MX.btn(T('حط النتيجة في الرسالة', 'Put result in message'), function () { if (cur && cur !== '—') MX.insert(cur); else MX.toast(T('مفيش نتيجة', 'No result yet')); }, 'pri'));
    MX.modal(T('قرعة وحظ', 'Dice, coin & picks'), body);
  }
  MX.addTool({ id: 'fun', group: 'tools', icon: '🎲', ar: 'قرعة: عملة، نرد، رقم، اختيار، فرق', en: 'Dice, coin, picker, teams', run: fun });
  MX.feature('fun', 'قرعة وحظ: عملة، نرد 6 و20، رقم عشوائي، كرة 8، اختيار من قايمة، تقسيم فريقين، خلط ترتيب', 'Decision tools: coin, d6/d20, random number, magic 8, list picker, team split, shuffle');

  /* ---------- date tools ---------- */
  function fmtDate(loc, o) { try { return new Intl.DateTimeFormat(loc, o).format(new Date()); } catch (e) { return ''; } }
  function dateTools() {
    var heji = fmtDate('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
    var greg = fmtDate(MX.T('ar-EG', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var time = fmtDate(MX.T('ar-EG', 'en-GB'), { hour: '2-digit', minute: '2-digit' });
    var rows = [[T('التاريخ', 'Date'), greg], [T('الهجري', 'Hijri'), heji], [T('الوقت', 'Time'), time], [T('الكل', 'All'), greg + ' - ' + heji + ' - ' + time]];
    var d = h('input', { class: 'mx-in', type: 'date' }), out = h('div', { class: 'mx-lbl' });
    d.onchange = function () { if (!d.value) return; var a = new Date(d.value + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0); var diff = Math.round((a - n) / 86400000); out.textContent = diff === 0 ? T('النهاردة', 'Today') : diff > 0 ? T('فاضل ' + diff + ' يوم', diff + ' days left') : T('عدّى ' + (-diff) + ' يوم', (-diff) + ' days ago'); };
    var ins = h('button', { type: 'button', class: 'mx-b sm', onclick: function () { if (out.textContent) MX.insert(d.value + ': ' + out.textContent); } }, T('حطه في الرسالة', 'Put in message'));
    MX.modal(T('التاريخ والوقت', 'Date & time'), h('div', { class: 'mx-card-b' },
      rows.map(function (r) { return h('div', { class: 'mx-row', style: 'justify-content:space-between;gap:8px' }, h('div', { style: 'min-width:0' }, h('div', { class: 'mx-lbl' }, r[0]), h('div', null, r[1])), MX.btn(T('أدخل', 'Insert'), function () { MX.insert(r[1]); }, 'sm')); }),
      h('div', { class: 'mx-sec' }, T('عدّاد أيام لتاريخ', 'Days until a date')), h('div', { class: 'mx-row' }, d, ins), out));
  }
  MX.addTool({ id: 'dates', group: 'tools', icon: '📅', ar: 'التاريخ والوقت والهجري وعدّاد الأيام', en: 'Date, time, Hijri, day counter', run: dateTools });
  MX.feature('dates', 'التاريخ الميلادي والهجري والوقت للإدخال في الرسالة + عدّاد أيام لتاريخ', 'Gregorian and Hijri date and time to insert, plus a day counter');

  /* ---------- prayer times ---------- */
  function prayer() {
    var cfg = MX.get('pray', { city: 'Cairo', country: 'Egypt', method: 5 });
    var city = h('input', { class: 'mx-in', value: cfg.city, style: 'flex:1;min-width:100px' }), country = h('input', { class: 'mx-in', value: cfg.country, style: 'flex:1;min-width:100px' });
    var out = h('div', { class: 'mx-grid' }), nxt = h('div', { style: 'font-size:18px;text-align:center' });
    var NAMES = { Fajr: T('الفجر', 'Fajr'), Sunrise: T('الشروق', 'Sunrise'), Dhuhr: T('الظهر', 'Dhuhr'), Asr: T('العصر', 'Asr'), Maghrib: T('المغرب', 'Maghrib'), Isha: T('العشاء', 'Isha') };
    var last = null;
    function load() {
      out.innerHTML = ''; nxt.textContent = '…';
      cfg = { city: city.value.trim() || 'Cairo', country: country.value.trim() || 'Egypt', method: 5 }; MX.set('pray', cfg);
      fetch('https://api.aladhan.com/v1/timingsByCity?city=' + encodeURIComponent(cfg.city) + '&country=' + encodeURIComponent(cfg.country) + '&method=' + cfg.method).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.data || !j.data.timings) throw 0;
        var t = j.data.timings; last = t; var now = new Date(), best = null;
        Object.keys(NAMES).forEach(function (k) { var hm = t[k].slice(0, 5).split(':'), d = new Date(); d.setHours(+hm[0], +hm[1], 0, 0); var past = d < now;
          if (!past && !best) best = [k, d];
          out.append(h('div', { class: 'mx-row', style: 'justify-content:space-between;padding:6px 10px;border:1px solid var(--border,#444);border-radius:12px' + (best && best[0] === k ? ';border-color:var(--primary,#d4a84b)' : '') }, h('span', null, NAMES[k]), h('b', { style: 'direction:ltr' }, t[k].slice(0, 5)))); });
        if (best) { var mins = Math.round((best[1] - now) / 60000); nxt.textContent = T('الجاي: ' + NAMES[best[0]] + ' بعد ' + Math.floor(mins / 60) + ' ساعة و' + (mins % 60) + ' دقيقة', 'Next: ' + NAMES[best[0]] + ' in ' + Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm'); }
        else nxt.textContent = T('خلصت صلوات النهاردة', 'No more prayers today');
      }).catch(function () { nxt.textContent = T('معرفتش أجيب المواعيد. اتأكد من المدينة والإنترنت.', 'Could not load times. Check the city and connection.'); });
    }
    MX.modal(T('مواعيد الصلاة', 'Prayer times'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, city, country, MX.btn(T('حدّث', 'Load'), load, 'pri')), nxt, out,
      MX.btn(T('حط المواعيد في الرسالة', 'Put times in message'), function () { if (!last) return; MX.insert(Object.keys(NAMES).map(function (k) { return NAMES[k] + ' ' + last[k].slice(0, 5); }).join(' | ')); }),
      h('div', { class: 'mx-lbl' }, T('المواعيد من aladhan.com (الهيئة المصرية العامة للمساحة).', 'Times from aladhan.com (Egyptian General Authority of Survey method).'))));
    load();
  }
  MX.addTool({ id: 'prayer', group: 'more', icon: '🕌', ar: 'مواعيد الصلاة', en: 'Prayer times', run: prayer });
  MX.feature('prayer', 'مواعيد الصلاة لأي مدينة مع الصلاة الجاية والمدة المتبقية', 'Prayer times for any city with next prayer and countdown');

  /* ---------- azkar ---------- */
  var AZK = ['سبحان الله وبحمده، سبحان الله العظيم', 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', 'أستغفر الله العظيم وأتوب إليه', 'لا حول ولا قوة إلا بالله', 'اللهم صلّ وسلّم على نبينا محمد', 'حسبنا الله ونعم الوكيل', 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر', 'ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار', 'رب اشرح لي صدري ويسر لي أمري', 'اللهم إني أسألك العفو والعافية', 'جزاك الله خيرا', 'بارك الله فيك'];
  function azkar() {
    MX.modal(T('أذكار ودعاء', 'Azkar & duas'), h('div', { class: 'mx-card-b' }, AZK.map(function (z) { return h('button', { type: 'button', class: 'mx-hubb', style: 'min-height:0;white-space:normal', onclick: function () { MX.insert(z); MX.toast(T('اتضاف للرسالة', 'Added to message')); } }, z); })));
  }
  MX.addTool({ id: 'azkar', group: 'more', icon: '📿', ar: 'أذكار ودعاء للإدخال', en: 'Azkar & duas to insert', run: azkar });
  MX.feature('azkar', 'أذكار ودعاء قصيرة بضغطة تتضاف للرسالة', 'Short azkar and duas, one tap to insert');

  /* ---------- scheduled messages ---------- */
  function sched() {
    var body = h('div', { class: 'mx-card-b' });
    MX.modal(T('رسايل مجدولة', 'Scheduled messages'), body);
    function render() {
      var list = MX.get('sched', []).sort(function (a, b) { return a.at - b.at; }); body.innerHTML = '';
      var chat = MX.chatName();
      var txt = h('textarea', { class: 'mx-in', rows: 3, placeholder: T('نص الرسالة', 'Message text') });
      var mins = h('input', { class: 'mx-in', type: 'number', min: 1, value: 5, style: 'width:80px' });
      body.append(h('div', { class: 'mx-lbl' }, chat ? T('هتتبعت لمحادثة: ', 'Will send to chat: ') + chat : T('افتح المحادثة الأول عشان تتحدد.', 'Open a chat first to pick it.')), txt,
        h('div', { class: 'mx-row' }, h('span', { class: 'mx-lbl' }, T('بعد', 'In')), mins, h('span', { class: 'mx-lbl' }, T('دقيقة', 'min')), MX.btn(T('جدول', 'Schedule'), function () {
          if (!chat) return MX.toast(T('افتح محادثة الأول', 'Open a chat first')); if (!txt.value.trim()) return MX.toast(T('اكتب الرسالة', 'Write the message'));
          var l = MX.get('sched', []); l.push({ id: uid(), chat: chat, text: txt.value, at: Date.now() + Math.max(1, +mins.value || 1) * 60000 }); MX.set('sched', l); MX.toast(T('اتجدولت', 'Scheduled')); render();
        }, 'pri')),
        h('div', { class: 'mx-lbl' }, T('بتتبعت وانت فاتح التطبيق والمحادثة دي مفتوحة. لو مش مفتوحة هتتأجل لحد ما تفتحها.', 'Sends while the app is open with that chat open. Otherwise it waits until you open it.')));
      if (!list.length) body.append(h('div', { class: 'mx-lbl' }, T('مفيش رسايل مجدولة', 'Nothing scheduled')));
      list.forEach(function (s) { body.append(h('div', { class: 'mx-row', style: 'justify-content:space-between;border:1px solid var(--border,#444);border-radius:12px;padding:8px 10px' }, h('div', { style: 'min-width:0;flex:1' }, h('div', { class: 'mx-lbl' }, new Date(s.at).toLocaleTimeString() + ' · ' + s.chat), h('div', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, s.text)), MX.btn('✕', function () { MX.set('sched', MX.get('sched', []).filter(function (y) { return y.id !== s.id; })); render(); }, 'sm'))); });
    }
    render();
  }
  var busy = false;
  function schedTick() {
    if (busy) return; var l = MX.get('sched', []), now = Date.now();
    var due = l.filter(function (s) { return s.at <= now && s.chat === MX.chatName() && MX.composer(); })[0];
    if (!due) return;
    var sb, c = MX.composer(), keep = c.value; busy = true;
    MX.set('sched', l.filter(function (s) { return s.id !== due.id; }));
    MX.setText(due.text);
    setTimeout(function () { sb = sendBtn(); if (sb) { sb.click(); MX.toast(T('اتبعتت الرسالة المجدولة', 'Scheduled message sent')); setTimeout(function () { MX.setText(keep); busy = false; }, 600); } else { MX.setText(keep); MX.toast(T('معرفتش ألاقي زرار الإرسال', 'Could not find the send button')); busy = false; } }, 300);
  }
  MX._schedTick = schedTick; setInterval(schedTick, 4000);
  MX.addTool({ id: 'sched', group: 'chat', icon: '🕓', ar: 'جدولة رسالة', en: 'Schedule a message', run: sched });
  MX.feature('sched', 'جدولة رسالة تتبعت بعد دقايق في نفس المحادثة', 'Schedule a message to send after a delay in the same chat');

  /* ---------- ready sticker pack ---------- */
  var PACK = [['تمام يا هندسة', '#e11d48'], ['ولا يهمك', '#0d9488'], ['على راسي', '#7c3aed'], ['حاضر', '#2563eb'], ['ماشي', '#16a34a'], ['استنى شوية', '#ea580c'], ['مبروك 🎉', '#db2777'], ['الله يسلمك', '#0891b2'], ['صباح الفل', '#ca8a04'], ['تصبح على خير 🌙', '#4338ca'], ['شكرا ❤️', '#be123c'], ['آسف 🙏', '#475569']];
  function mkSticker(txt, col) {
    var cv = h('canvas'); cv.width = 512; cv.height = 512; var x = cv.getContext('2d');
    x.font = '700 64px Tahoma, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
    var words = txt.split(' '), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 400 && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur);
    var ph = lines.length * 80 + 60, pw = Math.min(480, Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; })) + 70), y0 = 256 - ph / 2;
    x.fillStyle = col; x.beginPath(); if (x.roundRect) x.roundRect(256 - pw / 2, y0, pw, ph, 40); else x.rect(256 - pw / 2, y0, pw, ph); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff';
    lines.forEach(function (l, i) { x.fillText(l, 256, y0 + 30 + 40 + i * 80); });
    return cv;
  }
  MX.mkSticker = mkSticker;
  function pack() {
    var grid = h('div', { class: 'mx-grid', style: 'grid-template-columns:repeat(3,minmax(0,1fr))' }, PACK.map(function (p) {
      var cv = mkSticker(p[0], p[1]); cv.style.cssText = 'width:100%;height:auto;cursor:pointer;border-radius:12px;background:var(--muted,#2a2926)';
      cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', p[0]);
      cv.onclick = function () { MX.canvasBlob(cv, 'image/png').then(function (b) { if (MX.sendFile(new File([b], 'sticker.png', { type: 'image/png' }), 'sticker')) MX.toast(T('اكمل في شاشة الملصق', 'Finish in the sticker dialog')); }); };
      return cv; }));
    MX.modal(T('ملصقات جاهزة', 'Ready-made stickers'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-lbl' }, T('اضغط على ملصق عشان تبعته للمحادثة المفتوحة.', 'Tap a sticker to send it to the open chat.')), grid));
  }
  MX.addTool({ id: 'pack', group: 'emoji', icon: '🗂️', ar: 'ملصقات جاهزة بالمصري', en: 'Ready-made sticker pack', run: pack });
  MX.feature('pack', 'حزمة 12 ملصق جاهز بالعامية المصرية بضغطة واحدة', 'Pack of 12 ready-made Egyptian Arabic text stickers, one tap to send');
});
window.__mx && window.__mx.module('actions', function (MX) {
  var h = MX.h, T = MX.T;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var A = MX.msgActions;
  A.push({ icon: '✅', label: function () { return T('أضفها للمهام', 'Add to to-do'); }, run: function (i) { var l = MX.get('todos', []); l.push({ id: uid(), t: (i.text || i.attach || '').slice(0, 160), d: false }); MX.set('todos', l); MX.toast(T('اتضافت للمهام', 'Added to to-do')); } });
  A.push({ icon: '📝', label: function () { return T('احفظها كملاحظة', 'Save as note'); }, run: function (i) { var l = MX.get('notes', []); l.unshift({ id: uid(), t: MX.chatName() || T('رسالة', 'Message'), b: i.text || i.attach || '', at: Date.now() }); MX.set('notes', l); MX.toast(T('اتحفظت في الملاحظات', 'Saved to notes')); } });
  A.push({ icon: '⏰', label: function () { return T('فكّرني بيها', 'Remind me about it'); }, run: function (i, close) {
    function add(mins) { var l = MX.get('rem', []); l.push({ id: uid(), t: (MX.chatName() ? MX.chatName() + ': ' : '') + (i.text || i.attach || '').slice(0, 100), at: Date.now() + mins * 60000 }); MX.set('rem', l); MX.toast(T('اتضاف التذكير', 'Reminder added')); m.close(); close(); }
    var m = MX.modal(T('فكّرني بعد', 'Remind me in'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, [[10, T('10 دقايق', '10 min')], [60, T('ساعة', '1 hour')], [180, T('3 ساعات', '3 hours')], [1440, T('بكرة', 'Tomorrow')]].map(function (x) { return MX.btn(x[1], function () { add(x[0]); }); }))));
  } });
  A.push({ icon: '🖼️', label: function () { return T('كارت اقتباس', 'Quote card'); }, run: function (i, close) { close(); qcard(i.text || ''); } });

  /* ---------- quote card ---------- */
  var STY = [['#1e1b4b', '#7c3aed', '#fff'], ['#0f172a', '#0ea5e9', '#fff'], ['#431407', '#f97316', '#fff'], ['#052e16', '#22c55e', '#fff'], ['#500724', '#ec4899', '#fff'], ['#f5f0e6', '#d6c7a1', '#2b2b2b']];
  function draw(cv, text, who, sty) {
    var W = 1080, x = cv.getContext('2d'); cv.width = W; var pad = 90, fs = 54; x.font = '700 ' + fs + 'px Tahoma, Arial, sans-serif';
    var rtl = /[\u0600-\u06FF]/.test(text); x.direction = rtl ? 'rtl' : 'ltr';
    var lines = []; text.split('\n').forEach(function (para) { var cur = ''; para.split(' ').forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > W - 2 * pad && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); });
    lines = lines.slice(0, 18); var H = Math.max(600, pad * 2 + lines.length * fs * 1.5 + 160); cv.height = H; x = cv.getContext('2d');
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, sty[0]); g.addColorStop(1, sty[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.font = '700 ' + fs + 'px Tahoma, Arial, sans-serif'; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = sty[2]; x.globalAlpha = .35; x.font = '700 200px Georgia, serif'; x.fillText('“', rtl ? W - pad : pad, pad + 150); x.globalAlpha = 1;
    x.font = '700 ' + fs + 'px Tahoma, Arial, sans-serif'; lines.forEach(function (l, k) { x.fillText(l, rtl ? W - pad : pad, pad + 120 + k * fs * 1.5); });
    x.font = '400 36px Tahoma, Arial, sans-serif'; x.globalAlpha = .8; x.fillText('— ' + who, rtl ? W - pad : pad, H - 70); x.globalAlpha = 1;
  }
  function qcard(prefill) {
    var c = MX.composer(); var ta = h('textarea', { class: 'mx-in', rows: 4, placeholder: T('اكتب أو الصق الاقتباس', 'Type or paste the quote') }); ta.value = prefill || (c && c.value) || '';
    var who = h('input', { class: 'mx-in', value: MX.chatName() || '', placeholder: T('الاسم', 'Name') }), si = 0, cv = h('canvas', { style: 'width:100%;height:auto;border-radius:12px' });
    function paint() { draw(cv, ta.value.trim() || '…', who.value, STY[si]); }
    ta.oninput = paint; who.oninput = paint;
    var sw = h('div', { class: 'mx-row' }, STY.map(function (s, k) { return h('button', { type: 'button', 'aria-label': 'style ' + (k + 1), class: 'mx-b sm', style: 'width:36px;height:36px;padding:0;background:linear-gradient(135deg,' + s[0] + ',' + s[1] + ')', onclick: function () { si = k; paint(); } }); }));
    function blob() { return MX.canvasBlob(cv, 'image/png'); }
    MX.modal(T('كارت اقتباس', 'Quote card'), h('div', { class: 'mx-card-b' }, ta, who, sw, cv, h('div', { class: 'mx-row' },
      MX.btn(T('نزّل PNG', 'Download PNG'), function () { blob().then(function (b) { MX.download(b, 'quote.png'); }); }),
      MX.btn(T('انسخ كصورة', 'Copy image'), function () { blob().then(function (b) { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { MX.toast(T('اتنسخت', 'Copied')); }); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }); }),
      MX.btn(T('ابعتها كصورة', 'Send as photo'), function () { blob().then(function (b) { if (MX.sendFile(new File([b], 'quote.png', { type: 'image/png' }), 'media')) MX.toast(T('كمّل في شاشة الصورة', 'Finish in the photo dialog')); }); }, 'pri'))), { wide: true });
    paint();
  }
  MX.qcard = qcard;
  MX.addTool({ id: 'qcard', group: 'tools', icon: '🖼️', ar: 'كارت اقتباس كصورة', en: 'Quote card image', run: function () { qcard(''); } });
  MX.feature('qcard', 'كارت اقتباس: حوّل أي نص لصورة بـ 6 ألوان (تنزيل، نسخ، أو إرسال كصورة)', 'Quote card: turn any text into an image in 6 styles (download, copy or send as photo)');
  MX.feature('msg.todo', 'من أدوات الرسالة: أضفها للمهام', 'From message tools: add to to-do');
  MX.feature('msg.note', 'من أدوات الرسالة: احفظها كملاحظة', 'From message tools: save as note');
  MX.feature('msg.remind', 'من أدوات الرسالة: فكّرني بيها بعد 10 دقايق / ساعة / 3 ساعات / بكرة', 'From message tools: remind me later (10 min, 1 h, 3 h, tomorrow)');

  /* ---------- emoji suggestions while typing ---------- */
  var idx = null;
  function build() { idx = {}; var KW = MX.emojiKW || {}; Object.keys(KW).forEach(function (e) { KW[e].toLowerCase().split(/\s+/).forEach(function (w) { if (w.length > 1) (idx[w] = idx[w] || []).indexOf(e) < 0 && idx[w].push(e); }); }); }
  var bar = h('div', { class: 'mx-sug', style: 'display:none' }); document.body.appendChild(bar);
  MX.css('.mx-sug{position:fixed;z-index:2147483000;display:flex;gap:4px;background:var(--popover,#222);border:1px solid var(--border,#444);border-radius:999px;padding:3px 6px;box-shadow:0 4px 16px #0006}.mx-sug button{background:none;border:0;font-size:22px;cursor:pointer;border-radius:999px;width:38px;height:36px;padding:0}.mx-sug button:hover{background:var(--accent,#333)}');
  function hideSug() { bar.style.display = 'none'; }
  function suggest() {
    if (!MX.get('sug', true)) return hideSug(); var c = MX.composer(); if (!c) return hideSug(); if (!idx) build();
    var v = c.value, pos = c.selectionStart == null ? v.length : c.selectionStart, m = v.slice(0, pos).match(/([\p{L}\p{N}]{2,})$/u);
    if (!m) return hideSug(); var w = m[1].toLowerCase(), found = idx[w] ? idx[w].slice() : [];
    if (w.length >= 3) Object.keys(idx).forEach(function (k) { if (k !== w && k.indexOf(w) === 0) idx[k].forEach(function (e) { if (found.indexOf(e) < 0) found.push(e); }); });
    found = found.slice(0, 6); if (!found.length) return hideSug();
    bar.innerHTML = ''; found.forEach(function (e) { bar.append(h('button', { type: 'button', onmousedown: function (ev) { ev.preventDefault(); }, onclick: function () { var cc = MX.composer(), p = cc.selectionStart == null ? cc.value.length : cc.selectionStart; MX.setText(cc.value.slice(0, p) + ' ' + e + cc.value.slice(p), p + e.length + 1); hideSug(); cc.focus(); } }, e)); });
    var r = c.closest('.chat-composer').getBoundingClientRect(); bar.style.display = 'flex'; bar.style.top = Math.round(r.top - 48) + 'px'; bar.style.left = Math.round(Math.max(8, r.left + 8)) + 'px';
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'message') suggest(); }, true);
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.mx-sug')) hideSug(); });
  MX.addTool({ id: 'sug', group: 'emoji', icon: '💡', ar: 'اقتراح إيموجي وانت بتكتب (شغّل/وقّف)', en: 'Emoji suggestions while typing (on/off)', run: function () { var on = !MX.get('sug', true); MX.set('sug', on); if (!on) hideSug(); MX.toast(on ? T('الاقتراحات شغالة', 'Suggestions on') : T('الاقتراحات واقفة', 'Suggestions off')); } });
  MX.feature('sug', 'اقتراح إيموجي وانت بتكتب الكلمة (بالعربي والإنجليزي) وتضغط عشان تضيفه', 'Emoji suggestions while you type a word (Arabic and English), tap to add');
});
window.__mx && window.__mx.module('extra', function (MX) {
  var h = MX.h, T = MX.T;
  function copy(t) { try { navigator.clipboard.writeText(t).then(function () { MX.toast(T('اتنسخ', 'Copied')); }); } catch (e) { MX.toast(T('النسخ مش مدعوم', 'Copy not supported')); } }

  /* ---------- links in this chat ---------- */
  function links() {
    var seen = {}, rows = [];
    MX.$$('[role=log] ol > li[id^=message-]').forEach(function (li) {
      var t = li.querySelector('.chat-message-text'); if (!t) return;
      (t.textContent.match(/https?:\/\/[^\s]+/g) || []).forEach(function (u) { u = u.replace(/[)\].,،؟!]+$/, ''); if (!seen[u]) { seen[u] = 1; rows.push(u); } });
    });
    var body = h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-lbl' }, T('الروابط في الرسايل المحمّلة (انزل لفوق لتحميل أكتر).', 'Links in the loaded messages (scroll up to load more).')));
    if (!rows.length) body.append(h('div', null, T('مفيش روابط', 'No links found')));
    rows.forEach(function (u) { var host = u; try { host = new URL(u).hostname; } catch (e) {} body.append(h('div', { class: 'mx-row', style: 'justify-content:space-between;border:1px solid var(--border,#444);border-radius:12px;padding:8px 10px;gap:8px' }, h('div', { style: 'min-width:0;flex:1;direction:ltr;text-align:start' }, h('b', null, host), h('div', { class: 'mx-lbl', style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, u)), h('a', { class: 'mx-b sm', href: u, target: '_blank', rel: 'noopener noreferrer' }, T('افتح', 'Open')), MX.btn(T('انسخ', 'Copy'), function () { copy(u); }, 'sm'))); });
    if (rows.length) body.append(MX.btn(T('انسخ الكل', 'Copy all'), function () { copy(rows.join('\n')); }));
    MX.modal(T('روابط المحادثة', 'Chat links') + ' (' + rows.length + ')', body);
  }
  MX.addTool({ id: 'links', group: 'chat', icon: '🔗', ar: 'كل الروابط في المحادثة', en: 'All links in this chat', run: links });
  MX.feature('links', 'قايمة بكل الروابط اللي في المحادثة (فتح، نسخ، نسخ الكل)', 'List of every link in the chat (open, copy, copy all)');

  /* ---------- private note per chat ---------- */
  function chatNote() {
    var name = MX.chatName(); if (!name) return MX.toast(T('افتح محادثة الأول', 'Open a chat first'));
    var all = MX.get('chatnotes', {}), ta = h('textarea', { class: 'mx-in', rows: 7, placeholder: T('ملاحظة خاصة بيك عن المحادثة دي. محدش تاني بيشوفها.', 'A private note about this chat. Nobody else sees it.') }); ta.value = all[name] || '';
    var m = MX.modal(T('ملاحظة خاصة: ', 'Private note: ') + name, h('div', { class: 'mx-card-b' }, ta, h('div', { class: 'mx-row' }, MX.btn(T('حفظ', 'Save'), function () { var a = MX.get('chatnotes', {}); if (ta.value.trim()) a[name] = ta.value; else delete a[name]; MX.set('chatnotes', a); MX.toast(T('اتحفظت', 'Saved')); m.close(); }, 'pri'), MX.btn(T('امسح', 'Delete'), function () { var a = MX.get('chatnotes', {}); delete a[name]; MX.set('chatnotes', a); m.close(); }))));
  }
  MX.addTool({ id: 'chatnote', group: 'chat', icon: '🗒️', ar: 'ملاحظة خاصة عن المحادثة', en: 'Private note about this chat', run: chatNote });
  MX.feature('chatnote', 'ملاحظة خاصة لكل محادثة بتتحفظ على جهازك', 'A private note for each chat, saved on your device');

  /* ---------- unit converter ---------- */
  var U = {
    len: [T('الطول', 'Length'), { m: 1, km: 1000, cm: .01, mm: .001, mile: 1609.344, yard: .9144, ft: .3048, inch: .0254 }],
    mass: [T('الوزن', 'Weight'), { kg: 1, g: .001, mg: 1e-6, ton: 1000, lb: .45359237, oz: .028349523125 }],
    vol: [T('الحجم', 'Volume'), { L: 1, mL: .001, 'm³': 1000, gal: 3.785411784, cup: .2365882365, 'fl oz': .0295735295625 }],
    area: [T('المساحة', 'Area'), { 'm²': 1, 'km²': 1e6, 'ha': 1e4, 'فدان': 4200.83, 'ft²': .09290304, 'acre': 4046.8564224 }],
    data: [T('البيانات', 'Data'), { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }],
    time: [T('الوقت', 'Time'), { s: 1, min: 60, h: 3600, day: 86400, week: 604800 }],
    temp: [T('الحرارة', 'Temperature'), { '°C': 1, '°F': 1, K: 1 }]
  };
  function conv(cat, v, a, b) {
    if (cat === 'temp') { var c = a === '°C' ? v : a === '°F' ? (v - 32) * 5 / 9 : v - 273.15; return b === '°C' ? c : b === '°F' ? c * 9 / 5 + 32 : c + 273.15; }
    var t = U[cat][1]; return v * t[a] / t[b];
  }
  MX.convert = conv;
  function converter() {
    var cat = 'len', sel = h('select', { class: 'mx-in' }, Object.keys(U).map(function (k) { return h('option', { value: k }, U[k][0]); }));
    var val = h('input', { class: 'mx-in', type: 'number', value: 1, style: 'width:110px' }), fa = h('select', { class: 'mx-in' }), fb = h('select', { class: 'mx-in' }), out = h('div', { style: 'font-size:22px;text-align:center;direction:ltr;word-break:break-all' });
    function fill() { cat = sel.value; var k = Object.keys(U[cat][1]); [fa, fb].forEach(function (s, i) { s.replaceChildren.apply(s, k.map(function (x) { return h('option', { value: x }, x); })); s.value = k[i === 0 ? 0 : Math.min(1, k.length - 1)]; }); upd(); }
    function upd() { var r = conv(cat, +val.value, fa.value, fb.value); out.textContent = isFinite(r) ? (+val.value) + ' ' + fa.value + ' = ' + (Math.round(r * 1e6) / 1e6) + ' ' + fb.value : '—'; }
    [sel, fa, fb].forEach(function (e) { e.onchange = e === sel ? fill : upd; }); val.oninput = upd;
    MX.modal(T('محوّل الوحدات', 'Unit converter'), h('div', { class: 'mx-card-b' }, sel, h('div', { class: 'mx-row' }, val, fa, h('span', null, '→'), fb), out, MX.btn(T('حط النتيجة في الرسالة', 'Put result in message'), function () { MX.insert(out.textContent); }, 'pri'))); fill();
  }
  MX.addTool({ id: 'units', group: 'tools', icon: '📐', ar: 'محوّل الوحدات (طول، وزن، حرارة، فدان…)', en: 'Unit converter', run: converter });
  MX.feature('units', 'محوّل وحدات: طول، وزن، حجم، مساحة (بالفدان)، بيانات، وقت، حرارة', 'Unit converter: length, weight, volume, area (incl. feddan), data, time, temperature');

  /* ---------- world clock ---------- */
  var ZONES = [['Africa/Cairo', T('القاهرة', 'Cairo')], ['Asia/Riyadh', T('الرياض', 'Riyadh')], ['Asia/Dubai', T('دبي', 'Dubai')], ['Europe/London', T('لندن', 'London')], ['Europe/Paris', T('باريس', 'Paris')], ['America/New_York', T('نيويورك', 'New York')], ['America/Los_Angeles', T('لوس أنجلوس', 'Los Angeles')], ['Asia/Tokyo', T('طوكيو', 'Tokyo')], ['Australia/Sydney', T('سيدني', 'Sydney')]];
  function zoneTxt(z, d) { return new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', weekday: 'short' }).format(d); }
  function clock() {
    var when = h('input', { class: 'mx-in', type: 'datetime-local' }), box = h('div', { class: 'mx-grid' });
    function paint() { var d = when.value ? new Date(when.value) : new Date(); box.replaceChildren.apply(box, ZONES.map(function (z) { var t = zoneTxt(z[0], d); return h('div', { class: 'mx-row', style: 'justify-content:space-between;padding:6px 10px;border:1px solid var(--border,#444);border-radius:12px' }, h('span', null, z[1]), h('b', { style: 'direction:ltr' }, t), MX.btn(T('أدخل', 'Insert'), function () { MX.insert(z[1] + ' ' + t); }, 'sm')); })); }
    when.onchange = paint; paint();
    MX.modal(T('ساعة العالم', 'World clock'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-lbl' }, T('اختار وقت من عندك (بتوقيتك) وشوف بيساوي كام في المدن التانية.', 'Pick a time in your timezone to see it in other cities.')), when, box));
  }
  MX.addTool({ id: 'clock', group: 'tools', icon: '🌍', ar: 'ساعة العالم وتحويل الوقت', en: 'World clock & time converter', run: clock });
  MX.feature('clock', 'ساعة العالم: 9 مدن مع تحويل أي وقت بتوقيتك', 'World clock: 9 cities with time conversion from your timezone');

  /* ---------- password generator ---------- */
  function passgen() {
    var len = h('input', { type: 'range', min: 8, max: 48, value: 16, style: 'flex:1' }), lv = h('b', null, '16'), out = h('div', { class: 'mx-in', style: 'direction:ltr;word-break:break-all;font-family:monospace;font-size:15px;min-height:42px' });
    var opt = { u: true, l: true, n: true, s: true }, ck = {};
    function gen() {
      var sets = { u: 'ABCDEFGHJKLMNPQRSTUVWXYZ', l: 'abcdefghijkmnopqrstuvwxyz', n: '23456789', s: '!@#$%^&*-_+=?' }, pool = '', req = [];
      Object.keys(sets).forEach(function (k) { if (ck[k].checked) { pool += sets[k]; req.push(sets[k]); } }); if (!pool) { out.textContent = '—'; return; }
      var n = +len.value, a = new Uint32Array(n + req.length), r = []; crypto.getRandomValues(a);
      for (var i = 0; i < n; i++) r.push(pool[a[i] % pool.length]);
      req.forEach(function (s, j) { r[a[n + j] % n] = s[a[j] % s.length]; });
      out.textContent = r.join(''); lv.textContent = n;
    }
    var chk = h('div', { class: 'mx-row' }, [['u', 'A-Z'], ['l', 'a-z'], ['n', '0-9'], ['s', '!@#']].map(function (x) { var c = h('input', { type: 'checkbox', checked: true, onchange: gen }); ck[x[0]] = c; return h('label', { class: 'mx-row' }, c, x[1]); }));
    len.oninput = gen;
    MX.modal(T('مولّد كلمات سر', 'Password generator'), h('div', { class: 'mx-card-b' }, h('div', { class: 'mx-row' }, h('span', null, T('الطول', 'Length')), len, lv), chk, out, h('div', { class: 'mx-row' }, MX.btn(T('جدّد', 'Regenerate'), gen), MX.btn(T('انسخ', 'Copy'), function () { copy(out.textContent); }, 'pri')), h('div', { class: 'mx-lbl' }, T('بتتولّد على جهازك ومبتتبعتش لأي مكان. متحطهاش في رسالة.', 'Generated on your device, never sent anywhere. Do not put it in a message.')))); gen();
  }
  MX.addTool({ id: 'passgen', group: 'privacy', icon: '🔑', ar: 'مولّد كلمات سر قوية', en: 'Strong password generator', run: passgen });
  MX.feature('passgen', 'مولّد كلمات سر عشوائية آمنة (8 لـ 48 حرف) على جهازك', 'Secure random password generator (8 to 48 chars), on-device');
});
