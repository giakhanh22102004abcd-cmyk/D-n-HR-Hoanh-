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
  // tts-meta: { slot: 'a'|'b', parts: n, enc, savedAt }. Ghi các phần vào ô đang KHÔNG dùng rồi mới đổi meta,
  // nên lỡ mất mạng giữa chừng thì bản cũ vẫn nguyên.
  function partRef(slot, i) { return base.doc('tts-' + slot + i); }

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
        return true;
      });
    });
  }

  // ---------- gộp với dữ liệu do tab / máy khác ghi ----------
  // Mỗi lần ghi, tts-meta đổi savedAt. Thấy savedAt khác lần mình đọc/ghi gần nhất nghĩa là nơi khác vừa lưu:
  // tải bản đó về, gộp theo từng hồ sơ (bản sửa sau thắng, hồ sơ đã xoá giữ là đã xoá — hàm N() của app.js),
  // rồi mới ghi. Nhờ vậy hai tab hay hai máy cùng mở không xoá mất phần sửa của nhau.
  var checking = false;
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
      var res = window.TTSAbsorb ? window.TTSAbsorb(remote) : null;
      if (!res) return false;
      mem[KEY_DATA] = res.text;
      return res.ahead;  // bên này còn thay đổi bên kia chưa có: cần ghi
    });
  }
  function pull() {
    if (mode !== 'account' || checking || writing || failed || document.hidden) return;
    checking = true;
    remoteMeta().then(function (m) { return m ? absorb(m) : false; }).then(function (needWrite) {
      if (needWrite) schedule();
    }).catch(function () {}).then(function () { checking = false; });
  }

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
    remoteMeta().then(function (m) { return m ? absorb(m) : false; }).catch(function () { return false; }).then(function () {
      var slot = meta && meta.slot === 'a' ? 'b' : 'a';
      return pack(JSON.stringify(mem)).then(function (p) {
      var n = Math.max(1, Math.ceil(p.body.length / PART)), i = 0;
      function next() {
        if (i >= n) return Promise.resolve();
        var j = i++;
        return partRef(slot, j).set({ b: p.body.slice(j * PART, (j + 1) * PART) }).then(next);
      }
      return next().then(function () {
        var m = { slot: slot, parts: n, enc: p.enc, savedAt: new Date().toISOString() };
        return base.doc('tts-meta').set(m).then(function () { meta = m; retries = 0; });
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
        dirty = true;  // lỗi tạm thời (mạng): thử lại sau, giãn dần
        waitRetry = true;
        setTimeout(function () { waitRetry = false; flush(); }, 4000 * retries);
      } else {
        note('Chưa lưu được thay đổi, có thể do mất mạng. Đừng đóng trang: hãy Sao lưu hoặc xuất CSV trước.');
      }
    }).then(function () {
      writing = false;
      if (dirty && !failed && !waitRetry) schedule();
    });
  }

  window.addEventListener('pagehide', function () { if (dirty) flush(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (dirty) flush(); }
    else pull();  // quay lại tab: lấy thay đổi từ nơi khác
  });
  window.addEventListener('focus', pull);
  setInterval(pull, 30000);  // đang mở trang: 30 giây xem nơi khác có lưu gì mới không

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
    if (ok) { mode = 'account'; start(); } else useBrowser();
  }).catch(function () {
    if (waited) return;
    clearTimeout(guard);
    useBrowser();
  });
})();
