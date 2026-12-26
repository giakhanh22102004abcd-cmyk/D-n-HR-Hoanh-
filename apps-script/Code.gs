/* ==========================================================================
 * TTS Engine — lõi tính toán dùng chung cho Web App, bản Windows và Apps Script
 * - Ngày được biểu diễn dạng chuỗi 'YYYY-MM-DD' để không lệch múi giờ.
 * - Lịch tuần: mảng 7 phần tử (0 = Thứ 2 … 6 = Chủ nhật), mỗi phần tử [sáng, chiều].
 * ========================================================================== */
(function (root) {
  'use strict';

  var MS_DAY = 86400000;
  var DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  var DAY_NAMES = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];

  var STATUS = {
    end_today:     { label: 'Kết thúc hôm nay', tone: 'red-s',   order: 0 },
    onboard_today: { label: 'Onboard hôm nay',  tone: 'teal',    order: 1 },
    ending:        { label: 'Sắp kết thúc',     tone: 'red',     order: 2 },
    soon_onboard:  { label: 'Sắp onboard',      tone: 'teal',    order: 3 },
    missing:       { label: 'Thiếu dữ liệu',    tone: 'amber',   order: 4 },
    active:        { label: 'Đang thực tập',    tone: 'green',   order: 5 },
    waiting:       { label: 'Chờ onboard',      tone: 'teal-o',  order: 6 },
    done:          { label: 'Đã hoàn thành',    tone: 'blue',    order: 8 },
    stopped:       { label: 'Đã dừng',          tone: 'gray',    order: 9 }
  };

  /** Lịch nghỉ lễ chuẩn (theo lịch của cán bộ, công chức). HR có thể thêm/xoá trong app hoặc tab "Ngày lễ". */
  var DEFAULT_HOLIDAYS = [
    ['2026-01-01', 'Tết Dương lịch'],
    ['2026-02-14', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-15', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-16', 'Tết Nguyên đán Bính Ngọ'],
    ['2026-02-17', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-18', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-19', 'Tết Nguyên đán Bính Ngọ'],
    ['2026-02-20', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-21', 'Tết Nguyên đán Bính Ngọ'], ['2026-02-22', 'Tết Nguyên đán Bính Ngọ'],
    ['2026-04-26', 'Giỗ Tổ Hùng Vương'], ['2026-04-27', 'Nghỉ bù Giỗ Tổ Hùng Vương'],
    ['2026-04-30', 'Ngày Chiến thắng 30/4'], ['2026-05-01', 'Quốc tế Lao động 1/5'],
    ['2026-08-31', 'Quốc khánh (hoán đổi ngày làm việc)'], ['2026-09-01', 'Quốc khánh'], ['2026-09-02', 'Quốc khánh 2/9'],
    ['2026-11-24', 'Ngày Văn hoá Việt Nam'],
    ['2027-01-01', 'Tết Dương lịch'],
    ['2027-02-04', 'Tết Nguyên đán Đinh Mùi'], ['2027-02-05', 'Tết Nguyên đán Đinh Mùi'], ['2027-02-06', 'Tết Nguyên đán Đinh Mùi'],
    ['2027-02-07', 'Tết Nguyên đán Đinh Mùi'], ['2027-02-08', 'Tết Nguyên đán Đinh Mùi'], ['2027-02-09', 'Tết Nguyên đán Đinh Mùi'],
    ['2027-02-10', 'Tết Nguyên đán Đinh Mùi'],
    ['2027-04-16', 'Giỗ Tổ Hùng Vương'],
    ['2027-04-30', 'Ngày Chiến thắng 30/4'], ['2027-05-01', 'Quốc tế Lao động 1/5'], ['2027-05-03', 'Nghỉ bù Quốc tế Lao động'],
    ['2027-07-27', 'Ngày Thương binh – Liệt sĩ (kiểm tra lại khi luật có hiệu lực)'],
    ['2027-09-02', 'Quốc khánh 2/9'], ['2027-09-03', 'Quốc khánh'],
    ['2027-11-24', 'Ngày Văn hoá Việt Nam']
  ].map(function (x) { return { date: x[0], name: x[1] }; });

  var CHECKLIST = {
    onboard: [
      { key: 'seat', label: 'Chỗ ngồi & thiết bị' },
      { key: 'account', label: 'Tài khoản, email' },
      { key: 'docs', label: 'Tài liệu đào tạo' },
      { key: 'mentor', label: 'Người hướng dẫn, đón tiếp' }
    ],
    offboard: [
      { key: 'review', label: 'Nghiệm thu, đánh giá' },
      { key: 'cert', label: 'Giấy xác nhận thực tập' },
      { key: 'retain', label: 'Xem xét giữ chân' },
      { key: 'replace', label: 'Kế hoạch tuyển thay thế' },
      { key: 'handover', label: 'Thu hồi tài khoản, bàn giao' }
    ]
  };

  /* ----------------------------- Ngày tháng ----------------------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toUTC(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function fromUTC(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function isISO(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-'), m = +p[1], d = +p[2];
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    return fromUTC(toUTC(s)) === s;
  }
  function addDays(iso, n) { return fromUTC(toUTC(iso) + n * MS_DAY); }
  function diffDays(a, b) { return Math.round((toUTC(b) - toUTC(a)) / MS_DAY); } // b − a
  function weekday(iso) { return (new Date(toUTC(iso)).getUTCDay() + 6) % 7; }   // 0 = Thứ 2
  function startOfWeek(iso) { return addDays(iso, -weekday(iso)); }
  function localISO(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function minISO(a, b) { return a < b ? a : b; }
  function maxISO(a, b) { return a > b ? a : b; }

  /** Nhận Date, 'YYYY-MM-DD', 'DD/MM/YYYY', 'D-M-YY', số serial của Sheet… trả về 'YYYY-MM-DD' hoặc '' */
  function parseDate(v) {
    if (v === null || v === undefined || v === '') return '';
    if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? '' : localISO(v);
    if (typeof v === 'number' && v > 20000 && v < 80000) return fromUTC(Date.UTC(1899, 11, 30) + Math.round(v) * MS_DAY);
    var s = String(v).trim();
    if (!s) return '';
    var m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (m) { var iso = m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]); return isISO(iso) ? iso : ''; }
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
    if (m) {
      var y = +m[3]; if (y < 100) y += 2000;
      var iso2 = y + '-' + pad(+m[2]) + '-' + pad(+m[1]);
      return isISO(iso2) ? iso2 : '';
    }
    return '';
  }
  function fmtDate(iso, withWeekday) {
    if (!isISO(iso)) return '';
    var p = iso.split('-');
    var s = p[2] + '/' + p[1] + '/' + p[0];
    return withWeekday ? DAY_NAMES[weekday(iso)] + ', ' + s : s;
  }
  function fmtShort(iso) { if (!isISO(iso)) return ''; var p = iso.split('-'); return p[2] + '/' + p[1]; }

  function stripVN(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  }

  /* ------------------------------ Lịch tuần ------------------------------ */
  function emptyGrid() { var g = []; for (var i = 0; i < 7; i++) g.push([false, false]); return g; }
  function cloneGrid(g) { return g ? g.map(function (d) { return [!!d[0], !!d[1]]; }) : null; }
  function normGrid(g) {
    if (!g || !g.length) return null;
    var out = emptyGrid(), any = false;
    for (var i = 0; i < 7; i++) {
      var d = g[i] || [];
      out[i][0] = !!d[0]; out[i][1] = !!d[1];
      if (out[i][0] || out[i][1]) any = true;
    }
    return any ? out : null;
  }
  function gridCount(g) {
    if (!g) return 0;
    var c = 0; for (var i = 0; i < 7; i++) c += (g[i][0] ? 1 : 0) + (g[i][1] ? 1 : 0);
    return c;
  }
  function gridPreset(name) {
    var g = emptyGrid();
    for (var i = 0; i < 5; i++) {
      if (name === 'full' || name === 'am') g[i][0] = true;
      if (name === 'full' || name === 'pm') g[i][1] = true;
    }
    return g;
  }
  /** Khi chỉ biết "số buổi/tuần" mà không biết buổi nào → lịch ước tính */
  function gridFromCount(n) {
    n = Math.max(0, Math.min(14, Math.round(+n || 0)));
    if (!n) return null;
    var order = [];
    for (var i = 0; i < 5; i++) order.push([i, 0]);
    for (i = 0; i < 5; i++) order.push([i, 1]);
    order.push([5, 0], [5, 1], [6, 0], [6, 1]);
    var g = emptyGrid();
    for (var k = 0; k < n; k++) g[order[k][0]][order[k][1]] = true;
    return g;
  }
  function formatGrid(g) {
    if (!g) return '';
    var parts = [];
    for (var i = 0; i < 7; i++) {
      var s = g[i][0], c = g[i][1];
      if (s && c) parts.push(DAY_LABELS[i] + ' S+C');
      else if (s) parts.push(DAY_LABELS[i] + ' S');
      else if (c) parts.push(DAY_LABELS[i] + ' C');
    }
    return parts.join(', ');
  }
  /**
   * Đọc lịch viết tay: "T2 S+C, T3 S", "Sáng thứ 2, 4, 6", "T2-T6 8h-12h", "T2 → T6 trừ T4", "Thứ Hai sáng, thứ Tư chiều"…
   * Đọc nhầm một lịch là ra sai ngày kết thúc mà không ai biết. Vì vậy gặp chữ không hiểu, hay câu có hai cách hiểu, thì trả
   * về null: hồ sơ hiện "Thiếu dữ liệu" và người dùng tự tích lịch.
   */
  function parseGrid(text) {
    if (!text) return null;
    if (Array.isArray(text)) return normGrid(text);
    var full = String(text).normalize('NFC').toLowerCase(), src = stripVN(full), i = 0, bare = false;
    if (/[+\-–—~\/&→>]\s*$/.test(src)) return null;               // câu bị cắt ngang: "T2 S+", "T2-"
    var DAY = { hai: 0, ba: 1, tu: 2, nam: 3, sau: 4, bay: 5 }, ACCENT = { hai: 'hai', ba: 'ba', tu: 'tư', nam: 'năm', sau: 'sáu', bay: 'bảy' };
    var TO = '(?:->|=>|→|~|[-–—]|den|toi)';
    var CLOCK = '(\\d{1,2})(?:\\s*(?:h|gio|g)\\s*(\\d{2})?|:(\\d{2}))?\\s*(?:phut|ph|p)?', HOURS = new RegExp('^' + CLOCK + '\\s*' + TO + '\\s*' + CLOCK + '(?!\\d)');
    function take(re) { var m = re.exec(src.slice(i)); if (m) i += m[0].length; return m; }
    /** Một ngày. inList: đang ở trong một danh sách ("thứ 2, 4, tư") nên con số hay chữ đứng một mình cũng là ngày. */
    function day(inList) {
      var m = take(/^(?:chu\s*nhat|cn)(?![a-z])/);
      bare = false;
      if (m) return 6;
      if ((m = take(/^(?:thu|t)\s*\.?\s*([2-7])(?!\d)/))) return m[1] - 2;
      if ((m = take(/^thu\s*(hai|ba|tu|nam|sau|bay)(?![a-z])/))) return DAY[m[1]];
      if (!inList || HOURS.test(src.slice(i)) && /[hg:]/.test(HOURS.exec(src.slice(i))[0])) return -1;
      if ((m = take(/^([2-7])(?!\d|:\d\d|\s*(?:h(?![a-z])|g(?![a-z])|gio|b\b|buoi(?!\s*(?:sang|chieu))|ngay|tuan))/))) { bare = true; return m[1] - 2; }
      m = /^(hai|ba|tu|nam|sau|bay)(?![a-z])/.exec(src.slice(i));
      if (m && full.substr(i, m[1].length) === ACCENT[m[1]]) { i += m[1].length; bare = true; return DAY[m[1]]; }
      return -1;
    }
    /** Danh sách ngày: "T2-T6", "thứ 2, 4, 6", "T246". parts: số mục ngăn bằng dấu phẩy, "và"…; range: có khoảng ngày. */
    function dayList() {
      var from = i, d = day(false), m, back, next;
      if (d < 0) {
        m = /^t([2-7]{2,6})(?!\d)/.exec(src.slice(i));
        if (!m || m[1] !== m[1].split('').sort().filter(function (c, k, a) { return c !== a[k - 1]; }).join('')) return null;
        i += m[0].length;
        return { days: m[1].split('').map(function (c) { return c - 2; }), parts: 1 };
      }
      var out = { days: [d], parts: 1 };
      for (;;) {
        back = i;
        if (take(/^[^\S\n]*(?:->|=>|→|~|[-–—]|den|toi)[^\S\n]*/) && full.slice(back, i).indexOf('tối') < 0 && (next = day(true)) >= 0) {
          if (next <= d) { i = from; return null; }
          for (d++; d <= next; d++) out.days.push(d);
          d = next;
          out.range = true;
          continue;
        }
        i = back;
        if (take(/^[^\S\n]*(?:[,\/&+.]|va(?![a-z]))?[^\S\n]*/) && i > back && (next = day(true)) >= 0) { out.days.push(d = next); out.parts++; out.unit = bare; continue; }
        i = back;
        return out;
      }
    }
    /** Buổi: 1 sáng, 2 chiều, 3 cả ngày; 0 không phải buổi; -1 là giờ không xếp được vào sáng hay chiều. */
    function part() {
      var m = HOURS.exec(src.slice(i)), a, b;
      if (m && /[hg:]/.test(m[0])) {
        i += m[0].length;
        a = +m[1] + (m[2] || m[3] || 0) / 60; b = +m[4] + (m[5] || m[6] || 0) / 60;
        return b <= a || a < 6 || b > 19 ? -1 : b <= 13.5 && a < 12 ? 1 : a >= 11.5 ? 2 : a <= 10 && b >= 15 ? 3 : -1;
      }
      if (/[a-z]/.test(src.charAt(i - 1))) return 0;
      if (take(/^(?:ca\s*ngay|nguyen\s*ngay|full\s*day|sang\s*(?:va|[+,\/&-])?\s*chieu|s\s*[+\/&-]\s*c|c\s*[+\/&-]\s*s|sc|cs)(?![a-z])/)) return 3;
      if (take(/^(?:sang|am|s)(?![a-z])/)) return 1;
      if (take(/^(?:chieu|pm|c)(?![a-z])/)) return 2;
      return 0;
    }

    var seq = [], off = [], count = 0, countDays = 0, partTime = false, comma = false, colon = false, m, list, p, last;
    function put(kind, value) {
      last = seq[seq.length - 1];
      if (last && last.kind === kind && kind === 'part') last.value |= value;
      else if (last && last.kind === kind && kind === 'days') { last.value = last.value.concat(value.days); last.parts += value.parts; last.range = last.range || value.range; last.unit = false; }
      else if (kind === 'days') seq.push({ kind: kind, value: value.days, parts: value.parts, range: value.range, unit: value.unit, comma: comma });
      else if (!(kind === 'cut' && (!last || last.kind === 'cut'))) seq.push({ kind: kind, value: value, comma: comma, colon: colon });
      comma = colon = false;
    }
    while (i < src.length) {
      if (take(/^nghi\s*trua/)) { take(/^[\s:(]*(?:tu\s*)?/); m = HOURS.exec(src.slice(i)); if (m) i += m[0].length; continue; }
      if ((m = take(/^(\d{1,2})\s*(?:buoi(?!\s*(?:sang|chieu))|b)(?:\s*(?:\/|mot|moi|1)?\s*tuan)?(?![a-z])/))) { count = +m[1]; continue; }
      if ((m = take(/^(\d)\s*ngay\s*(?:\/|mot|moi|1)?\s*tuan(?![a-z])/))) { countDays = +m[1]; continue; }
      if ((list = dayList())) { put('days', list); continue; }
      if ((p = part())) { if (p < 0) return null; put('part', p); continue; }
      if (/[a-z]/.test(src.charAt(i - 1)) && /[a-z]/.test(src.charAt(i))) return null;
      if (take(/^(?:ngoai\s*tru|tru|nghi|off|khong(?:\s+(?:di|lam|hoc|co|dang\s*ky))*)(?![a-z])/)) { put('not'); continue; }
      if (take(/^(?:\s*[;\n|]\s*|\.(?=\s|$))+/)) { put('cut'); continue; }
      if (take(/^(?:part[\s-]*time|ban\s*thoi\s*gian)(?![a-z])/)) { partTime = true; continue; }
      if (take(/^(?:full[\s-]*time|toan\s*thoi\s*gian|buoi|ca(?=\s*(?:sang|chieu))|cac|ngay|lich|dang\s*ky|lam|di|hoc|hang\s*tuan|trong\s*tuan|co\s*dinh|linh\s*(?:dong|hoat)|online|onl|offline|tai|cong\s*ty|van\s*phong|vp|remote|wfh|o|nha|du\s*kien|tts|vao)(?![a-z])/)) continue;
      if (full.substr(i, 2) === 'từ' && take(/^tu(?![a-z])/)) continue;
      if ((m = take(/^(?:[\s,:()\[\]\/&+\-–—*"'.]|va(?![a-z]))+/))) { comma = comma || /[,&+v]/.test(m[0]); colon = colon || /[:(]/.test(m[0]); continue; }
      return null;                                               // chữ hay số không hiểu
    }

    // "trừ T4", "không đi chiều T5", "T3 nghỉ": lấy ra khỏi chuỗi, để dành trừ sau cùng.
    for (var k = 0; k < seq.length; k++) {
      if (seq[k].kind !== 'not') continue;
      var a = k + 1, mask = 0, days = null;
      if (seq[a] && seq[a].kind === 'part') mask = seq[a++].value;
      if (seq[a] && seq[a].kind === 'days') {
        days = seq[a++].value;
        if (!mask && seq[a] && seq[a].kind === 'part' && !(seq[a + 1] && seq[a + 1].kind === 'days')) mask = seq[a++].value;
        seq.splice(k, a - k);
      } else {
        if (mask || !seq[k - 1] || seq[k - 1].kind !== 'days' || seq[k - 1].parts > 1) return null;
        days = seq[k - 1].value;
        seq.splice(k - 1, 2);
        k--;
      }
      off.push({ days: days, mask: mask || 3 });
      k--;
    }

    // Mỗi đoạn hoặc viết ngày trước ("T2, T3 sáng; T4 chiều"), hoặc viết buổi trước ("Sáng T2, chiều T3").
    var groups = [], seg = [], lone = 0, carried = 0, partFirst = false;
    /**
     * "T2-T6, T7 sáng", "T2, T3, T4, T5, T6, T7 sáng": chữ "sáng" chỉ cho T7 hay cho tất cả? Không đoán.
     * "T2, T4, T7: sáng" và "T3,5,7 chiều" thì rõ là cho cả danh sách; buổi đứng trước ("Sáng T2, T4, T7") cũng vậy.
     */
    function unclear(x, part, before) {
      var weekend = x.value.filter(function (d) { return d > 4; }).length;
      return part.value !== 3 && x.parts > 1 && (x.range || !before && !part.colon && !x.unit && weekend && weekend < x.value.length);
    }
    function close() {
      var n, step;
      if (!seg.length) return true;
      if (seg.length === 1) {
        if (seg[0].kind === 'days') {
          if (carried && unclear(seg[0], { value: carried }, true)) return false;
          groups.push({ days: seg[0].value, mask: carried, from: seg[0], unsure: partFirst });
          carried = 0;
          return true;
        }
        last = groups[groups.length - 1];
        if (last && !last.mask && !lone++) { last.mask = seg[0].value; return !unclear(last.from, seg[0]); }
        if (carried) return false;
        carried = seg[0].value;
        return true;
      }
      if (seg.length === 3 && !carried && seg[0].kind === 'days' && seg[1].kind === 'part' && seg[2].kind === 'days' &&
          seg[1].comma && !seg[2].comma && seg[2].parts === 1) {   // "T2-T6, sáng T7": hai vế, vế đầu cả ngày
        groups.push({ days: seg[0].value, mask: 3 }, { days: seg[2].value, mask: seg[1].value });
        return true;
      }
      if (seg.length % 2 || carried) return false;                // còn một ngày hay một buổi lẻ: có hai cách hiểu
      step = seg[0].kind === 'days' ? 0 : 1;
      partFirst = step === 1;
      for (n = 0; n < seg.length; n += 2) {
        if (seg[n + step].kind !== 'days' || seg[n + 1 - step].kind !== 'part' || unclear(seg[n + step], seg[n + 1 - step], step === 1)) return false;
        groups.push({ days: seg[n + step].value, mask: seg[n + 1 - step].value });
      }
      return true;
    }
    for (k = 0; k <= seq.length; k++) {
      if (k < seq.length && seq[k].kind !== 'cut') { seg.push(seq[k]); continue; }
      if (!close()) return null;
      seg = [];
    }
    // "T2-T6; T7 sáng": dòng không ghi buổi là cả ngày. Nhưng ngay dưới "Sáng: T2, T3" thì có thể vẫn là buổi sáng: không đoán.
    if (carried || !groups.length || groups.some(function (x) { return !x.mask && x.unsure; })) return null;

    var g = emptyGrid(), total, used;
    groups.forEach(function (x) { x.days.forEach(function (d) { if (!x.mask || x.mask & 1) g[d][0] = true; if (!x.mask || x.mask & 2) g[d][1] = true; }); });
    for (k = 0; k < off.length; k++) {
      // "nghỉ T7, CN" thì không ngày nào trong lịch; "trừ T3, T4" thì cả hai. Nửa có nửa không là đã hiểu nhầm danh sách.
      used = off[k].days.filter(function (d) { return g[d][0] || g[d][1]; }).length;
      if (used && used < off[k].days.length) return null;
      off[k].days.forEach(function (d) { if (off[k].mask & 1) g[d][0] = false; if (off[k].mask & 2) g[d][1] = false; });
    }
    total = gridCount(g);
    used = g.filter(function (d) { return d[0] || d[1]; }).length;
    if (count && count !== total || countDays && countDays !== used || partTime && total >= 10) return null;   // số buổi ghi kèm không khớp
    return normGrid(g);
  }

  /* ------------------------- Chuẩn hoá trường dữ liệu ------------------------- */
  function normType(v) {
    var s = stripVN(v);
    if (!s) return '';
    if (/part|ban\s*thoi|bt|pt/.test(s)) return 'Part-time';
    if (/full|toan\s*thoi|tt|ft/.test(s)) return 'Full-time';
    return '';
  }
  function normTrack(v) {
    var s = stripVN(v);
    if (/truong|school|lien\s*ket/.test(s)) return 'Trường';
    return 'Công ty';
  }
  /** Số nguyên viết tay: "2 buổi (3/12, 5/12)" là 2, "1,5" làm tròn thành 2, "3+1" là 4. */
  function normInt(v, def) {
    var s = v === null || v === undefined ? '' : String(v), m;
    if (/^\s*\d+(?:\s*\+\s*\d+)+\s*$/.test(s)) return s.split('+').reduce(function (sum, x) { return sum + (+x); }, 0);
    m = s.match(/-?\d+(?:[.,]\d+)?/);
    return m ? Math.round(+m[0].replace(',', '.')) : def === undefined ? 0 : def;
  }
  function normPhone(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var digits = s.replace(/[^\d+]/g, '');
    if (/^\d{9}$/.test(digits) && digits[0] !== '0') digits = '0' + digits; // Sheet làm mất số 0 đầu
    if (/^84\d{9}$/.test(digits)) digits = '0' + digits.slice(2);
    if (/^\+84\d{9}$/.test(digits)) digits = '0' + digits.slice(3);
    if (/^0\d{9}$/.test(digits)) return digits.slice(0, 4) + ' ' + digits.slice(4, 7) + ' ' + digits.slice(7);
    return s;
  }
  function phoneKey(v) { return String(v || '').replace(/\D/g, '').replace(/^84/, '0'); }
  function validEmail(v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim()); }

  /* ------------------------- Ghép dòng với hồ sơ ------------------------- */
  /**
   * Mỗi dòng trong bảng là hồ sơ nào đã có. Mỗi hồ sơ nhận nhiều nhất một dòng, nên không ai bị người khác ghi đè.
   *   rows, recs: [{ id, name, phone, email, onboard }]
   *   Trả về cho từng dòng: i = vị trí hồ sơ, dup = dòng phía trên ghi y người này,
   *   near = hồ sơ giống nhưng chưa đủ chắc, twin = dòng phía trên giống nhưng chưa đủ chắc. Không có thì là -1.
   * Chữ "chưa có", "-" và số điện thoại, email mà nhiều tên khác nhau cùng dùng (của trường, của người nhà) không phải bằng chứng.
   * loose: khi ghép với tab master, chấp nhận thêm người đổi tên hoặc đổi ngày vào làm.
   */
  function matchRows(rows, recs, loose) {
    function keys(x) {
      return {
        id: String(x.id || '').trim(), name: stripVN(x.name).replace(/[^a-z0-9]+/g, ' ').trim(), day: parseDate(x.onboard),
        phone: String(x.phone || '').split(/[\/,;|\n]+/).map(function (v) { return phoneKey(normPhone(v)); }).filter(function (v) { return v.length >= 9; }),
        mail: String(x.email || '').toLowerCase().split(/[\s,;|]+/).filter(function (v) { return v && validEmail(v); })
      };
    }
    function prepare(list) {
      var out = (list || []).map(keys);
      out.forEach(function (x) { x.tel = x.phone; }); // giữ đủ số để báo hai tên dùng chung một số
      ['phone', 'mail'].forEach(function (kind) {
        var user = {}, many = {};
        out.forEach(function (x) { x[kind].forEach(function (v) { if (v in user && user[v] !== x.name) many[v] = true; user[v] = x.name; }); });
        out.forEach(function (x) { x[kind] = x[kind].filter(function (v) { return !many[v]; }); });
      });
      return out;
    }
    /** 1 = giống, -1 = khác, 0 = một bên không ghi */
    function part(a, b, kind) {
      if (!a[kind].length || !b[kind].length) return 0;
      return a[kind].some(function (v) { return b[kind].indexOf(v) >= 0; }) ? 1 : -1;
    }
    /** So hai người: hit = cùng số hoặc email, not = số chỗ khác nhau (không kể tên), sum = giống trừ khác, ngày vào làm nhẹ bằng nửa các mục kia */
    function compare(a, b) {
      var p = part(a, b, 'phone'), m = part(a, b, 'mail'), d = !a.day || !b.day ? 0 : a.day === b.day ? 1 : -1;
      var code = !a.id || !b.id || a.id.length > 12 || b.id.length > 12 ? 0 : a.id === b.id ? 1 : -1; // mã ngắn do người đặt
      return { name: a.name !== '' && a.name === b.name, phone: p, mail: m, hit: p > 0 || m > 0, contactNot: p < 0 || m < 0, tel: part(a, b, 'tel') > 0, not: (p < 0) + (m < 0) + (d < 0) + (code < 0), sum: 2 * (p + m + code) + d };
    }
    var A = prepare(rows), B = prepare(recs), taken = {};
    var out = A.map(function (a, r) {
      var o = { i: -1, dup: -1, near: -1, twin: -1 };
      for (var q = 0; q < r && o.dup < 0; q++) {
        var c = compare(a, A[q]);
        if (c.name && c.hit && !c.not) o.dup = q; else if ((c.name || c.tel) && o.twin < 0) o.twin = q;
      }
      return o;
    });
    var rules = [
      // mã do ứng dụng đặt thì dài và không trùng; mã ngắn như TTS001 có thể được bảng khác dùng lại,
      // nên phải cùng tên hoặc cùng số, email và nhiều nhất một chỗ khác nhau
      function (c, a, b) {
        if (a.id === '' || a.id !== b.id) return false;
        return a.id.length > 12 ? c.name || c.hit || !c.contactNot : (c.name || c.hit) && !c.name + c.not < 2;
      }
    ];
    [7, 6, 5, 4, 3, 2, 1].forEach(function (least) { rules.push(function (c) { return c.name && c.sum >= least; }); });
    rules.push(function (c) { return c.name && !c.not; }, function (c) { return c.phone > 0 && c.mail > 0; });
    if (loose) rules.push(function (c) { return c.name && (c.hit || !c.contactNot); }, function (c) { return c.hit; });
    rules.forEach(function (rule) {
      A.forEach(function (a, r) {
        if (out[r].i >= 0 || out[r].dup >= 0) return;
        for (var j = 0; j < B.length; j++) if (!taken[j] && rule(compare(a, B[j]), a, B[j])) { taken[j] = true; out[r].i = j; return; }
      });
    });
    A.forEach(function (a, r) {
      if (out[r].i >= 0 || out[r].dup >= 0) return;
      for (var j = 0; j < B.length && out[r].near < 0; j++) { var c = compare(a, B[j]); if (c.name || c.hit || c.tel || (a.id !== '' && a.id === B[j].id)) out[r].near = j; }
    });
    return out;
  }

  /* ------------------------- Nhật ký nghỉ / làm bù ------------------------- */
  var PART_LABEL = { SC: 'Cả ngày', S: 'Sáng', C: 'Chiều' };
  function formatLog(log) {
    if (!log || !log.length) return '';
    return log.map(function (e) {
      var d = fmtDate(e.date) + (e.to && e.to !== e.date ? '→' + fmtDate(e.to) : '');
      var bits = [d, e.kind === 'bu' ? 'Làm bù' : 'Nghỉ', (e.sessions || 0) + ' buổi', PART_LABEL[e.part || 'SC'] || 'Cả ngày'];
      if (e.note) bits.push(String(e.note).replace(/[\n·]/g, ' '));
      return bits.join(' · ');
    }).join('\n');
  }
  function parseLog(text) {
    if (!text) return [];
    if (Array.isArray(text)) return text;
    return String(text).split(/\n+/).map(function (line, idx) {
      line = line.trim(); if (!line) return null;
      var bits = line.split(/\s*·\s*/);
      var dates = (bits[0] || '').split('→');
      var date = parseDate(dates[0]); if (!date) return { id: 'l' + idx, date: '', kind: 'nghi', sessions: 0, part: 'SC', note: line };
      var to = dates[1] ? parseDate(dates[1]) : '';
      var kind = /bu/.test(stripVN(bits[1] || '')) ? 'bu' : 'nghi';
      var sessions = normInt(bits[2], 1);
      var ps = stripVN(bits[3] || '');
      var part = /sang/.test(ps) ? 'S' : (/chieu/.test(ps) ? 'C' : 'SC');
      return { id: 'l' + idx + '-' + date, date: date, to: to && to !== date ? to : '', kind: kind, sessions: sessions, part: part, note: bits.slice(4).join(' · ') };
    }).filter(Boolean);
  }
  function logTotals(log) {
    var t = { nghi: 0, bu: 0 };
    (log || []).forEach(function (e) { t[e.kind === 'bu' ? 'bu' : 'nghi'] += +e.sessions || 0; });
    return t;
  }

  /* ---------------------------- Checklist ---------------------------- */
  function formatChecklist(obj) {
    if (!obj) return '';
    var out = [];
    CHECKLIST.onboard.concat(CHECKLIST.offboard).forEach(function (c) { if (obj[c.key]) out.push(c.label); });
    return out.join(', ');
  }
  function parseChecklist(text) {
    var obj = {};
    if (!text) return obj;
    if (typeof text === 'object') return text;
    var s = stripVN(text);
    CHECKLIST.onboard.concat(CHECKLIST.offboard).forEach(function (c) {
      if (s.indexOf(stripVN(c.label)) >= 0 || new RegExp('\\b' + c.key + '\\b').test(s)) obj[c.key] = true;
    });
    return obj;
  }

  /* --------------------------- Ngày nghỉ lễ --------------------------- */
  function holidayMap(items) {
    var map = {};
    (items || []).forEach(function (h) { var d = parseDate(h.date); if (d) map[d] = h.name || 'Nghỉ lễ'; });
    return map;
  }

  /* ---------------------------- Tính toán ---------------------------- */
  function sessionsOn(grid, iso, hol, part) {
    if (!grid || (hol && hol[iso])) return 0;
    var d = grid[weekday(iso)];
    part = part || 'SC';
    return (part !== 'C' && d[0] ? 1 : 0) + (part !== 'S' && d[1] ? 1 : 0);
  }
  /** Số buổi theo lịch trong khoảng [from, to] (tính cả 2 đầu), bỏ qua ngày lễ */
  function countSessions(grid, from, to, hol, part) {
    if (!grid || !isISO(from) || !isISO(to) || to < from) return 0;
    var n = diffDays(from, to) + 1;
    var c = 0, d = from;
    for (var i = 0; i < n && i < 4000; i++) { c += sessionsOn(grid, d, hol, part); d = addDays(d, 1); }
    return c;
  }
  /** Số ngày có đi làm (ít nhất 1 buổi theo lịch, không phải ngày lễ) trong [from, to] */
  function countDays(grid, from, to, hol) {
    if (!grid || !isISO(from) || !isISO(to) || to < from) return 0;
    var n = diffDays(from, to) + 1, c = 0, d = from;
    for (var i = 0; i < n && i < 4000; i++) { if (sessionsOn(grid, d, hol) > 0) c++; d = addDays(d, 1); }
    return c;
  }
  /** Ngày làm đủ `days` ngày thực tập (theo lịch đăng ký, bỏ ngày lễ) tính từ onboard */
  function endByDays(onboard, grid, days, hol) {
    if (!isISO(onboard) || !grid || !gridCount(grid)) return '';
    var c = 0, d = onboard;
    for (var i = 0; i < 4000; i++) { if (sessionsOn(grid, d, hol) > 0 && ++c >= days) return d; d = addDays(d, 1); }
    return '';
  }
  /** Ngày làm đủ `need` buổi tính từ onboard */
  function computeEndDate(onboard, grid, need, hol) {
    if (!isISO(onboard) || !grid || !gridCount(grid)) return '';
    if (need <= 0) return onboard;
    var c = 0, d = onboard;
    for (var i = 0; i < 4000; i++) {
      c += sessionsOn(grid, d, hol);
      if (c >= need) return d;
      d = addDays(d, 1);
    }
    return '';
  }

  /**
   * Đánh giá 1 hồ sơ TTS.
   * ctx = { today, required, remindOnboardDays, remindEndDays, hol }
   */
  function evaluate(it, ctx) {
    var today = ctx.today || localISO();
    var required = ctx.required || 88;
    var r = {
      status: 'missing', endDate: '', endSource: '', grid: null, estimated: false,
      perWeek: 0, need: 0, done: null, remaining: null, pct: 0,
      daysToOnboard: null, daysToEnd: null, missing: []
    };
    var grid = normGrid(it.grid);
    if (!grid && +it.perWeek > 0) { grid = gridFromCount(it.perWeek); r.estimated = true; }
    r.grid = grid;
    r.perWeek = grid ? gridCount(grid) : 0;
    var absences = Math.max(0, +it.absences || 0), makeups = Math.max(0, +it.makeups || 0);
    r.need = Math.max(0, required + absences - makeups);
    var school = it.track === 'Trường';

    if (!isISO(it.onboard)) r.missing.push('Ngày onboard');
    // Diện Trường: không quy ước 88 buổi — trường yêu cầu bao nhiêu ngày thì nhập bấy nhiêu ngày
    var sDays = school ? Math.max(0, Math.round(+it.schoolDays || 0)) : 0, sCal = it.schoolDayMode === 'cal';
    if (school) { if (sDays) { if (!sCal && !grid) r.missing.push('Lịch đăng ký'); } else if (!isISO(it.schoolEnd)) r.missing.push('Số ngày thực tập theo yêu cầu của trường'); }
    else if (!grid && !isISO(it.endFixed)) r.missing.push('Lịch đăng ký / số buổi mỗi tuần');

    if (isISO(it.onboard)) r.daysToOnboard = diffDays(today, it.onboard);
    if (school && sDays) { if (isISO(it.onboard) && (sCal || grid)) { r.endDate = sCal ? addDays(it.onboard, sDays - 1) : endByDays(it.onboard, grid, sDays, ctx.hol); r.endSource = 'schoolDays'; } }
    else if (school) { r.endDate = isISO(it.schoolEnd) ? it.schoolEnd : ''; r.endSource = r.endDate ? 'school' : ''; }
    else if (isISO(it.endFixed)) { r.endDate = it.endFixed; r.endSource = 'sheet'; } // ngày kết thúc ghi sẵn trong Google Sheet là gốc
    else if (isISO(it.onboard) && grid) { r.endDate = computeEndDate(it.onboard, grid, r.need, ctx.hol); r.endSource = 'auto'; }
    if (r.endDate) r.daysToEnd = diffDays(today, r.endDate);

    // Tiến độ (chỉ diện Công ty)
    if (!school && isISO(it.onboard) && grid) {
      var upto = isISO(it.stopDate) && it.stopDate < today ? it.stopDate : today; // đã dừng → chỉ tính tới ngày dừng
      if (today < it.onboard) r.done = 0;
      else if (r.endDate && upto > r.endDate) r.done = required; // dừng trước ngày kết thúc thì không tính đủ buổi
      else {
        var sched = countSessions(grid, it.onboard, upto, ctx.hol);
        r.done = Math.max(0, Math.min(required, sched - absences + makeups));
      }
      r.remaining = Math.max(0, required - r.done);
      r.pct = Math.round(r.done / required * 100);
    } else if (school && sDays && r.endDate) {
      var last = isISO(it.stopDate) && it.stopDate < today ? it.stopDate : today; if (last > r.endDate) last = r.endDate;
      r.need = sDays; r.unit = 'ngày';
      r.done = today < it.onboard ? 0 : Math.min(sDays, sCal ? diffDays(it.onboard, last) + 1 : countDays(grid, it.onboard, last, ctx.hol));
      r.remaining = sDays - r.done; r.pct = Math.round(r.done / sDays * 100);
    } else if (school && isISO(it.onboard) && r.endDate) {
      var total = Math.max(1, diffDays(it.onboard, r.endDate));
      r.pct = Math.max(0, Math.min(100, Math.round(diffDays(it.onboard, today) / total * 100)));
    }

    // Trạng thái
    if (it.stopDate || it.stopped) r.status = 'stopped';
    else if (r.missing.length) r.status = 'missing';
    else if (r.daysToOnboard > 0) r.status = r.daysToOnboard <= (ctx.remindOnboardDays == null ? 3 : ctx.remindOnboardDays) ? 'soon_onboard' : 'waiting';
    else if (r.daysToOnboard === 0) r.status = 'onboard_today';
    else if (r.daysToEnd < 0) r.status = 'done';
    else if (r.daysToEnd === 0) r.status = 'end_today';
    else if (r.daysToEnd <= (ctx.remindEndDays == null ? 7 : ctx.remindEndDays)) r.status = 'ending';
    else r.status = 'active';
    r.statusLabel = STATUS[r.status].label;
    r.tone = STATUS[r.status].tone;
    return r;
  }

  /** Số TTS còn trong kỳ thực tập ở từng tuần (dự báo nhân sự) */
  function headcountForecast(list, ctx, weeks) {
    var start = startOfWeek(ctx.today || localISO());
    var out = [];
    for (var w = 0; w < weeks; w++) {
      var ws = addDays(start, w * 7), we = addDays(ws, 6);
      var count = 0, ins = 0, outs = 0;
      list.forEach(function (x) {
        var it = x.it, ev = x.ev;
        if (ev.status === 'stopped' || !isISO(it.onboard) || !ev.endDate) return;
        if (it.onboard <= we && ev.endDate >= ws) count++;
        if (it.onboard >= ws && it.onboard <= we) ins++;
        if (ev.endDate >= ws && ev.endDate <= we) outs++;
      });
      out.push({ start: ws, end: we, count: count, ins: ins, outs: outs });
    }
    return out;
  }

  var api = {
    VERSION: '1.8.2',
    DAY_LABELS: DAY_LABELS, DAY_NAMES: DAY_NAMES, STATUS: STATUS, CHECKLIST: CHECKLIST, PART_LABEL: PART_LABEL,
    DEFAULT_HOLIDAYS: DEFAULT_HOLIDAYS,
    pad: pad, isISO: isISO, addDays: addDays, diffDays: diffDays, weekday: weekday, startOfWeek: startOfWeek,
    localISO: localISO, minISO: minISO, maxISO: maxISO, parseDate: parseDate, fmtDate: fmtDate, fmtShort: fmtShort, stripVN: stripVN,
    emptyGrid: emptyGrid, cloneGrid: cloneGrid, normGrid: normGrid, gridCount: gridCount, gridPreset: gridPreset,
    gridFromCount: gridFromCount, formatGrid: formatGrid, parseGrid: parseGrid,
    normType: normType, normTrack: normTrack, normInt: normInt, normPhone: normPhone, phoneKey: phoneKey, validEmail: validEmail, matchRows: matchRows,
    formatLog: formatLog, parseLog: parseLog, logTotals: logTotals, formatChecklist: formatChecklist, parseChecklist: parseChecklist,
    holidayMap: holidayMap, sessionsOn: sessionsOn, countSessions: countSessions, computeEndDate: computeEndDate,
    evaluate: evaluate, headcountForecast: headcountForecast
  };
  root.TTSEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* ==========================================================================
 * TTS Manager — Google Apps Script cho Google Sheet
 *  • Tạo/duy trì các tab: Danh sách TTS, TTS - Ngày lễ, TTS - Cấu hình (+ tab ẩn _TTS đã xoá)
 *  • Web App API: đồng bộ 2 chiều với web quản lý TTS (bản Windows / iPhone)
 *  • Tự tính Ngày kết thúc dự kiến (88 buổi), tiến độ, trạng thái khi sửa trực tiếp trên Sheet
 *  • Email nhắc việc hằng ngày: TTS sắp onboard / sắp kết thúc / thiếu dữ liệu
 *  • Bản 1.1: app nhận thay đổi trên Sheet sau ~20 giây; tự sửa dòng trùng ID (chép dòng);
 *    TTS mới thêm trên app được ghi thêm 1 dòng vào tab master (tab gốc của bạn)
 *
 * CÀI ĐẶT: dán toàn bộ file này vào Tiện ích mở rộng → Apps Script → Lưu → chạy hàm caiDat
 *          → Triển khai → Ứng dụng web (Thực thi: Tôi · Quyền truy cập: Bất kỳ ai)
 * ========================================================================== */
var E = TTSEngine;
var GAS_VERSION = '1.14.3';
var SH = { TTS: 'Danh sách TTS', HOL: 'TTS - Ngày lễ', CFG: 'TTS - Cấu hình', DEL: '_TTS đã xoá', IMP: '_TTS master đã nhập', MDEL: '_TTS master đã xoá' };

var COLS = [
  ['id', 'ID', 110], ['name', 'Họ và tên', 180], ['phone', 'Số điện thoại', 120], ['email', 'Email', 210], ['cv', 'Link CV', 170], ['gender', 'Giới tính', 90], ['team', 'Team / Phòng ban', 130], ['school', 'Trường ĐH/CĐ', 180], ['major', 'Ngành học / Kỹ năng', 200],
  ['onboard', 'Ngày onboard', 110], ['type', 'Hình thức', 95], ['track', 'Diện thực tập', 105], ['schedule', 'Lịch đăng ký', 230], ['perWeek', 'Số buổi/tuần', 95],
  ['absences', 'Số buổi nghỉ', 95], ['makeups', 'Số buổi làm bù', 105], ['schoolEnd', 'Ngày kết thúc (diện Trường)', 150], ['schoolDays', 'Số ngày thực tập (diện Trường)', 170], ['schoolDayMode', 'Cách tính ngày (diện Trường)', 170], ['endFixed', 'Ngày kết thúc (theo tab master)', 170],
  ['endDate', 'Ngày kết thúc dự kiến', 150], ['done', 'Đã làm (buổi)', 115], ['daysLeft', 'Còn lại (ngày)', 100], ['status', 'Trạng thái', 140],
  ['stopDate', 'Ngày dừng', 105], ['stopReason', 'Lý do dừng', 150], ['note', 'Ghi chú', 220], ['log', 'Nhật ký nghỉ/làm bù', 300], ['checklist', 'Việc đã làm', 240],
  ['source', 'Nguồn', 95], ['createdAt', 'Tạo lúc', 135], ['updatedAt', 'Cập nhật lúc', 135]
];
var DERIVED = ['endDate', 'done', 'daysLeft', 'status'];
var DATE_KEYS = ['onboard', 'schoolEnd', 'endFixed', 'endDate', 'stopDate'];
var TS_KEYS = ['createdAt', 'updatedAt'];
var NUM_KEYS = ['perWeek', 'absences', 'makeups', 'schoolDays'];
var CFG_KEYS = [
  ['required', 'Số buổi bắt buộc', 88, 'Buổi sáng hoặc buổi chiều đều tính là 1 buổi'],
  ['remindOnboardDays', 'Nhắc trước ngày onboard (ngày)', 3, 'Email + thông báo trong app'],
  ['remindEndDays', 'Nhắc trước ngày kết thúc (ngày)', 7, 'Email + thông báo trong app'],
  ['notifyEmails', 'Email nhận nhắc việc', '', 'Nhiều email cách nhau bằng dấu phẩy'],
  ['emailHour', 'Giờ gửi email hằng ngày (0–23)', 8, 'Bật bằng menu 📋 TTS → Bật email nhắc việc hằng ngày'],
  ['targetHeadcount', 'Định biên TTS mong muốn', 0, 'Để 0 nếu không dùng'],
  ['masterTab', 'Tab master (nhận TTS mới)', '', 'Tên tab gốc của bạn. Đồng bộ 2 chiều với app: thêm, sửa, xoá ở bên nào thì bên kia theo. Để trống nếu không dùng.'],
  ['token', 'Mã bảo mật (token)', '', 'Dán vào ứng dụng ở trang Đồng bộ. Không chia sẻ công khai.'],
  ['settingsUpdatedAt', '_settingsUpdatedAt', 0, '(hệ thống — không sửa)'],
  ['holidaysUpdatedAt', '_holidaysUpdatedAt', 0, '(hệ thống — không sửa)'],
  ['lastEmail', '_lastEmail', '', '(hệ thống — không sửa)']
];
var SHARED = ['required', 'remindOnboardDays', 'remindEndDays', 'notifyEmails', 'emailHour', 'targetHeadcount'];
var STATUS_COLORS = {
  'Kết thúc hôm nay': ['#b42340', '#ffffff'], 'Sắp kết thúc': ['#fdebef', '#b42340'], 'Onboard hôm nay': ['#e2f4f1', '#0f766e'],
  'Sắp onboard': ['#e2f4f1', '#0f766e'], 'Chờ onboard': ['#ffffff', '#0f766e'], 'Thiếu dữ liệu': ['#fff3d4', '#8a5800'],
  'Đang thực tập': ['#e5f5eb', '#18794e'], 'Đã hoàn thành': ['#e8eefc', '#2f55c4'], 'Đã dừng': ['#f0f1f4', '#575d6b']
};

/* ============================ Menu & cài đặt ============================ */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('📋 TTS')
    .addItem('Cài đặt / sửa cấu trúc bảng', 'caiDat')
    .addItem('Tính lại toàn bộ ngày kết thúc', 'tinhLaiToanBo')
    .addSeparator()
    .addItem('Chọn tab master (nhận TTS mới)', 'chonTabMaster')
    .addItem('Đồng bộ tab master ngay', 'dongBoMaster')
    .addSeparator()
    .addItem('Gửi email nhắc việc ngay', 'guiEmailNhacNgay')
    .addItem('Bật email nhắc việc hằng ngày', 'batNhacHangNgay')
    .addItem('Tắt email nhắc việc hằng ngày', 'tatNhacHangNgay')
    .addSeparator()
    .addItem('Xem token & hướng dẫn kết nối', 'xemHuongDan')
    .addToUi();
}

function caiDat() {
  var ss = SpreadsheetApp.getActive();
  var tts = ensureSheets_(ss, true);
  var cfg = getCfg_(ss);
  if (!cfg.token) setCfg_(ss, 'token', Utilities.getUuid().replace(/-/g, '').slice(0, 24));
  if (!+cfg.holidaysUpdatedAt) setCfg_(ss, 'holidaysUpdatedAt', Date.now());
  if (!+cfg.settingsUpdatedAt) setCfg_(ss, 'settingsUpdatedAt', Date.now());
  guessMaster_(ss);
  formatTTS_(tts);
  recompute_(ss);
  ss.setActiveSheet(tts);
  var loc = ss.getSpreadsheetLocale();
  var msg = 'Đã tạo/cập nhật các tab "' + SH.TTS + '", "' + SH.HOL + '", "' + SH.CFG + '".\n\nMã token: ' + getCfg_(ss).token +
    '\n\nTab master (nhận TTS mới thêm trên app): ' + (getCfg_(ss).masterTab || 'chưa chọn — menu 📋 TTS → Chọn tab master') +
    '\n\nBước tiếp theo:\n1) Triển khai → Tùy chọn triển khai mới → Ứng dụng web (Thực thi: Tôi · Quyền truy cập: Bất kỳ ai).\n2) Dán URL /exec và token vào ứng dụng (trang Đồng bộ).\n3) Menu 📋 TTS → Bật email nhắc việc hằng ngày.';
  if (!/^vi/.test(loc)) msg += '\n\nLưu ý: bảng tính đang dùng ngôn ngữ "' + loc + '". Khi gõ ngày trực tiếp trên Sheet hãy dùng dạng 2026-12-05, hoặc đổi Tệp → Cài đặt → Ngôn ngữ: Việt Nam để gõ 05/12/2026.';
  try { SpreadsheetApp.getUi().alert('TTS Manager', msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) { Logger.log(msg); }
}

var MASTER_ROW_NEW = false;
function ensureSheets_(ss, full) {
  var tts = ss.getSheetByName(SH.TTS);
  if (!tts) { tts = ss.insertSheet(SH.TTS, 0); full = true; }
  var head = tts.getRange(1, 1, 1, Math.max(1, tts.getLastColumn())).getValues()[0];
  var have = {}; head.forEach(function (h, i) { var k = keyOfHeader_(h); if (k) have[k] = i; });
  if (Object.keys(have).length < 3 && tts.getLastRow() > 1) throw new Error('Tab "' + SH.TTS + '" đã có dữ liệu với cấu trúc khác. Hãy đổi tên tab đó rồi chạy lại caiDat.');
  if (!Object.keys(have).length) {
    tts.getRange(1, 1, 1, COLS.length).setValues([COLS.map(function (c) { return c[1]; })]);
  } else {
    var missing = COLS.filter(function (c) { return !(c[0] in have); });
    if (missing.length) tts.getRange(1, tts.getLastColumn() + 1, 1, missing.length).setValues([missing.map(function (c) { return c[1]; })]);
  }
  var hol = ss.getSheetByName(SH.HOL);
  if (!hol) {
    hol = ss.insertSheet(SH.HOL);
    hol.getRange(1, 1, 1, 2).setValues([['Ngày', 'Tên ngày nghỉ']]).setFontWeight('bold').setBackground('#efeafd');
    hol.setFrozenRows(1); hol.setColumnWidth(1, 120); hol.setColumnWidth(2, 320);
    var rows = E.DEFAULT_HOLIDAYS.map(function (h) { return [dateIn_(h.date, ss.getSpreadsheetTimeZone()), h.name]; });
    hol.getRange(2, 1, rows.length, 2).setValues(rows);
    hol.getRange(2, 1, hol.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy');
    hol.getRange('D1').setValue('Ngày công ty nghỉ — không tính buổi thực tập. Thêm/xoá dòng tuỳ ý, ngày kết thúc tự tính lại.').setFontColor('#666379');
  }
  var cfg = ss.getSheetByName(SH.CFG);
  if (!cfg) {
    cfg = ss.insertSheet(SH.CFG);
    cfg.getRange(1, 1, 1, 3).setValues([['Thiết lập', 'Giá trị', 'Ghi chú']]).setFontWeight('bold').setBackground('#efeafd');
    cfg.getRange(2, 1, CFG_KEYS.length, 3).setValues(CFG_KEYS.map(function (k) { return [k[1], k[2], k[3]]; }));
    cfg.setColumnWidth(1, 260); cfg.setColumnWidth(2, 260); cfg.setColumnWidth(3, 420); cfg.setFrozenRows(1);
    cfg.getRange(2 + CFG_KEYS.length - 3, 1, 3, 3).setFontColor('#9895ab');
    MASTER_ROW_NEW = true;
  } else {
    var labels = cfg.getRange(1, 1, Math.max(1, cfg.getLastRow()), 1).getValues().map(function (r) { return String(r[0]).trim(); });
    CFG_KEYS.forEach(function (k) { if (labels.indexOf(k[1]) < 0) { cfg.appendRow([k[1], k[2], k[3]]); if (k[0] === 'masterTab') MASTER_ROW_NEW = true; } });
  }
  var del = ss.getSheetByName(SH.DEL);
  if (!del) { del = ss.insertSheet(SH.DEL); del.getRange(1, 1, 1, 3).setValues([['ID', 'Xoá lúc', 'Họ và tên']]); del.hideSheet(); }
  var imp = ss.getSheetByName(SH.IMP);
  if (!imp) { imp = ss.insertSheet(SH.IMP); imp.getRange(1, 1, 1, 2).setValues([['ID', 'Lần đồng bộ trước với tab master']]); imp.hideSheet(); }
  var mdel = ss.getSheetByName(SH.MDEL);
  if (!mdel) { mdel = ss.insertSheet(SH.MDEL); mdel.getRange(1, 1, 1, 3).setValues([['Xoá lúc', 'Tab', 'Nội dung dòng đã xoá →']]); mdel.hideSheet(); }
  return tts;
}

function formatTTS_(sh) {
  var cm = headerMap_(sh), maxR = Math.max(sh.getMaxRows(), 500);
  if (sh.getMaxRows() < 500) sh.insertRowsAfter(sh.getMaxRows(), 500 - sh.getMaxRows());
  var lastCol = sh.getLastColumn();
  sh.getRange(1, 1, 1, lastCol).setFontWeight('bold').setBackground('#efeafd').setFontColor('#1c1a2b').setWrap(true).setVerticalAlignment('middle');
  sh.setRowHeight(1, 42); sh.setFrozenRows(1); sh.setFrozenColumns(2);
  COLS.forEach(function (c) {
    var i = cm[c[0]]; if (i == null) return;
    var col = i + 1;
    sh.setColumnWidth(col, c[2]);
    var rng = sh.getRange(2, col, maxR - 1, 1);
    if (DATE_KEYS.indexOf(c[0]) >= 0) rng.setNumberFormat('dd/MM/yyyy');
    else if (TS_KEYS.indexOf(c[0]) >= 0) rng.setNumberFormat('dd/MM/yyyy HH:mm');
    else if (['id', 'phone', 'schedule', 'log', 'checklist'].indexOf(c[0]) >= 0) rng.setNumberFormat('@');
    if (DERIVED.indexOf(c[0]) >= 0) {
      sh.getRange(1, col).setBackground('#e4e1ef').setNote('Tự tính — không cần nhập. Sửa các cột Ngày onboard, Lịch đăng ký, Số buổi nghỉ… để thay đổi.');
      rng.setBackground('#faf9fd');
    }
  });
  var note = function (k, t) { if (cm[k] != null) sh.getRange(1, cm[k] + 1).setNote(t); };
  note('schedule', 'Ghi theo dạng: T2 S+C, T3 S, T5 C  (S = sáng 8h–12h, C = chiều 13h–17h, S+C = cả ngày). Có thể viết "T2-T6 cả ngày". Nếu để trống mà có "Số buổi/tuần", hệ thống ước tính lịch.');
  note('absences', 'Mỗi buổi nghỉ → ngày kết thúc lùi thêm 1 buổi làm.');
  note('makeups', 'Số buổi làm bù ngoài lịch đăng ký → ngày kết thúc kéo về sớm hơn.');
  note('schoolEnd', 'Chỉ dùng cho TTS diện Trường: nhập ngày kết thúc theo lịch của nhà trường.');
  note('log', 'Mỗi dòng: dd/mm/yyyy[→dd/mm/yyyy] · Nghỉ|Làm bù · N buổi · Cả ngày|Sáng|Chiều · ghi chú');
  var dv = function (k, list) { if (cm[k] != null) sh.getRange(2, cm[k] + 1, maxR - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(true).build()); };
  dv('type', ['Full-time', 'Part-time']); dv('track', ['Công ty', 'Trường']);
  if (cm.status != null) {
    var rng = sh.getRange(2, cm.status + 1, maxR - 1, 1);
    var rules = sh.getConditionalFormatRules().filter(function (r) {
      return !r.getRanges().some(function (x) { return x.getColumn() === cm.status + 1; });
    });
    Object.keys(STATUS_COLORS).forEach(function (label) {
      rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith(label).setBackground(STATUS_COLORS[label][0]).setFontColor(STATUS_COLORS[label][1]).setBold(true).setRanges([rng]).build());
    });
    sh.setConditionalFormatRules(rules);
  }
  // Cảnh báo (không chặn) khi sửa tay cột tự tính
  sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { if (p.getDescription() === 'TTS: cột tự tính') p.remove(); });
  DERIVED.forEach(function (k) { if (cm[k] != null) sh.getRange(2, cm[k] + 1, maxR - 1, 1).protect().setDescription('TTS: cột tự tính').setWarningOnly(true); });
}

/* ============================ Đọc / ghi cấu hình ============================ */
function getCfg_(ss) {
  var sh = ss.getSheetByName(SH.CFG), out = {};
  CFG_KEYS.forEach(function (k) { out[k[0]] = k[2]; });
  if (!sh) return out;
  var vals = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 2).getValues();
  vals.forEach(function (r) { CFG_KEYS.forEach(function (k) { if (String(r[0]).trim() === k[1]) out[k[0]] = r[1]; }); });
  ['required', 'remindOnboardDays', 'remindEndDays', 'emailHour', 'targetHeadcount', 'settingsUpdatedAt', 'holidaysUpdatedAt'].forEach(function (k) { out[k] = +out[k] || 0; });
  if (!out.required) out.required = 88;
  out.masterOff = /^\s*\(/.test(String(out.masterTab || '')); if (out.masterOff) out.masterTab = '';
  return out;
}
function setCfg_(ss, key, value) {
  var sh = ss.getSheetByName(SH.CFG); if (!sh) return;
  var label = CFG_KEYS.filter(function (k) { return k[0] === key; })[0][1];
  var vals = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues();
  for (var i = 0; i < vals.length; i++) if (String(vals[i][0]).trim() === label) { sh.getRange(i + 1, 2).setValue(value); return; }
  sh.appendRow([label, value, '']);
}
function sharedSettings_(cfg) { var o = { updatedAt: +cfg.settingsUpdatedAt || 0 }; SHARED.forEach(function (k) { o[k] = cfg[k]; }); return o; }

/* ============================ Ngày lễ ============================ */
function readHolidays_(ss) {
  var sh = ss.getSheetByName(SH.HOL); if (!sh || sh.getLastRow() < 2) return [];
  var tz = ss.getSpreadsheetTimeZone();
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().map(function (r) { return { date: dateOut_(r[0], tz), name: String(r[1] || 'Nghỉ lễ') }; }).filter(function (h) { return h.date; });
}
function writeHolidays_(ss, items) {
  var sh = ss.getSheetByName(SH.HOL); var tz = ss.getSpreadsheetTimeZone();
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
  var rows = items.map(function (h) { return { d: E.parseDate(h.date), n: h.name || 'Nghỉ lễ' }; }).filter(function (h) { return h.d; })
    .sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (h) { return [dateIn_(h.d, tz), h.n]; });
  if (rows.length) sh.getRange(2, 1, rows.length, 2).setValues(rows).offset(0, 0, rows.length, 1).setNumberFormat('dd/MM/yyyy');
}

/* ============================ Chuyển đổi dữ liệu ============================ */
function keyOfHeader_(h) {
  var n = E.stripVN(h).replace(/\s+/g, ' ').trim();
  for (var i = 0; i < COLS.length; i++) if (E.stripVN(COLS[i][1]) === n) return COLS[i][0];
  var alias = {
    'ho ten': 'name', 'ten': 'name', 'ho va ten tts': 'name', 'ho ten tts': 'name', 'ten tts': 'name', 'ten thuc tap sinh': 'name', 'ho ten thuc tap sinh': 'name', 'ho va ten thuc tap sinh': 'name', 'full name': 'name', 'name': 'name',
    'sdt': 'phone', 'so dt': 'phone', 'dien thoai': 'phone', 'so dien thoai lien he': 'phone', 'phone': 'phone', 'mail': 'email', 'e-mail': 'email', 'dia chi email': 'email', 'cv': 'cv',
    'ngay bat dau': 'onboard', 'onboard': 'onboard', 'ngay vao': 'onboard', 'so buoi dang ky/tuan': 'perWeek', 'so buoi / tuan': 'perWeek', 'so buoi tuan': 'perWeek', 'buoi/tuan': 'perWeek',
    'dien': 'track', 'trang thai': 'status', 'lich': 'schedule', 'lich lam viec': 'schedule', 'lich thuc tap': 'schedule', 'nghi': 'absences', 'buoi nghi': 'absences', 'lam bu': 'makeups', 'buoi lam bu': 'makeups',
    'ngay ket thuc truong': 'schoolEnd', 'ngay ket thuc': 'endDate', 'note': 'note', 'nguon': 'source'
  };
  return alias[n] || '';
}
function headerMap_(sh) {
  var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0], cm = {};
  head.forEach(function (h, i) { var k = keyOfHeader_(h); if (k && !(k in cm)) cm[k] = i; });
  return cm;
}
function dateOut_(v, tz) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  return E.parseDate(v);
}
function dateIn_(iso, tz) { return E.isISO(iso) ? Utilities.parseDate(iso, tz, 'yyyy-MM-dd') : ''; }
function tsOut_(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v > 1e11 ? v : 0;
  var t = Date.parse(v); return isNaN(t) ? 0 : t;
}
function rowToWire_(r, cm, tz) {
  var g = function (k) { var i = cm[k]; return i == null ? '' : r[i]; };
  var s = function (k) { var v = g(k); return v == null ? '' : String(v).trim(); };
  return {
    id: s('id'), name: s('name'), phone: E.normPhone(g('phone')), email: s('email'), cv: s('cv'), gender: s('gender'), team: s('team'), school: s('school'), major: s('major'),
    onboard: dateOut_(g('onboard'), tz), type: E.normType(g('type')) || 'Full-time', track: E.normTrack(g('track')),
    schedule: s('schedule'), perWeek: E.normInt(g('perWeek'), 0), absences: E.normInt(g('absences'), 0), makeups: E.normInt(g('makeups'), 0),
    schoolEnd: dateOut_(g('schoolEnd'), tz), schoolDays: Math.max(0, E.normInt(g('schoolDays'), 0)), schoolDayMode: /lien tuc|^cal/.test(E.stripVN(g('schoolDayMode'))) ? 'cal' : 'work', endFixed: dateOut_(g('endFixed'), tz), stopDate: dateOut_(g('stopDate'), tz), stopReason: s('stopReason'), note: s('note'),
    log: s('log'), checklist: s('checklist'), source: s('source'), createdAt: tsOut_(g('createdAt')), updatedAt: tsOut_(g('updatedAt'))
  };
}
function setRow_(row, cm, w, tz) {
  var put = function (k, v) { if (cm[k] != null) row[cm[k]] = v; };
  put('id', w.id); put('name', w.name); put('phone', w.phone || ''); put('email', w.email || ''); put('cv', w.cv || ''); put('gender', w.gender || ''); put('team', w.team || ''); put('school', w.school || ''); put('major', w.major || '');
  put('onboard', dateIn_(w.onboard, tz)); put('type', w.type || ''); put('track', w.track || 'Công ty'); put('schedule', w.schedule || '');
  put('perWeek', w.perWeek ? +w.perWeek : ''); put('absences', +w.absences || 0); put('makeups', +w.makeups || 0);
  put('schoolEnd', dateIn_(w.schoolEnd, tz)); put('schoolDays', +w.schoolDays > 0 ? +w.schoolDays : ''); put('schoolDayMode', +w.schoolDays > 0 ? (w.schoolDayMode === 'cal' ? 'Ngày liên tục' : 'Ngày làm việc') : ''); put('endFixed', dateIn_(w.endFixed, tz)); put('stopDate', dateIn_(w.stopDate, tz)); put('stopReason', w.stopReason || ''); put('note', w.note || '');
  put('log', w.log || ''); put('checklist', w.checklist || ''); put('source', w.source || '');
  put('createdAt', w.createdAt ? new Date(+w.createdAt) : ''); put('updatedAt', w.updatedAt ? new Date(+w.updatedAt) : '');
  return row;
}
/** Chuẩn hoá dữ liệu nhận từ web (chỉ những trường có gửi lên) */
function normWire_(x) {
  var o = {}, has = function (k) { return x[k] !== undefined && x[k] !== null; };
  var pick = function (keys) { for (var i = 0; i < keys.length; i++) if (has(keys[i])) return x[keys[i]]; return undefined; };
  var v;
  if ((v = pick(['id', 'ID'])) !== undefined) o.id = String(v).trim();
  if ((v = pick(['name', 'hoTen', 'fullName', 'Họ và tên'])) !== undefined) o.name = String(v).trim().replace(/\s+/g, ' ');
  if ((v = pick(['phone', 'sdt', 'soDienThoai', 'Số điện thoại'])) !== undefined) o.phone = E.normPhone(v);
  if ((v = pick(['email', 'Email'])) !== undefined) o.email = String(v).trim();
  if ((v = pick(['cv', 'linkCV', 'cvUrl', 'Link CV'])) !== undefined) o.cv = String(v).trim();
  if ((v = pick(['onboard', 'ngayOnboard', 'startDate', 'Ngày onboard'])) !== undefined) o.onboard = E.parseDate(v);
  if ((v = pick(['type', 'hinhThuc', 'Hình thức'])) !== undefined) o.type = E.normType(v) || 'Full-time';
  if ((v = pick(['track', 'dien', 'Diện thực tập'])) !== undefined) o.track = E.normTrack(v);
  if ((v = pick(['schedule', 'lich', 'Lịch đăng ký', 'grid'])) !== undefined) { var g = E.parseGrid(v); o.schedule = g ? E.formatGrid(g) : ''; if (g) o.perWeek = E.gridCount(g); }
  if ((v = pick(['perWeek', 'soBuoiTuan', 'sessionsPerWeek', 'Số buổi/tuần'])) !== undefined && !o.schedule) o.perWeek = E.normInt(v, 0);
  if ((v = pick(['absences', 'soBuoiNghi'])) !== undefined) o.absences = Math.max(0, E.normInt(v, 0));
  if ((v = pick(['makeups', 'soBuoiLamBu'])) !== undefined) o.makeups = Math.max(0, E.normInt(v, 0));
  if ((v = pick(['schoolEnd', 'ngayKetThucTruong'])) !== undefined) o.schoolEnd = E.parseDate(v);
  if ((v = pick(['stopDate'])) !== undefined) o.stopDate = E.parseDate(v);
  if ((v = pick(['endFixed'])) !== undefined) o.endFixed = E.parseDate(v);
  if ((v = pick(['schoolDays'])) !== undefined) o.schoolDays = Math.max(0, E.normInt(v, 0));
  if ((v = pick(['schoolDayMode'])) !== undefined) o.schoolDayMode = /lien tuc|^cal/.test(E.stripVN(v)) ? 'cal' : 'work';
  ['stopReason', 'note', 'log', 'checklist', 'source', 'team', 'school', 'major', 'gender'].forEach(function (k) { if (has(k)) o[k] = String(x[k]); });
  if (has('createdAt')) o.createdAt = +x.createdAt || 0;
  if (has('updatedAt')) o.updatedAt = +x.updatedAt || 0;
  return o;
}
function newId_() { return 'tts-' + Utilities.getUuid().replace(/-/g, '').slice(0, 14); }

/* ============================ Tính toán ============================ */
function ctx_(ss, cfg) {
  var tz = ss.getSpreadsheetTimeZone();
  return { tz: tz, today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), required: cfg.required || 88, remindOnboardDays: cfg.remindOnboardDays, remindEndDays: cfg.remindEndDays, hol: E.holidayMap(readHolidays_(ss)) };
}
function derive_(w, ctx) {
  var it = { onboard: w.onboard, grid: E.parseGrid(w.schedule), perWeek: w.perWeek, absences: w.absences, makeups: w.makeups, track: w.track, schoolEnd: w.schoolEnd, schoolDays: w.schoolDays, schoolDayMode: w.schoolDayMode, endFixed: w.endFixed, stopDate: w.stopDate };
  var ev = E.evaluate(it, ctx);
  return {
    ev: ev,
    endDate: ev.endDate ? dateIn_(ev.endDate, ctx.tz) : '',
    done: w.track === 'Trường' ? (ev.endSource === 'schoolDays' && ev.done !== null ? ev.done + '/' + ev.need + ' ngày' : 'Theo lịch trường') : (ev.done === null ? 'Chưa tính được' : ev.done + '/' + ctx.required),
    daysLeft: (ev.daysToEnd === null || ev.status === 'done' || ev.status === 'stopped') ? '' : ev.daysToEnd,
    status: ev.statusLabel + (ev.estimated ? ' (lịch ước tính)' : '')
  };
}
function readTTS_(ss) {
  var sh = ss.getSheetByName(SH.TTS);
  var cm = headerMap_(sh), width = sh.getLastColumn(), tz = ss.getSpreadsheetTimeZone();
  var n = sh.getLastRow() - 1;
  var values = n > 0 ? sh.getRange(2, 1, n, width).getValues() : [];
  var rows = [];
  values.forEach(function (r, i) {
    if (!r.some(function (c) { return c !== '' && c !== null; })) return;
    var w = rowToWire_(r, cm, tz);
    if (!w.name && !w.id) return;
    rows.push({ idx: i, raw: r, wire: w, changed: false });
  });
  return { sh: sh, cm: cm, width: width, tz: tz, rows: rows, lastRow: sh.getLastRow() };
}
/**
 * Mỗi dòng phải có 1 ID riêng. Chép 1 dòng rồi sửa tên sẽ tạo 2 dòng cùng ID (app chỉ thấy 1 người),
 * còn dòng mang ID đã từng bị xoá thì app không bao giờ hiện → cấp ID mới cho những dòng đó.
 */
function fixIds_(data, tomb) {
  var seen = {}, now = Date.now(), n = 0;
  data.rows.forEach(function (r) {
    var w = r.wire;
    if (!w.id) return;
    if (seen[w.id] || (tomb && tomb[w.id])) { w.id = newId_(); w.updatedAt = now; r.changed = true; n++; }
    seen[w.id] = 1;
  });
  return n;
}
/** Ghi lại: dòng thay đổi, dòng mới, cột tự tính; xoá dòng bị xoá. */
function writeTTS_(data, ctx, toDelete) {
  var sh = data.sh, cm = data.cm, tz = data.tz, now = Date.now();
  data.rows.forEach(function (r) {
    var w = r.wire;
    if (!w.id) { w.id = newId_(); r.changed = true; }
    if (!w.createdAt) { w.createdAt = w.updatedAt || now; r.changed = true; }
    if (!w.updatedAt) { w.updatedAt = now; r.changed = true; }
    if (!w.source) { w.source = 'Sheet'; r.changed = true; }
  });
  // 1) dòng có sẵn bị thay đổi
  data.rows.filter(function (r) { return r.changed && r.idx != null; }).forEach(function (r) {
    var row = setRow_(r.raw.slice(), cm, r.wire, tz);
    sh.getRange(r.idx + 2, 1, 1, data.width).setValues([row]);
  });
  // 2) dòng mới → thêm cuối bảng
  var news = data.rows.filter(function (r) { return r.idx == null; });
  if (news.length) {
    var start = data.lastRow + 1;
    var block = news.map(function (r, k) { r.idx = start - 2 + k; var row = new Array(data.width); for (var j = 0; j < data.width; j++) row[j] = ''; return setRow_(row, cm, r.wire, tz); });
    sh.getRange(start, 1, block.length, data.width).setValues(block);
  }
  // 3) cột tự tính cho mọi dòng
  var maxIdx = -1; data.rows.forEach(function (r) { if (r.idx > maxIdx) maxIdx = r.idx; });
  if (maxIdx >= 0) {
    var cols = {}; DERIVED.forEach(function (k) { if (cm[k] != null) { cols[k] = []; for (var i = 0; i <= maxIdx; i++) cols[k].push(['']); } });
    var keep = {};
    data.rows.forEach(function (r) { var d = derive_(r.wire, ctx); r.derived = d; DERIVED.forEach(function (k) { if (cols[k]) cols[k][r.idx][0] = d[k]; }); keep[r.idx] = 1; });
    // giữ nguyên ô của dòng trống (không đè dữ liệu người dùng đang gõ dở)
    var existing = {};
    DERIVED.forEach(function (k) { if (cols[k]) existing[k] = sh.getRange(2, cm[k] + 1, maxIdx + 1, 1).getValues(); });
    DERIVED.forEach(function (k) {
      if (!cols[k]) return;
      for (var i = 0; i <= maxIdx; i++) if (!keep[i]) cols[k][i][0] = existing[k][i][0];
      sh.getRange(2, cm[k] + 1, maxIdx + 1, 1).setValues(cols[k]);
    });
  }
  // 4) xoá dòng (từ dưới lên)
  (toDelete || []).map(function (r) { return r.idx; }).sort(function (a, b) { return b - a; }).forEach(function (i) { sh.deleteRow(i + 2); });
}
function recompute_(ss) {
  var cfg = getCfg_(ss), ctx = ctx_(ss, cfg);
  var data = readTTS_(ss);
  fixIds_(data, null);
  writeTTS_(data, ctx, []);
  return data;
}
function tinhLaiToanBo() {
  var ss = SpreadsheetApp.getActive();
  var lock = LockService.getDocumentLock() || LockService.getScriptLock(); lock.waitLock(20000);
  try { var d = recompute_(ss); ss.toast('Đã tính lại ' + d.rows.length + ' hồ sơ', 'TTS Manager', 4); } finally { lock.releaseLock(); }
}

/* ============================ Xoá (tombstone) ============================ */
function readTomb_(ss) {
  var sh = ss.getSheetByName(SH.DEL), map = {};
  if (!sh || sh.getLastRow() < 2) return map;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0]) map[String(r[0])] = tsOut_(r[1]); });
  return map;
}
function addTomb_(ss, list) {
  if (!list.length) return;
  var sh = ss.getSheetByName(SH.DEL);
  sh.getRange(sh.getLastRow() + 1, 1, list.length, 3).setValues(list.map(function (t) { return [t.id, new Date(t.at), t.name || '']; }));
  // chỉ giữ 2000 dòng gần nhất
  if (sh.getLastRow() > 2001) sh.deleteRows(2, sh.getLastRow() - 2001);
}
function removeTomb_(ss, id) {
  var sh = ss.getSheetByName(SH.DEL); if (!sh || sh.getLastRow() < 2) return;
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) sh.deleteRow(i + 2);
}

/* ============================ Web App API ============================ */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'ping') return json_(handle_({ action: 'ping', token: p.token }));
  return HtmlService.createHtmlOutput('<div style="font-family:system-ui;padding:24px"><h2>TTS Manager API</h2><p>Đang hoạt động. Dán URL này (kết thúc bằng <b>/exec</b>) vào ứng dụng ở trang <b>Đồng bộ Google Sheet</b>.</p></div>');
}
function doPost(e) {
  var body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'Dữ liệu gửi lên không phải JSON hợp lệ' }); }
  return json_(handle_(body));
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function handle_(body) {
  try {
    var ss = SpreadsheetApp.getActive();
    if (!ss.getSheetByName(SH.CFG)) return { ok: false, error: 'Chưa chạy hàm caiDat trong Apps Script' };
    var cfg = getCfg_(ss);
    if (!cfg.token) return { ok: false, error: 'Chưa có token — hãy chạy hàm caiDat' };
    if (String(body.token || '').trim() !== String(cfg.token).trim()) return { ok: false, error: 'Sai mã token (xem tab "' + SH.CFG + '" trong Google Sheet)' };
    if (body.action === 'peek') return { ok: true, version: GAS_VERSION, stamp: stamp_(ss) }; // chỉ đọc → không cần khoá
    var lock = LockService.getDocumentLock() || LockService.getScriptLock();
    if (!lock.tryLock(25000)) return { ok: false, error: 'Google Sheet đang bận, thử lại sau ít giây' };
    try {
      switch (body.action) {
        case 'ping': return { ok: true, app: 'tts-manager-gas', version: GAS_VERSION, spreadsheet: ss.getName(), rows: Math.max(0, ss.getSheetByName(SH.TTS).getLastRow() - 1) };
        case 'sync': case 'pull': return sync_(ss, cfg, body);
        case 'delete': return sync_(ss, cfg, { deletes: (body.ids || []).map(function (id) { return { id: id, at: Date.now() }; }) });
        default: return { ok: false, error: 'action không hợp lệ: ' + body.action };
      }
    } finally { lock.releaseLock(); }
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/** "Dấu vân tay" của dữ liệu trên Sheet: app hỏi mỗi ~20 giây, thấy khác là đồng bộ ngay. */
function stamp_(ss) {
  SpreadsheetApp.flush();
  var cfg = getCfg_(ss), data = readTTS_(ss);
  var parts = [data.rows.map(function (r) { return r.wire; }), readHolidays_(ss), sharedSettings_(cfg), String(cfg.masterTab || ''), Object.keys(readTomb_(ss)).length, masterStamp_(ss, cfg.masterTab)];
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(parts), Utilities.Charset.UTF_8));
}

function sync_(ss, cfg, body) {
  ensureSheets_(ss, false);
  if (body.setMaster !== undefined && body.setMaster !== null) {
    var want = String(body.setMaster).trim();
    if (want) { var mi = masterInfo_(ss, want); if (mi.error) return { ok: false, error: mi.error }; want = mi.sh.getName(); }
    setCfg_(ss, 'masterTab', want || '(không dùng)'); MASTER_ROW_NEW = false;
  }
  guessMaster_(ss);
  cfg = getCfg_(ss);
  var now = Date.now();
  // Cài đặt dùng chung
  if (body.settings && (+body.settings.updatedAt || 0) > (+cfg.settingsUpdatedAt || 0)) {
    SHARED.forEach(function (k) { if (body.settings[k] !== undefined) setCfg_(ss, k, body.settings[k]); });
    setCfg_(ss, 'settingsUpdatedAt', +body.settings.updatedAt);
    cfg = getCfg_(ss);
  }
  // Ngày lễ
  if (body.holidays && Array.isArray(body.holidays.items) && (+body.holidays.updatedAt || 0) > (+cfg.holidaysUpdatedAt || 0)) {
    writeHolidays_(ss, body.holidays.items);
    setCfg_(ss, 'holidaysUpdatedAt', +body.holidays.updatedAt);
    cfg = getCfg_(ss);
  }
  var ctx = ctx_(ss, cfg);
  var data = readTTS_(ss), tomb = readTomb_(ss);
  // Dòng có trên Sheet nhưng ID nằm trong danh sách đã xoá và mới sửa sau lúc xoá → vẫn là dòng đó (bỏ dấu đã xoá)
  data.rows.forEach(function (r) { var id = r.wire.id; if (id && tomb[id] && (r.wire.updatedAt || 0) > tomb[id]) { removeTomb_(ss, id); delete tomb[id]; } });
  var delIds = {}; (body.deletes || []).forEach(function (d) { delIds[d.id] = 1; });
  var staleTomb = {}; Object.keys(tomb).forEach(function (id) { if (!delIds[id]) staleTomb[id] = 1; });
  fixIds_(data, staleTomb);
  // Tab master: nhận người mới / chỗ sửa / dòng bị xoá ở tab gốc của bạn
  var MS;
  try { MS = masterPre_(ss, cfg.masterTab, data, tomb, now); } catch (err) { MS = { on: false, ttsDeletes: [], imported: 0, fromMaster: 0, error: 'Tab master: ' + String((err && err.message) || err) }; }
  var byId = {}; data.rows.forEach(function (r) { if (r.wire.id && !byId[r.wire.id]) byId[r.wire.id] = r; });
  // Xoá
  var toDelete = [], newTombs = [];
  MS.ttsDeletes.forEach(function (r) {
    var id = r.wire.id; if (toDelete.indexOf(r) >= 0) return;
    if (!tomb[id]) newTombs.push({ id: id, at: now, name: r.wire.name });
    tomb[id] = now; toDelete.push(r); delete byId[id];
  });
  (body.deletes || []).forEach(function (d) {
    var r = byId[d.id];
    if (r && (r.wire.updatedAt || 0) > (+d.at || now)) return; // trên Sheet có sửa mới hơn lệnh xoá → giữ
    if (!tomb[d.id]) newTombs.push({ id: d.id, at: +d.at || now, name: r ? r.wire.name : '' });
    tomb[d.id] = +d.at || now;
    if (r) { toDelete.push(r); delete byId[d.id]; }
  });
  data.rows = data.rows.filter(function (r) { return toDelete.indexOf(r) < 0; });
  // Thêm / sửa
  var added = [];
  (body.upserts || []).forEach(function (x) {
    var w = normWire_(x);
    if (!w.id || !w.name) return;
    if (tomb[w.id] && tomb[w.id] >= (w.updatedAt || 0)) return; // đã bị xoá sau lần sửa này
    if (tomb[w.id]) { removeTomb_(ss, w.id); delete tomb[w.id]; }
    var r = byId[w.id];
    if (r) {
      if ((r.wire.updatedAt || 0) > (w.updatedAt || 0)) return; // bản trên Sheet mới hơn
      r.wire = Object.assign({}, r.wire, w); r.changed = true;
    } else {
      var nr = { idx: null, raw: null, wire: Object.assign({ track: 'Công ty', type: 'Full-time', absences: 0, makeups: 0 }, w), changed: true };
      data.rows.push(nr); byId[w.id] = nr; added.push(nr);
    }
  });
  addTomb_(ss, newTombs);
  writeTTS_(data, ctx, toDelete);
  // Đưa thay đổi sang tab master (thêm / sửa / xoá)
  var master;
  try { master = masterPost_(ss, MS, data, toDelete, now); } catch (err) { master = { added: 0, error: 'Tab master: ' + String((err && err.message) || err) }; }
  master.tab = String(cfg.masterTab || '');
  master.tabs = otherTabs_(ss);
  var alive = {}; data.rows.forEach(function (r) { alive[r.wire.id] = 1; });
  return {
    ok: true, version: GAS_VERSION, serverTime: now, spreadsheet: ss.getName(), stamp: stamp_(ss), master: master,
    interns: data.rows.map(function (r) { return r.wire; }),
    deletedIds: Object.keys(tomb).filter(function (id) { return !alive[id]; }),
    holidays: { updatedAt: +cfg.holidaysUpdatedAt || 0, items: readHolidays_(ss) },
    settings: sharedSettings_(cfg)
  };
}

/* ============================ Tab master (tab gốc của bạn) ============================ */
function otherTabs_(ss) {
  var own = [SH.TTS, SH.HOL, SH.CFG, SH.DEL, SH.IMP, SH.MDEL];
  return ss.getSheets().filter(function (s) { return own.indexOf(s.getName()) < 0 && !s.isSheetHidden(); }).map(function (s) { return s.getName(); });
}
/** Đoán tên cột của tab master (tiêu đề do bạn tự đặt) */
function masterKey_(h) {
  var n = E.stripVN(h).replace(/[\s_\-:*().]+/g, ' ').trim();
  if (!n) return '';
  var has = function (re) { return re.test(n); };
  if (/^(stt|tt|no|#|so thu tu|so tt)$/.test(n)) return 'stt';
  if (/^(id|id tts)$/.test(n)) return 'id';
  if (/^(ma|ma tts|ma ho so|ma so|ma nv|ma nhan vien|ma thuc tap sinh)$/.test(n)) return 'code'; // mã riêng của bạn (VD TTS-291) — giữ nguyên
  var k = keyOfHeader_(h); if (k) return k;
  if (has(/ho va ten|ho ten|ho & ten|full ?name|^ten (tts|thuc tap sinh|nhan su|ung vien|day du)/)) return 'name';
  if (has(/da lam|con lai|tien do/) || (has(/ket thuc/) && has(/thuc te/))) return '';
  if (has(/dien thoai|sdt|so dt|phone|mobile/)) return 'phone';
  if (has(/mail/)) return 'email';
  if (has(/\bcv\b/)) return 'cv';
  if (has(/ly do/)) return 'stopReason';
  if (has(/ngay dung|ngay nghi viec/)) return 'stopDate';
  if (has(/ket thuc|\bend\b/)) return has(/truong/) ? 'schoolEnd' : 'endDate';
  if (has(/onboard|bat dau|ngay vao|nhan viec|\bstart/)) return 'onboard';
  if (has(/lam bu|ngay bu|buoi bu/)) return 'makeups';
  if (has(/buoi nghi|ngay nghi|nghi phep/)) return 'absences';
  if (has(/buoi/)) return 'perWeek';
  if (has(/lich/)) return 'schedule';
  if (has(/hinh thuc|che do|full ?time|part ?time/)) return 'type';
  if (has(/^dien\b|dien thuc tap/)) return 'track';
  if (has(/trang thai|tinh trang|status/)) return 'status';
  if (has(/ghi chu|note/)) return 'note';
  if (has(/nguon/)) return 'source';
  if (has(/tao luc|ngay tao|ngay nhap|dau thoi gian|timestamp/)) return 'createdAt';
  if (has(/^team$|phong ban|bo phan|^nhom$/)) return 'team';
  if (has(/truong dh|truong cd|dai hoc|cao dang|^truong$|truong hoc/)) return 'school';
  if (has(/nganh|ky nang/)) return 'major';
  if (has(/gioi tinh|gender/)) return 'gender';
  return '';
}
/** Tìm tab master + dòng tiêu đề (trong 15 dòng đầu) + vị trí các cột nhận dữ liệu */
function masterInfo_(ss, name) {
  name = String(name || '').trim();
  if ([SH.TTS, SH.HOL, SH.CFG, SH.DEL, SH.IMP, SH.MDEL].indexOf(name) >= 0) return { error: 'Tab master phải là tab gốc của bạn, không phải tab "' + name + '" của TTS Manager' };
  var sh = ss.getSheetByName(name);
  if (!sh) { var low = E.stripVN(name); ss.getSheets().forEach(function (s) { if (!sh && E.stripVN(s.getName()).trim() === low) sh = s; }); }
  if (!sh) return { error: 'Không tìm thấy tab master "' + name + '" trong Google Sheet' };
  var lastRow = sh.getLastRow(), width = Math.min(sh.getLastColumn(), 200);
  if (!lastRow || !width) return { error: 'Tab master "' + sh.getName() + '" chưa có dòng tiêu đề (cần ít nhất cột Họ và tên)' };
  var top = sh.getRange(1, 1, Math.min(15, lastRow), width).getValues(), best = null;
  top.forEach(function (row, i) {
    var cm = {}, n = 0, own = 0, heads = [];
    row.forEach(function (h, j) {
      var mine = String(h).trim() !== '';
      // ô tiêu đề gộp 2–3 dòng (VD "Họ và tên" gộp dòng 4–5) → giá trị nằm ở dòng trên
      for (var u = i - 1; !mine && u >= Math.max(0, i - 2) && String(h).trim() === ''; u--) h = top[u][j];
      heads.push(h);
      var k = masterKey_(h); if (k && !(k in cm)) { cm[k] = j; n++; if (mine) own++; }
    });
    if (cm.name != null && n >= 2 && own >= 2 && (!best || n > best.n)) best = { headRow: i + 1, cm: cm, n: n, heads: heads };
  });
  // Nhiều cột cùng loại (VD 1 cột "ngày bắt đầu" đang ẩn và trống + cột "Ngày bắt đầu thực tế") → lấy cột có nhiều dữ liệu nhất
  if (best && lastRow > best.headRow) {
    var cands = {}, multi = false;
    best.heads.forEach(function (h, j) { var k = masterKey_(h); if (!k || k === 'id' || k === 'name') return; (cands[k] = cands[k] || []).push(j); if (cands[k].length > 1) multi = true; });
    if (multi) {
      var body = sh.getRange(best.headRow + 1, 1, lastRow - best.headRow, width).getValues();
      Object.keys(cands).forEach(function (k) {
        if (cands[k].length < 2) return;
        var top1 = -1, at = best.cm[k];
        cands[k].forEach(function (j) { var c = 0; body.forEach(function (r) { if (String(r[best.cm.name]).trim() !== '' && String(r[j]).trim() !== '') c++; }); if (c > top1) { top1 = c; at = j; } });
        best.cm[k] = at;
      });
    }
  }
  if (!best) return { error: 'Tab master "' + sh.getName() + '" chưa có dòng tiêu đề nhận ra được (cần cột "Họ và tên" và ít nhất 1 cột khác như "Số điện thoại", "Email", "Ngày onboard")' };
  best.sh = sh; best.width = width;
  return best;
}
/** Lần đầu có dòng cấu hình "Tab master": nếu file chỉ có đúng 1 tab trông giống danh sách TTS thì chọn luôn tab đó */
function guessMaster_(ss) {
  MASTER_ROW_NEW = false;
  var cfg = getCfg_(ss);
  if (cfg.masterOff || String(cfg.masterTab || '').trim()) return;
  var found = otherTabs_(ss).filter(function (n) { var m = masterInfo_(ss, n); return !m.error; });
  if (found.length > 1) { var named = found.filter(function (n) { return /master/i.test(n); }); if (named.length === 1) found = named; }
  if (found.length === 1) setCfg_(ss, 'masterTab', found[0]);
}
function nameKey_(v) { return E.stripVN(v).replace(/\s+/g, ' ').trim(); }
var M_FIELDS = ['name', 'phone', 'email', 'cv', 'gender', 'team', 'school', 'major', 'onboard', 'type', 'track', 'schedule', 'perWeek', 'absences', 'makeups', 'schoolEnd', 'stopDate', 'stopReason', 'note'];
/** Giá trị 1 ô của tab master ở dạng chuẩn để so sánh. null = ô có chữ nhưng không hiểu được → không đụng tới ô đó. */
function mCanon_(k, v, tz) {
  if (v === '' || v === null || v === undefined) return '';
  if (DATE_KEYS.indexOf(k) >= 0) { if (!String(v).trim()) return ''; return dateOut_(v, tz) || null; }
  if (k === 'name') return String(v).trim().replace(/\s+/g, ' ');
  if (k === 'phone') return E.normPhone(v);
  if (k === 'type') return String(v).trim() ? (E.normType(v) || null) : '';
  if (k === 'track') return String(v).trim() ? (/truong|school|lien\s*ket|cong\s*ty|company|doanh\s*nghiep/.test(E.stripVN(v)) ? E.normTrack(v) : null) : '';
  if (k === 'schedule') { if (!String(v).trim()) return ''; var g = E.parseGrid(String(v)); return g ? E.formatGrid(g) : null; }
  if (NUM_KEYS.indexOf(k) >= 0) { if (typeof v === 'number' || /^\s*\d+\s*$/.test(String(v))) { var n = Math.round(+v); return n > 0 ? String(n) : ''; } return String(v).trim() ? null : ''; }
  return String(v).trim();
}
/** Giá trị của hồ sơ (bên app / tab Danh sách TTS) ở cùng dạng chuẩn */
function mWire_(k, w) {
  if (NUM_KEYS.indexOf(k) >= 0) return +w[k] > 0 ? String(Math.round(+w[k])) : '';
  if (k === 'name') return String(w.name || '').trim().replace(/\s+/g, ' ');
  if (k === 'phone') return E.normPhone(w.phone);
  if (k === 'type') return w.type || 'Full-time';
  if (k === 'track') return w.track || 'Công ty';
  if (k === 'schedule') { var g = E.parseGrid(w.schedule); return g ? E.formatGrid(g) : String(w.schedule || '').trim(); }
  return String(w[k] == null ? '' : w[k]).trim();
}
function mCell_(k, s, tz, vocab) { if (s === '') return ''; if (k === 'phone' && /^0\d{3} \d{3} \d{3}$/.test(s)) return s.replace(/ /g, ''); if (k === 'type' && vocab && vocab[s]) return vocab[s]; if (DATE_KEYS.indexOf(k) >= 0) return dateIn_(s, tz); if (NUM_KEYS.indexOf(k) >= 0) return +s; return s; }
function mApply_(w, k, v) {
  if (k === 'absences' || k === 'makeups') w[k] = +v || 0;
  else if (k === 'perWeek') { if (!w.schedule) w.perWeek = +v || 0; }
  else if (k === 'schedule') { w.schedule = v; if (v) w.perWeek = E.gridCount(E.parseGrid(v)); }
  else if (k === 'type') w.type = v || 'Full-time';
  else if (k === 'track') w.track = v || 'Công ty';
  else if (k === 'name') { if (v) w.name = v; }
  else w[k] = v;
}
function readSnap_(ss) {
  var sh = ss.getSheetByName(SH.IMP), map = {};
  if (!sh || sh.getLastRow() < 2) return map;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    if (r[0] === '' || typeof r[1] !== 'string' || r[1].charAt(0) !== '{') return;
    try { map[String(r[0])] = JSON.parse(r[1]); } catch (e) { /* bỏ qua */ }
  });
  return map;
}
function writeSnap_(ss, snap, old) {
  var ids = Object.keys(snap).sort(), rows = ids.map(function (id) { return [id, JSON.stringify(snap[id])]; });
  var before = Object.keys(old).sort().map(function (id) { return [id, JSON.stringify(old[id])]; });
  if (JSON.stringify(rows) === JSON.stringify(before)) return;
  var sh = ss.getSheetByName(SH.IMP);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 2).setValues(rows);
}
function masterStamp_(ss, tabName) {
  if (!String(tabName || '').trim()) return '';
  var m = masterInfo_(ss, tabName); if (m.error) return m.error;
  var n = m.sh.getLastRow() - m.headRow; if (n <= 0) return '';
  var cols = Object.keys(m.cm).filter(function (k) { return k === 'id' || k === 'code' || k === 'endDate' || M_FIELDS.indexOf(k) >= 0; }).map(function (k) { return m.cm[k]; });
  var nc = m.cm.name, ic = m.cm.id;
  return m.sh.getRange(m.headRow + 1, 1, n, m.width).getValues().filter(function (r) { return String(r[nc]).trim() !== '' || (ic != null && String(r[ic]).trim() !== ''); }).map(function (r) { return cols.map(function (c) { return r[c]; }); });
}
/**
 * Bước 1 của đồng bộ tab master (trước khi nhận thay đổi từ app):
 *  • dòng master chưa có ID → ghép với hồ sơ đang có (trùng SĐT / email / họ tên) hoặc nhập thành hồ sơ mới
 *  • dòng master bị sửa (khác lần đồng bộ trước) → sửa hồ sơ
 *  • dòng master bị xoá → xoá hồ sơ (trả về trong ttsDeletes)
 */
function masterPre_(ss, tabName, data, tomb, now) {
  var MS = { on: false, ttsDeletes: [], imported: 0, fromMaster: 0, rows: [], ids: {}, snap: {} };
  tabName = String(tabName || '').trim(); if (!tabName) return MS;
  var m = masterInfo_(ss, tabName); if (m.error) { MS.error = m.error; return MS; }
  var sh = m.sh, cm = m.cm, tz = ss.getSpreadsheetTimeZone();
  // Tab có cột mã riêng (VD "Mã TTS": TTS-001…) → ghép dòng theo mã đó, KHÔNG cần cột "ID TTS". Tab không có mã → thêm cột "ID TTS".
  var useCode = cm.code != null;
  if (!useCode && cm.id == null) { var c = sh.getLastColumn() + 1; sh.getRange(m.headRow, c).setValue('ID TTS'); cm.id = c - 1; m.width = Math.max(m.width, c); }
  var n = sh.getLastRow() - m.headRow;
  var vals = n > 0 ? sh.getRange(m.headRow + 1, 1, n, m.width).getValues() : [];
  var snap = readSnap_(ss), keys = M_FIELDS.filter(function (k) { return cm[k] != null; });
  var idOf = {}; Object.keys(snap).forEach(function (id) { if (snap[id]['#']) idOf[snap[id]['#']] = id; });
  if (useCode && cm.id != null) { // bản trước đã thêm cột "ID TTS" → chuyển sang ghép theo mã rồi xoá cột đó
    vals.forEach(function (row) { var c0 = String(row[cm.code]).trim(), i0 = String(row[cm.id]).trim(); if (c0 && i0) idOf[c0] = i0; });
    if (E.stripVN(m.heads[cm.id]).replace(/\s+/g, ' ').trim() === 'id tts') MS.dropIdCol = cm.id;
  }
  // Link CV: ô là "chip" tệp hoặc chữ có gắn link → lấy đường link thật
  if (cm.cv != null && n > 0) {
    try {
      var rich = sh.getRange(m.headRow + 1, cm.cv + 1, n, 1).getRichTextValues();
      if (Array.isArray(rich)) vals.forEach(function (row, i) {
        var v = String(row[cm.cv]).trim(); if (!v || /^https?:\/\//i.test(v) || !rich[i] || !rich[i][0]) return;
        var rt = rich[i][0], u = rt.getLinkUrl && rt.getLinkUrl();
        if (!u && rt.getRuns) rt.getRuns().forEach(function (x) { if (!u && x.getLinkUrl()) u = x.getLinkUrl(); });
        if (u) row[cm.cv] = u;
      });
    } catch (err) { /* không đọc được link → giữ chữ trong ô */ }
  }
  var byId = {}; data.rows.forEach(function (r) { if (r.wire.id) byId[r.wire.id] = r; });
  var rows = [], ids = {}, vc = {}, code = { max: 0, pre: '', pad: 0 };
  var endF = null; // công thức ở cột Ngày kết thúc (nếu có) → không ghi đè
  if (cm.endDate != null && n > 0) { try { endF = sh.getRange(m.headRow + 1, cm.endDate + 1, n, 1).getFormulas(); if (!Array.isArray(endF)) endF = null; } catch (err) { endF = null; } }
  vals.forEach(function (row, i) {
    if (cm.code != null) { var cmatch = String(row[cm.code]).trim().match(/^(.*?)(\d+)$/); if (cmatch && +cmatch[2] >= code.max) code = { max: +cmatch[2], pre: cmatch[1], pad: cmatch[2].charAt(0) === '0' ? cmatch[2].length : 0 }; }
    if (cm.type != null) { var tv = String(row[cm.type]).trim(), tn = tv && E.normType(tv); if (tn) { vc[tn] = vc[tn] || {}; vc[tn][tv] = (vc[tn][tv] || 0) + 1; } }
    var code0 = useCode ? String(row[cm.code]).trim() : '';
    var id = (cm.id != null && String(row[cm.id]).trim()) || (code0 && idOf[code0]) || '', name = mCanon_('name', row[cm.name], tz);
    if (!name && !id) return;
    if (id && ids[id]) id = ''; // chép dòng → dòng sau là người mới
    var R = { rn: m.headRow + 1 + i, id: id, name: name, raw: row, mf: {}, del: false, fresh: !id, isNew: false, code: code0 };
    keys.forEach(function (k) { R.mf[k] = mCanon_(k, row[cm[k]], tz); });
    R.end = cm.endDate != null ? mCanon_('endDate', row[cm.endDate], tz) : null;
    R.endLocked = !!(endF && endF[i] && endF[i][0]);
    // ngày do chính app điền lần trước (ô vốn trống) không tính là ngày của bạn
    R.endMine = !!(R.end && id && snap[id] && snap[id]['@end'] === R.end);
    R.endSheet = R.endMine ? '' : R.end;
    if (id) ids[id] = R;
    rows.push(R);
  });
  var lost = []; // hồ sơ phải xoá theo tab master
  var newWire = function (R, id) {
    var w = { id: id || newId_(), name: R.name, phone: '', email: '', cv: '', gender: '', team: '', school: '', major: '', onboard: '', type: 'Full-time', track: 'Công ty', schedule: '', perWeek: 0, absences: 0, makeups: 0, schoolEnd: '', endFixed: '', stopDate: '', stopReason: '', note: '', log: '', checklist: '', source: 'Master', createdAt: (cm.createdAt != null && tsOut_(R.raw[cm.createdAt])) || now, updatedAt: now };
    ['schedule'].concat(keys).forEach(function (k) { if (R.mf[k]) mApply_(w, k, R.mf[k]); });
    if (R.endSheet) w.endFixed = R.endSheet;
    var r = { idx: null, raw: null, wire: w, changed: true };
    data.rows.push(r); byId[w.id] = r; R.id = w.id; R.isNew = true; R.writeId = true; ids[w.id] = R; MS.imported++;
  };
  // 1) dòng chưa có ID
  var cand = data.rows.filter(function (r) { return !ids[r.wire.id]; });
  var unlinked = rows.filter(function (R) { if (!R.id && !R.name) R.del = true; return !R.id && R.name; });
  var found = E.matchRows(unlinked.map(function (R) { return { name: R.name, phone: R.mf.phone, email: R.mf.email, onboard: R.mf.onboard }; }),
    cand.map(function (r) { return r.wire; }), true);
  unlinked.forEach(function (R, k) {
    var r = cand[found[k].i];
    if (r) { R.id = r.wire.id; R.writeId = true; ids[R.id] = R; } else newWire(R, '');
  });
  cand = cand.filter(function (r) { return !ids[r.wire.id]; });
  // 2) dòng đã có ID
  rows.forEach(function (R) {
    if (R.del || R.isNew) return;
    var r = byId[R.id];
    if (!R.name) { R.del = true; if (r) lost.push(r); return; }      // xoá trắng nội dung dòng = xoá
    if (!r) { if (snap[R.id] || tomb[R.id]) R.del = true; else { delete ids[R.id]; newWire(R, R.id); } return; } // hồ sơ đã bị xoá bên app → xoá dòng master
    var sf = snap[R.id] || {}, ch = false;
    keys.forEach(function (k) {
      var v = R.mf[k]; if (v === null || v === (sf[k] || '')) return;
      if (v === mWire_(k, r.wire)) return;
      mApply_(r.wire, k, v); ch = true;
    });
    if (R.endSheet !== null && R.endSheet !== (r.wire.endFixed || '')) { r.wire.endFixed = R.endSheet; ch = true; }
    if (ch) { r.wire.updatedAt = now; r.changed = true; MS.fromMaster++; }
  });
  // 3) dòng đã từng đồng bộ nhưng không còn trong tab master
  var linked = 0;
  Object.keys(snap).forEach(function (id) { if (!byId[id]) return; linked++; if (!ids[id]) lost.push(byId[id]); });
  // Lần ghép đầu tiên: tab master là gốc → hồ sơ không có trong tab master bị bỏ khỏi app (giữ bản sao ở tab ẩn)
  var firstDrop = [];
  if (!Object.keys(snap).length && rows.some(function (R) { return R.name && !R.del; })) {
    firstDrop = cand.slice();
    var bak = ss.getSheetByName(SH.MDEL);
    firstDrop.forEach(function (r) { bak.appendRow([new Date(now), SH.TTS, r.wire.name, r.wire.phone || '', r.wire.email || '', JSON.stringify(r.wire)]); });
    MS.dropped = firstDrop.length;
  }
  if (lost.length > 5 && lost.length > linked / 2) { MS.warn = 'Tab master vừa mất ' + lost.length + ' dòng cùng lúc (hơn nửa danh sách) nên app KHÔNG xoá theo mà chép lại các dòng đó vào tab master. Muốn xoá nhiều người, hãy xoá trên app.'; lost = []; }
  MS.ttsDeletes = lost.concat(firstDrop);
  MS.vocab = {}; Object.keys(vc).forEach(function (t) { MS.vocab[t] = Object.keys(vc[t]).sort(function (a, b) { return vc[t][b] - vc[t][a]; })[0]; });
  MS.code = code; MS.vals = vals; MS.useCode = useCode; MS.endF = endF;
  MS.on = true; MS.m = m; MS.sh = sh; MS.cm = cm; MS.keys = keys; MS.rows = rows; MS.ids = ids; MS.snap = snap; MS.tz = tz;
  return MS;
}
/** Bước 2 (sau khi đã nhận thay đổi từ app và ghi tab Danh sách TTS): đưa thay đổi sang tab master */
function masterPost_(ss, MS, data, toDelete, now) {
  var out = { added: 0, imported: MS.imported, fromMaster: MS.fromMaster, updated: 0, deleted: 0, removed: MS.ttsDeletes.length };
  if (MS.error) out.error = MS.error;
  if (MS.warn) out.error = MS.warn;
  if (!MS.on) return out;
  var sh = MS.sh, cm = MS.cm, keys = MS.keys, tz = MS.tz, m = MS.m;
  var byId = {}; data.rows.forEach(function (r) { byId[r.wire.id] = r; });
  var gone = {}; toDelete.forEach(function (r) { gone[r.wire.id] = 1; });
  var snap = {}, lastStt = 0, lastRow = m.headRow, failed = 0;
  // Ô / dải ô được bảo vệ mà tài khoản chạy script không sửa được → KHÔNG thử ghi vào đó.
  // (Google chỉ báo lỗi bảo vệ khi lưu cả loạt thay đổi, lúc đó mọi thay đổi khác trong lần đồng bộ cũng mất theo.)
  var blocks = [], locked = false, open = [];
  var box = function (g) { return [g.getRow(), g.getLastRow(), g.getColumn(), g.getLastColumn()]; };
  try {
    sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { if (!p.isWarningOnly() && !p.canEdit()) blocks.push(box(p.getRange())); });
    sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(function (p) { if (p.isWarningOnly() || p.canEdit()) return; locked = true; p.getUnprotectedRanges().forEach(function (g) { open.push(box(g)); }); });
  } catch (e) { /* không đọc được danh sách bảo vệ → cứ thử ghi */ }
  var hit = function (r1, r2, c1, c2) {
    if (locked) return !open.some(function (o) { return r1 >= o[0] && r2 <= o[1] && c1 >= o[2] && c2 <= o[3]; });
    return blocks.some(function (b) { return r1 <= b[1] && r2 >= b[0] && c1 <= b[3] && c2 >= b[2]; });
  };
  var maxC = sh.getMaxColumns(), maxR = sh.getMaxRows();
  var put = function (rn, col, v) { if (hit(rn, rn, col + 1, col + 1)) { failed++; return; } try { sh.getRange(rn, col + 1).setValue(v); } catch (e) { failed++; } };
  var nextCode = function () { var num = String(++MS.code.max); while (num.length < MS.code.pad) num = '0' + num; return MS.code.pre + num; };
  MS.rows.forEach(function (R) {
    if (R.rn > lastRow) lastRow = R.rn;
    if (cm.stt != null && typeof R.raw[cm.stt] === 'number' && !R.del) lastStt = Math.max(lastStt, R.raw[cm.stt]);
    if (R.del) return;
    var r = byId[R.id];
    if (!r || gone[R.id]) { R.del = true; return; }
    if (MS.useCode) { if (!R.code && MS.code.max) { R.code = nextCode(); put(R.rn, cm.code, R.code); } }
    else if (R.writeId) put(R.rn, cm.id, R.id);
    var tf = {}, ch = false;
    keys.forEach(function (k) {
      tf[k] = mWire_(k, r.wire);
      if (R.mf[k] === null || tf[k] === R.mf[k]) return;
      if (R.mf[k] === '' && ((k === 'type' && tf[k] === 'Full-time') || (k === 'track' && tf[k] === 'Công ty'))) return; // không điền giá trị mặc định vào ô trống của bạn
      put(R.rn, cm[k], mCell_(k, tf[k], tz, MS.vocab)); ch = true;
    });
    if (cm.endDate != null && R.end !== null && !R.endLocked && !r.wire.endFixed) { // ô Ngày kết thúc trống (hoặc do app điền) → điền ngày app tự tính
      var want = (r.derived && r.derived.ev && r.derived.ev.endDate) || '';
      if (want !== R.end) { put(R.rn, cm.endDate, want ? dateIn_(want, tz) : ''); ch = true; }
      if (want) tf['@end'] = want;
    }
    if (ch && !R.isNew && !R.fresh) out.updated++;
    if (R.code) tf['#'] = R.code;
    snap[R.id] = tf;
  });
  // hồ sơ chưa có trong tab master → thêm cuối bảng
  // (ngay sau dòng cuối đang có người — không dựa vào dòng cuối của sheet vì bên dưới có thể đã điền sẵn mã / công thức).
  // Các cột tự tính của bạn (Ngày kết thúc, Trạng thái…) không bị ghi.
  var at = lastRow + 1;
  data.rows.forEach(function (r) {
    var w = r.wire; if (MS.ids[w.id]) return;
    // Dòng mới lấy định dạng của dòng ngay trên (không in đậm / khác cỡ chữ so với các dòng khác)
    if (at - 1 > m.headRow && !hit(at, at, 1, m.width)) { try { sh.getRange(at - 1, 1, 1, m.width).copyTo(sh.getRange(at, 1, 1, m.width), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); } catch (e) { /* bỏ qua */ } }
    var tf = {}, v = { id: w.id, stt: ++lastStt };
    keys.forEach(function (k) { tf[k] = mWire_(k, w); v[k] = mCell_(k, tf[k], tz, MS.vocab); });
    if (cm.code != null && MS.code.max) {
      var cur = MS.vals[at - m.headRow - 1], have = cur ? String(cur[cm.code]).trim() : '';
      if (!have) { SpreadsheetApp.flush(); have = String(sh.getRange(at, cm.code + 1).getValue()).trim(); }
      if (!have) { have = nextCode(); v.code = have; }
      tf['#'] = have;
    }
    var wantN = (!w.endFixed && r.derived && r.derived.ev && r.derived.ev.endDate) || '', fN = MS.endF && MS.endF[at - m.headRow - 1];
    if (cm.endDate != null && wantN && !(fN && fN[0])) { put(at, cm.endDate, dateIn_(wantN, tz)); tf['@end'] = wantN; }
    (MS.useCode ? ['stt', 'code'] : ['id', 'stt', 'code']).concat(keys).forEach(function (k) { if (cm[k] != null && v[k] !== undefined && v[k] !== '' && v[k] !== null) put(at, cm[k], v[k]); });
    snap[w.id] = tf; at++; out.added++;
  });
  // xoá dòng master (từ dưới lên), giữ bản sao ở tab ẩn
  var dels = MS.rows.filter(function (R) { return R.del; }).sort(function (a, b) { return b.rn - a.rn; });
  if (dels.length) {
    var bak = ss.getSheetByName(SH.MDEL);
    dels.forEach(function (R) {
      if (R.name) { try { bak.appendRow([new Date(now), sh.getName()].concat(R.raw)); } catch (e) { /* bỏ qua */ } }
      if (!hit(R.rn, R.rn, 1, maxC)) { try { sh.deleteRow(R.rn); if (R.name) out.deleted++; return; } catch (e) { /* xuống dưới */ } }
      // Dòng có ô được bảo vệ nên không xoá được cả dòng → xoá trắng các ô app quản lý
      try { if (hit(R.rn, R.rn, cm.name + 1, cm.name + 1)) throw 0; if (R.name) { sh.getRange(R.rn, cm.name + 1).setValue(''); out.deleted++; } keys.concat(cm.id != null ? ['id'] : []).forEach(function (k) { if (k !== 'name' && R.raw[cm[k]] !== '') put(R.rn, cm[k], ''); }); }
      catch (e2) { failed++; if (R.id && MS.snap[R.id]) snap[R.id] = MS.snap[R.id]; } // vẫn không được → nhớ lại để lần sau thử tiếp, không nhập lại người đã xoá
    });
  }
  if (MS.dropIdCol != null) { if (hit(1, maxR, MS.dropIdCol + 1, MS.dropIdCol + 1)) failed++; else { try { sh.deleteColumn(MS.dropIdCol + 1); } catch (e) { failed++; } } }
  try { SpreadsheetApp.flush(); } catch (e) { failed++; }
  try { writeSnap_(ss, snap, MS.snap); } catch (e) { failed++; }
  if (failed && !out.error) out.error = 'Tab master có ô được bảo vệ: ' + failed + ' chỗ chưa ghi/xoá được. Vào Dữ liệu → Bảo vệ trang tính và dải ô để cấp quyền sửa hoặc gỡ bảo vệ.';
  var s = [];
  if (out.imported) s.push('lấy từ tab master ' + out.imported + ' người');
  if (out.fromMaster) s.push('tab master sửa ' + out.fromMaster);
  if (MS.dropped) { out.removed -= MS.dropped; s.push('bỏ ' + MS.dropped + ' người không có trong tab master'); }
  if (out.removed) s.push('xoá theo tab master ' + out.removed);
  if (out.added) s.push('tab master +' + out.added);
  if (out.updated) s.push('cập nhật tab master ' + out.updated);
  if (out.deleted) s.push('xoá ở tab master ' + out.deleted);
  out.summary = s.join(' · ');
  return out;
}
function dongBoMaster() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), cfg = getCfg_(ss);
  if (!String(cfg.masterTab || '').trim()) { ui.alert('Chưa chọn tab master. Vào menu 📋 TTS → Chọn tab master.'); return; }
  var lock = LockService.getDocumentLock() || LockService.getScriptLock(); lock.waitLock(20000);
  try { var res = sync_(ss, cfg, {}); ui.alert(res.master.error || ('Đã đồng bộ tab "' + cfg.masterTab + '"' + (res.master.summary ? ': ' + res.master.summary : ' — không có gì thay đổi') + '.')); } finally { lock.releaseLock(); }
}
function chonTabMaster() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  ensureSheets_(ss, false); MASTER_ROW_NEW = false;
  var cfg = getCfg_(ss);
  var r = ui.prompt('TTS Manager — tab master', 'Gõ tên tab gốc của bạn. Tab này sẽ đồng bộ 2 chiều với app: thêm, sửa, xoá ở bên nào thì bên kia theo (dòng bị xoá được giữ bản sao ở tab ẩn "' + SH.MDEL + '"). Dòng được ghép theo cột mã của bạn (VD Mã TTS); tab không có cột mã thì sẽ có thêm cột "ID TTS".\n\nCác tab hiện có: ' + otherTabs_(ss).join(', ') + '\nĐang chọn: ' + (cfg.masterTab || '(chưa chọn)') + '\n\nĐể trống rồi bấm OK để tắt.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var name = r.getResponseText().trim();
  if (!name) { setCfg_(ss, 'masterTab', '(không dùng)'); ui.alert('Đã tắt đồng bộ với tab master.'); return; }
  var m = masterInfo_(ss, name);
  if (m.error) { ui.alert(m.error); return; }
  setCfg_(ss, 'masterTab', m.sh.getName());
  var cols = Object.keys(m.cm).map(function (k) { return String(m.heads[m.cm[k]]); });
  ui.alert('Đã chọn tab master "' + m.sh.getName() + '" (tiêu đề ở dòng ' + m.headRow + ').\n\nCác cột sẽ nhận dữ liệu: ' + cols.join(', ') + '.\n\nLần đồng bộ tới (hoặc menu 📋 TTS → Đồng bộ tab master ngay) sẽ ghép 2 danh sách.');
}

/* ============================ Sửa trực tiếp trên Sheet ============================ */
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet(), name = sh.getName(), ss = sh.getParent();
    if (name === SH.HOL) { setCfg_(ss, 'holidaysUpdatedAt', Date.now()); recompute_(ss); return; }
    if (name === SH.CFG) {
      var label = String(sh.getRange(e.range.getRow(), 1).getValue()).trim();
      var k = CFG_KEYS.filter(function (c) { return c[1] === label; })[0];
      if (k && SHARED.indexOf(k[0]) >= 0) { setCfg_(ss, 'settingsUpdatedAt', Date.now()); recompute_(ss); }
      return;
    }
    if (name !== SH.TTS) return;
    var r0 = Math.max(2, e.range.getRow()), r1 = e.range.getLastRow();
    if (r1 < 2) return;
    var cm = headerMap_(sh), keyAt = {};
    Object.keys(cm).forEach(function (k) { keyAt[cm[k] + 1] = k; });
    var input = false;
    for (var c = e.range.getColumn(); c <= e.range.getLastColumn(); c++) { var key = keyAt[c]; if (key && DERIVED.indexOf(key) < 0 && TS_KEYS.indexOf(key) < 0 && key !== 'id') input = true; }
    if (!input) return;
    var cfg = getCfg_(ss), ctx = ctx_(ss, cfg), tz = ctx.tz, width = sh.getLastColumn(), now = Date.now();
    if (r1 - r0 + 1 > 15) { // dán nhiều dòng một lúc → xử lý theo lô cho nhanh
      var data = readTTS_(ss);
      data.rows.forEach(function (r) { var rn = r.idx + 2; if (rn >= r0 && rn <= r1) { r.wire.updatedAt = now; r.changed = true; } });
      fixIds_(data, null);
      writeTTS_(data, ctx, []);
      return;
    }
    var vals = sh.getRange(r0, 1, r1 - r0 + 1, width).getValues();
    var idCount = {}; // chép 1 dòng có sẵn → trùng ID → dòng vừa dán nhận ID mới
    if (cm.id != null && sh.getLastRow() > 1) sh.getRange(2, cm.id + 1, sh.getLastRow() - 1, 1).getValues().forEach(function (x) { var k = String(x[0]).trim(); if (k) idCount[k] = (idCount[k] || 0) + 1; });
    vals.forEach(function (row, i) {
      if (!row.some(function (v) { return v !== '' && v !== null; })) return;
      var w = rowToWire_(row, cm, tz);
      var rIdx = r0 + i;
      var put = function (k, v) { if (cm[k] != null) sh.getRange(rIdx, cm[k] + 1).setValue(v); };
      var dup = w.id && idCount[w.id] > 1;
      if (!w.id || dup) put('id', newId_());
      if (!w.createdAt || dup) put('createdAt', new Date(now));
      if (!w.source) put('source', 'Sheet');
      put('updatedAt', new Date(now));
      if (cm.schedule != null && w.schedule) { var g = E.parseGrid(w.schedule); if (g) { var f = E.formatGrid(g); if (f !== w.schedule) put('schedule', f); if (cm.perWeek != null) put('perWeek', E.gridCount(g)); } }
      if (cm.phone != null && w.phone && String(row[cm.phone]) !== w.phone) put('phone', w.phone);
      var d = derive_(w, ctx);
      DERIVED.forEach(function (k) { put(k, d[k]); });
    });
  } catch (err) { console.error(err); }
}

/* ============================ Email nhắc việc ============================ */
function batNhacHangNgay() {
  tatNhacHangNgay(true);
  var cfg = getCfg_(SpreadsheetApp.getActive());
  ScriptApp.newTrigger('hangNgay').timeBased().everyDays(1).atHour(Math.max(0, Math.min(23, +cfg.emailHour || 8))).create();
  var ui = SpreadsheetApp.getUi();
  ui.alert('TTS Manager', 'Đã bật: mỗi ngày khoảng ' + (+cfg.emailHour || 8) + 'h, Sheet tự tính lại và gửi email tới: ' + (cfg.notifyEmails || '(chưa có email — điền ở tab ' + SH.CFG + ')') + '.\nChỉ gửi khi có việc cần làm.', ui.ButtonSet.OK);
}
function tatNhacHangNgay(silent) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'hangNgay') ScriptApp.deleteTrigger(t); });
  if (silent !== true) SpreadsheetApp.getUi().alert('Đã tắt email nhắc việc hằng ngày.');
}
function hangNgay() {
  var ss = SpreadsheetApp.getActive();
  var lock = LockService.getDocumentLock() || LockService.getScriptLock(); lock.waitLock(30000);
  try { recompute_(ss); } finally { lock.releaseLock(); }
  guiEmail_(ss, false);
}
function guiEmailNhacNgay() {
  var ss = SpreadsheetApp.getActive();
  recompute_(ss);
  var r = guiEmail_(ss, true);
  SpreadsheetApp.getUi().alert(r);
}
function guiEmail_(ss, force) {
  var cfg = getCfg_(ss), ctx = ctx_(ss, cfg);
  var to = String(cfg.notifyEmails || '').split(/[,;\s]+/).filter(function (x) { return x && E.validEmail(x); }).join(',');
  if (!to) return 'Chưa có email nhận nhắc việc — điền ở tab ' + SH.CFG + '.';
  if (!force && String(cfg.lastEmail) === ctx.today) return 'Hôm nay đã gửi rồi.';
  var data = readTTS_(ss);
  var onb = [], end = [], miss = [];
  data.rows.forEach(function (r) {
    var d = derive_(r.wire, ctx), ev = d.ev, w = r.wire;
    if (ev.status === 'soon_onboard' || ev.status === 'onboard_today') onb.push([w, ev]);
    else if (ev.status === 'ending' || ev.status === 'end_today') end.push([w, ev]);
    else if (ev.status === 'missing' && (ev.daysToOnboard === null || ev.daysToOnboard <= 14)) miss.push([w, ev]);
  });
  if (!onb.length && !end.length && !miss.length) { if (force) return 'Không có việc nào cần nhắc hôm nay.'; return 'Không có việc.'; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var rel = function (n) { return n === 0 ? 'hôm nay' : n === 1 ? 'ngày mai' : 'còn ' + n + ' ngày'; };
  var table = function (title, color, rows, cols) {
    if (!rows.length) return '';
    return '<h3 style="margin:22px 0 8px;color:' + color + '">' + title + ' (' + rows.length + ')</h3><table cellpadding="8" style="border-collapse:collapse;width:100%;font-size:14px">' +
      '<tr style="background:#f5f5f8;text-align:left">' + cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr>' +
      rows.map(function (x) { return '<tr style="border-top:1px solid #eee">' + cols.map(function (c) { return '<td>' + c[1](x[0], x[1]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  };
  var html = '<div style="font-family:Segoe UI,Arial,sans-serif;color:#1c1a2b;max-width:760px">' +
    '<h2 style="margin:0 0 4px">Nhắc việc thực tập sinh</h2><div style="color:#666379">' + E.fmtDate(ctx.today, true) + ' · ' + esc(ss.getName()) + '</div>' +
    table('Sắp onboard — chuẩn bị chỗ ngồi, tài khoản, tài liệu', '#0f766e', onb, [
      ['Họ tên', function (w) { return '<b>' + esc(w.name) + '</b>'; }], ['Onboard', function (w, ev) { return E.fmtDate(w.onboard) + ' (' + rel(ev.daysToOnboard) + ')'; }],
      ['Hình thức', function (w, ev) { return esc(w.type) + (ev.perWeek ? ', ' + ev.perWeek + ' buổi/tuần' : '') + ' · ' + esc(w.track); }], ['Liên hệ', function (w) { return esc([w.phone, w.email].filter(String).join('<br>')); }]]) +
    table('Sắp kết thúc — nghiệm thu, giấy xác nhận, giữ chân / tuyển thay thế', '#b42340', end, [
      ['Họ tên', function (w) { return '<b>' + esc(w.name) + '</b>'; }], ['Kết thúc', function (w, ev) { return E.fmtDate(ev.endDate) + ' (' + rel(ev.daysToEnd) + ')'; }],
      ['Diện', function (w) { return esc(w.track) + (w.absences ? ' · nghỉ ' + w.absences + ' buổi' : ''); }], ['Liên hệ', function (w) { return esc([w.phone, w.email].filter(String).join('<br>')); }]]) +
    table('Thiếu dữ liệu — cần bổ sung để tính ngày kết thúc', '#8a5800', miss, [
      ['Họ tên', function (w) { return '<b>' + esc(w.name) + '</b>'; }], ['Thiếu', function (w, ev) { return esc(ev.missing.join(', ')); }]]) +
    '<p style="margin-top:24px"><a href="' + ss.getUrl() + '" style="background:#5a3fd0;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Mở Google Sheet</a></p>' +
    '<p style="color:#9895ab;font-size:12px">Email tự động từ TTS Manager. Đổi người nhận ở tab ' + SH.CFG + '; tắt bằng menu 📋 TTS → Tắt email nhắc việc hằng ngày.</p></div>';
  var subject = '[TTS] ' + [onb.length ? onb.length + ' sắp onboard' : '', end.length ? end.length + ' sắp kết thúc' : '', miss.length ? miss.length + ' thiếu dữ liệu' : ''].filter(String).join(' · ') + ' — ' + E.fmtDate(ctx.today);
  MailApp.sendEmail({ to: to, subject: subject, htmlBody: html, name: 'TTS Manager' });
  setCfg_(ss, 'lastEmail', ctx.today);
  return 'Đã gửi email tới ' + to + '.';
}

function xemHuongDan() {
  var ss = SpreadsheetApp.getActive(), cfg = getCfg_(ss);
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:Segoe UI,Arial;font-size:14px;line-height:1.6">' +
    '<p><b>Mã token:</b><br><input style="width:100%;font-size:14px;padding:6px" value="' + cfg.token + '" onclick="this.select()" readonly></p>' +
    '<p><b>URL Web App:</b> Triển khai → Quản lý các bản triển khai → sao chép URL kết thúc bằng <code>/exec</code>.</p>' +
    '<p>Dán URL và token vào web quản lý TTS ở trang <b>Đồng bộ Google Sheet</b> → <b>Lưu & kiểm tra kết nối</b>.</p>' +
    '<p><b>Tab master:</b> ' + (cfg.masterTab ? String(cfg.masterTab).replace(/[<>&"]/g, '') : 'chưa chọn (menu 📋 TTS → Chọn tab master)') + '</p>' +
    '<p>Phiên bản ' + GAS_VERSION + '</p></div>').setWidth(520).setHeight(380);
  SpreadsheetApp.getUi().showModalDialog(html, 'TTS Manager — kết nối');
}
