/* TTS Manager — bản web: ô ngày luôn hiện ngày/tháng/năm (dd/mm/yyyy).
 * Ô ngày có sẵn của trình duyệt hiện theo ngôn ngữ máy (máy tiếng Anh ra tháng/ngày/năm), dễ nhập nhầm ngày vào làm.
 * Cách làm: đặt một ô chữ dd/mm/yyyy lên trên; ô ngày gốc vẫn giữ giá trị yyyy-mm-dd cho app.js đọc như cũ,
 * và nằm ẩn dưới biểu tượng lịch ở mép phải để vẫn bấm chọn trên lịch được. */
(function () {
  'use strict';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toVN(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function toISO(txt) {
    txt = String(txt || '').trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(txt), d, mo, y;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else {
      m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(txt);
      if (!m) return '';
      d = +m[1]; mo = +m[2]; y = +m[3];
      if (y < 100) y += 2000;
    }
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function labelOf(inp) {
    var p = inp.previousElementSibling;
    return p && p.tagName === 'LABEL' ? p.textContent.replace(/\s+/g, ' ').trim() : 'Ngày';
  }

  function enhance(inp) {
    if (inp.dataset.vn) return;
    inp.dataset.vn = '1';
    var wrap = document.createElement('span');
    wrap.className = 'vn-date';
    var txt = document.createElement('input');
    txt.type = 'text';
    txt.className = inp.className;
    txt.inputMode = 'numeric';
    txt.autocomplete = 'off';
    txt.maxLength = 10;
    txt.placeholder = 'ngày/tháng/năm';
    txt.setAttribute('aria-label', labelOf(inp) + ', dạng ngày/tháng/năm');
    if (inp.style.cssText) { wrap.style.cssText = inp.style.cssText; inp.style.cssText = ''; }
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(txt);
    wrap.appendChild(inp);
    inp.classList.add('vn-date-pick');
    inp.tabIndex = -1;
    inp.setAttribute('aria-hidden', 'true');
    inp.title = 'Chọn trên lịch';
    txt.value = toVN(inp.value);

    function fromPicker() {
      if (document.activeElement !== txt || !toISO(txt.value)) txt.value = toVN(inp.value);
      txt.classList.remove('err');
    }
    inp.addEventListener('input', fromPicker);
    inp.addEventListener('change', fromPicker);

    txt.addEventListener('input', function (e) {
      var v = txt.value;
      var typing = !e.inputType || e.inputType.indexOf('delete') < 0;
      if (/^\d{8}$/.test(v)) v = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4);
      else if (typing && (/^\d{2}$/.test(v) || /^\d{1,2}\/\d{2}$/.test(v))) v += '/';
      if (v !== txt.value) txt.value = v;
      var iso = toISO(v);
      if (iso) {
        txt.classList.remove('err');
        if (inp.value !== iso) { inp.value = iso; fire(inp); }
      } else if (!v.trim() && inp.value) {
        inp.value = '';
        fire(inp);
      }
    });
    txt.addEventListener('blur', function () {
      var iso = toISO(txt.value);
      if (iso) txt.value = toVN(iso);
      else if (txt.value.trim()) txt.classList.add('err');
    });
    // app.js đánh dấu lỗi trên ô gốc (class "err"): hiện lên ô chữ
    new MutationObserver(function () {
      if (inp.classList.contains('err')) txt.classList.add('err');
    }).observe(inp, { attributes: true, attributeFilter: ['class'] });
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches('input[type="date"]')) return enhance(root);
    var list = root.querySelectorAll('input[type="date"]:not([data-vn])');
    for (var i = 0; i < list.length; i++) enhance(list[i]);
  }
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var added = muts[i].addedNodes;
      for (var j = 0; j < added.length; j++) scan(added[j]);
    }
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
  window.TTSDate = { toVN: toVN, toISO: toISO };
})();
