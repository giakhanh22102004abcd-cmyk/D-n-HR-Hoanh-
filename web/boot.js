/* TTS Manager — bản web trực tuyến.
 * Chạy trước app.js: chọn nơi lưu dữ liệu rồi mới nạp app.js.
 *   1. Trang Claude (artifact) có db: lưu theo tài khoản người dùng, mỗi người một vùng riêng
 *      (data/users/<id>/...), mở trên máy nào cũng thấy cùng dữ liệu.
 *   2. Không có db (trang tự host, hoặc chưa đăng nhập): lưu trong trình duyệt (localStorage).
 *   3. Trình duyệt chặn cả hai: chỉ giữ trong phiên, có báo cho người dùng.
 * app.js đọc/ghi qua window.TTSStore (giao diện giống localStorage, đồng bộ),
 * nên phần lõi ứng dụng không phải sửa. */
(function () {
  'use strict';
  var mem = {};
  var KEY_DATA = 'tts-manager-v1';
  var PART = 150000;           // ký tự mỗi phần (base64 ASCII ⇒ ~150 KB, dưới trần 256 KiB/tài liệu)
  var host = window.claude && typeof window.claude.use === 'function' ? 'artifact' : 'web';
  var mode = 'memory';         // 'account' | 'browser' | 'memory'
  var ls = null;
  try { ls = window.localStorage; ls.setItem('tts-probe', '1'); ls.removeItem('tts-probe'); } catch (e) { ls = null; }

  var db = null, base = null, meta = null, dirty = false, writing = false, timer = null, failed = false, retries = 0, waitRetry = false;
  var baseText = null;          // bản chung gần nhất với nơi lưu (lần đọc / ghi trước): mốc để gộp ba chiều
  var me = 'w' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);  // tên của tab này khi giữ khoá ghi

  var store = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem: function (k, v) {
      v = String(v);
      if (mem[k] === v) return;
      mem[k] = v;
      if (mode === 'browser') { try { ls.setItem(k, v); } catch (e) { note('Trình duyệt đã hết chỗ lưu. Hãy Sao lưu trong Cài đặt để giữ dữ liệu.'); } }
      else if (mode === 'account') schedule();
    },
    removeItem: function (k) {
      delete mem[k];
      if (mode === 'browser') { try { ls.removeItem(k); } catch (e) {} }
      else if (mode === 'account') schedule();
    }
  };
  window.TTSStore = store;
  window.TTS_HOST = host;
  document.documentElement.classList.add('host-' + host);

  function note(msg) {
    var t = document.getElementById('toasts');
    if (!t) return;
    var d = document.createElement('div');
    d.className = 'toast error';
    d.textContent = msg;
    t.appendChild(d);
    setTimeout(function () { d.remove(); }, 7000);
  }

  // ---------- nén để vừa tài liệu ----------
  function b64(buf) {
    var s = '', a = new Uint8Array(buf), i;
    for (i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(s) {
    var b = atob(s), a = new Uint8Array(b.length), i;
    for (i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  var canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  function pack(text) {
    if (!canZip) return Promise.resolve({ enc: 'raw', body: text });
    var cs = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(cs).arrayBuffer().then(function (buf) { return { enc: 'gz64', body: b64(buf) }; });
  }
  function unpack(enc, body) {
    if (enc !== 'gz64') return Promise.resolve(body);
    var ds = new Blob([unb64(body)]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(ds).text();
  }

  // ---------- lưu theo tài khoản (db) ----------
  // Tài liệu nằm trong data/users/<id>/ — vùng riêng của từng người, kể cả chủ trang cũng không đọc được.
  // tts-meta: { slot, parts: n, enc, savedAt }. Mỗi lần lưu ghi các phần vào một ô mới (tts-<slot><i>, slot riêng
  // cho lần lưu đó) rồi mới đổi meta, nên lỡ mất mạng giữa chừng thì bản cũ vẫn nguyên, và hai nơi lỡ ghi cùng lúc
  // không ghi đè phần của nhau. Đổi meta xong mới xoá ô cũ. (Bản cũ dùng hai ô cố định 'a' / 'b'; vẫn đọc được.)
  function partRef(slot, i) { return base.doc('tts-' + slot + i); }
  function drop(slot, n) {
    for (var i = 0; i < n; i++) {
      var ref = partRef(slot, i);
      if (typeof ref.delete === 'function') { try { Promise.resolve(ref.delete()).catch(function () {}); } catch (e) {} }
    }
  }

  function loadAccount() {
    return base.doc('tts-meta').get().then(function (snap) {
      if (!snap.exists) return null;
      meta = snap.data();
      var jobs = [];
      for (var i = 0; i < meta.parts; i++) jobs.push(partRef(meta.slot, i).get());
      return Promise.all(jobs).then(function (snaps) {
        var body = snaps.map(function (s) { return s.exists ? s.data().b : ''; }).join('');
        return unpack(meta.enc, body);
      }).then(function (text) {
        var obj = JSON.parse(text);
        Object.keys(obj).forEach(function (k) { if (typeof obj[k] === 'string') mem[k] = obj[k]; });
        baseText = typeof mem[KEY_DATA] === 'string' ? mem[KEY_DATA] : null;
        return true;
      });
    });
  }

  // ---------- gộp với dữ liệu do tab / máy khác ghi ----------
  // Mỗi lần ghi, tts-meta đổi savedAt. Thấy savedAt khác lần mình đọc/ghi gần nhất nghĩa là nơi khác vừa lưu:
  // tải bản đó về rồi gộp (TTSAbsorb trong app.js): theo từng ô của mỗi hồ sơ, lấy bản chung gần nhất (baseText)
  // làm mốc, nên hai nơi sửa hai ô khác nhau của cùng một hồ sơ đều được giữ; cùng sửa một ô thì bản sửa sau thắng.
  // Báo thay đổi: theo dõi tts-meta (onSnapshot) nên nơi khác vừa lưu là trang cập nhật ngay; không theo dõi được
  // thì 30 giây xem lại một lần.
  var checking = false, pendingPull = false, outgoing = null, live = false, ticks = 0, pullFails = 0;
  function remoteMeta() {
    return base.doc('tts-meta').get().then(function (snap) {
      var m = snap.exists ? snap.data() : null;
      return m && (!meta || m.savedAt !== meta.savedAt) ? m : null;
    });
  }
  function absorb(m) {
    var jobs = [];
    for (var i = 0; i < m.parts; i++) jobs.push(partRef(m.slot, i).get());
    return Promise.all(jobs).then(function (snaps) {
      return unpack(m.enc, snaps.map(function (s) { return s.exists ? s.data().b : ''; }).join(''));
    }).then(function (text) {
      var remote = JSON.parse(text)[KEY_DATA];
      meta = m;
      if (typeof remote !== 'string') return false;
      var res = window.TTSAbsorb ? window.TTSAbsorb(remote, baseText) : null;
      if (!res) return false;
      mem[KEY_DATA] = res.text;
      baseText = remote;
      return res.ahead;  // bên này còn thay đổi bên kia chưa có: cần ghi
    });
  }
  function pull() {
    if (mode !== 'account' || failed) return;
    if (checking || writing || document.hidden) { pendingPull = true; return; }
    pendingPull = false;
    checking = true;
    remoteMeta().then(function (m) { return m ? absorb(m) : false; }).then(function (needWrite) {
      if (needWrite) schedule();
    }).then(function () { pullFails = 0; }, function () {
      if (++pullFails <= 3) setTimeout(pull, 3000 * pullFails);  // đọc lỡ lúc nơi khác vừa thay bản mới: đọc lại
    }).then(function () {
      checking = false;
      if (pendingPull && !writing) pull();
    });
  }
  function watch() {
    var ref = base.doc('tts-meta');
    if (typeof ref.onSnapshot !== 'function') return;
    try {
      ref.onSnapshot(function (snap) {
        live = true;
        var m = snap && snap.exists ? snap.data() : null;
        if (!m || m.savedAt === outgoing || (meta && m.savedAt === meta.savedAt)) return;  // chính mình vừa ghi
        pull();
      }, function () { live = false; setTimeout(watch, 60000); });
    } catch (e) { live = false; }
  }

  // ---------- khoá ghi ----------
  // Trước khi ghi, giữ khoá ngắn hạn trên tts-lock (acquire): tab / máy khác muốn ghi cùng lúc phải chờ khoá hết hạn,
  // rồi đọc bản mới nhất và gộp. Ghi xong rút hạn khoá còn 1 giây để nơi khác không phải chờ lâu.
  // Nền tảng không cấp khoá (bản cũ) hoặc chờ quá lâu thì vẫn ghi như trước: trước khi ghi luôn gộp với bản mới nhất.
  function lease(ms) {
    var ref = base.doc('tts-lock');
    if (typeof ref.acquire !== 'function') return Promise.resolve(null);
    try { return Promise.resolve(ref.acquire({ holder: me, ttlMs: ms })); } catch (e) { return Promise.resolve(null); }
  }
  function lock() {
    var tries = 0;
    function attempt() {
      return lease(15000).then(function (r) {
        if (!r) return false;
        if (r.acquired) return true;
        if (++tries > 10) return false;
        var left = r.expiresAt ? Date.parse(r.expiresAt) - Date.now() : 1000;
        var wait = Math.min(3000, Math.max(250, isNaN(left) ? 1000 : left)) + Math.random() * 250;
        return new Promise(function (res) { setTimeout(res, wait); }).then(attempt);
      }, function () { return false; });
    }
    return attempt();
  }
  function unlock() { lease(1000).catch(function () {}); }

  function schedule() {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(flush, 1200);
  }

  function flush() {
    if (!dirty || writing || failed) return;
    if (checking) { clearTimeout(timer); timer = setTimeout(flush, 600); return; }
    dirty = false;
    writing = true;
    var held = false;
    lock().then(function (h) {
      held = h;
      return remoteMeta();
    }).then(function (m) { return m ? absorb(m) : false; }).then(function () {
      var prev = meta, sent = mem[KEY_DATA];
      var slot = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '-';
      return pack(JSON.stringify(mem)).then(function (p) {
        var n = Math.max(1, Math.ceil(p.body.length / PART)), i = 0;
        function next() {
          if (i >= n) return Promise.resolve();
          var j = i++;
          return partRef(slot, j).set({ b: p.body.slice(j * PART, (j + 1) * PART) }).then(next);
        }
        return next().then(function () {
          return base.doc('tts-meta').get();
        }).then(function (snap) {
          // Nơi khác vừa lưu trong lúc mình ghi (mạng chậm, khoá hết hạn giữa chừng): không đổi meta,
          // bỏ các phần vừa ghi, lát nữa đọc bản đó, gộp rồi ghi lại.
          var cur = snap.exists ? snap.data() : null;
          if ((cur && cur.savedAt) !== (prev && prev.savedAt)) { drop(slot, n); dirty = true; return; }
          var m = { slot: slot, parts: n, enc: p.enc, savedAt: new Date().toISOString() };
          outgoing = m.savedAt;
          return base.doc('tts-meta').set(m).then(function () {
            meta = m; retries = 0;
            baseText = typeof sent === 'string' ? sent : baseText;
            if (prev) drop(prev.slot, prev.parts);
          });
        });
      });
    }).catch(function (e) {
      var code = String((e && (e.code || e.name)) || '');
      if (/perm|denied|forbid|grant|revok|unauth|read.?only/i.test(code)) {
        failed = true;
        note('Bạn đang mở trang ở chế độ chỉ xem nên thay đổi không được lưu. Hãy xuất CSV trước khi đóng trang.');
      } else if (/quota|size|large|limit/i.test(code)) {
        failed = true;
        note('Dữ liệu đã quá nhiều để lưu tiếp. Hãy Sao lưu hoặc xuất CSV để giữ dữ liệu.');
      } else if (++retries <= 5) {
        dirty = true;  // lỗi tạm thời (mạng, chưa đọc được bản mới nhất): thử lại sau, giãn dần; chưa gộp được thì chưa ghi
        waitRetry = true;
        setTimeout(function () { waitRetry = false; flush(); }, 4000 * retries);
      } else {
        note('Chưa lưu được thay đổi, có thể do mất mạng. Đừng đóng trang: hãy Sao lưu hoặc xuất CSV trước.');
      }
    }).then(function () {
      if (held) unlock();
      writing = false;
      if (dirty && !failed && !waitRetry) schedule();
      else if (pendingPull) pull();
    });
  }

  window.addEventListener('pagehide', function () { if (dirty) flush(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (dirty) flush(); }
    else pull();  // quay lại tab: lấy thay đổi từ nơi khác
  });
  window.addEventListener('focus', pull);
  // Không theo dõi được thì 30 giây xem lại một lần; đang theo dõi thì 2 phút xem lại một lần cho chắc.
  setInterval(function () { ticks++; if (!live || ticks % 4 === 0) pull(); }, 30000);

  // ---------- tải tệp xuống ----------
  var downloads = null;
  // app.js gọi hàm này thay cho <a download>; trả true nếu đã xử lý.
  window.TTSSave = function (filename, blob) {
    if (host !== 'artifact') return false;
    if (/\.gs$/i.test(filename)) filename += '.txt';
    if (!downloads) { note('Trang này chưa cho tải tệp. Hãy dùng nút Sao chép.'); return true; }
    downloads.save({ filename: filename, data: blob }).catch(function (e) {
      if (e && e.code !== 'declined') note('Không tải được tệp. Hãy thử lại.');
    });
    return true;
  };

  // ---------- khởi động ----------
  function label() {
    return mode === 'account' ? 'Lưu theo tài khoản' : mode === 'browser' ? 'Lưu trên trình duyệt này' : 'Chưa lưu được';
  }
  function start() {
    window.TTS_STORE = mode;
    window.TTS_STORE_LABEL = label();
    var s = document.createElement('script');
    s.src = 'app.js';
    document.body.appendChild(s);
    if (mode === 'memory') setTimeout(function () { note('Trang này chưa lưu được dữ liệu: đóng trang sẽ mất thay đổi. Hãy xuất CSV trước khi đóng.'); }, 1500);
  }
  function useBrowser() {
    if (ls) {
      mode = 'browser';
      [KEY_DATA, 'tts-manager-prefs'].forEach(function (k) { var v = ls.getItem(k); if (v !== null) mem[k] = v; });
    }
    start();
  }

  if (host !== 'artifact') return useBrowser();

  var waited = false;
  var guard = setTimeout(function () { waited = true; useBrowser(); }, 10000);
  Promise.all([window.claude.use('db'), window.claude.use('user'), window.claude.use('downloads')]).then(function (r) {
    downloads = r[2];
    if (!r[0] || !r[1]) return null;
    return Promise.resolve(r[1].id()).then(function (id) {
      if (!id) return null;
      db = r[0];
      base = db.collection('data/users/' + id);
      return loadAccount().then(function () { return true; });
    });
  }).then(function (ok) {
    if (waited) return;
    clearTimeout(guard);
    if (ok) { mode = 'account'; start(); watch(); } else useBrowser();
  }).catch(function () {
    if (waited) return;
    clearTimeout(guard);
    useBrowser();
  });
})();
