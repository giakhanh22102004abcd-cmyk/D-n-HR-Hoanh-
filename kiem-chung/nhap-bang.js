/* Nhập danh sách nhiều lần và ghép tab master như nhân sự hay làm, rồi đếm người bị mất, bị ghi đè, bị nhân đôi.
     node kiem-chung/nhap-bang.js                         đo bản trong web/, có người bị mất hay ghép nhầm thì trả về lỗi
     node kiem-chung/nhap-bang.js THUMUC [BỘ]             đo bản khác (thư mục cần có app.js, engine.js và Code.gs.txt)
   Mã được lấy nguyên từ app.js và Code.gs.txt, không viết lại. Người, số điện thoại và email đều là giả lập.
   Cột Ghi chú mang mã người thật để đối chiếu; mã đó không được dùng khi ghép. */
'use strict';
const fs = require('fs');
const path = require('path');

const folder = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));
const engine = new Function(fs.readFileSync(path.join(folder, 'engine.js'), 'utf8') + ';return typeof TTSEngine !== "undefined" ? TTSEngine : globalThis.TTSEngine;')();
const source = fs.readFileSync(path.join(folder, 'app.js'), 'utf8');

/** Lấy nguyên một hàm trong mã đã rút gọn (đếm ngoặc, bỏ qua chuỗi và biểu thức chính quy). */
function take(source, head) {
  const start = source.indexOf(head);
  if (start < 0) throw new Error('Không thấy ' + head);
  for (let i = source.indexOf('{', start) + 1, depth = 1; i < source.length; i++) {
    const c = source[i];
    if (c === '"' || c === "'") { while (source[++i] !== c) if (source[i] === '\\') i++; }
    else if (c === '/' && /[(,=:[!&|?{;]/.test(source[i - 1])) { for (let box = false; ; ) { const x = source[++i]; if (x === '\\') i++; else if (x === '[') box = true; else if (x === ']') box = false; else if (x === '/' && !box) break; } }
    else if (c === '{') depth++;
    else if (c === '}' && !--depth) return source.slice(start, i + 1);
  }
  throw new Error('Không thấy hết hàm ' + head);
}
const makeApp = new Function('t', `var O={interns:[]},so=0;function c(){return 0}function d(){return 'moi-'+(++so)}function I(x){x.updatedAt=c()}
${take(source, 'function L(n){')}${take(source, 'function X(t){')}${take(source, 'function Xt(n,e,a){')}return {interns:O.interns,nhap:Xt}`);

function random(seed) { // mulberry32
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return { next, int: (n) => Math.floor(next() * n), pick: (list) => list[Math.floor(next() * list.length)], yes: (p) => next() < p };
}
const SETS = {
  // Bộ dùng khi sửa
  dev: { seed: 1000, count: 4000, ho: ['Nguyễn', 'Trần', 'Lê', 'Phạm'], dem: ['Văn', 'Thị', 'Minh', 'Ngọc'], ten: ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Nhi'], chuaCo: ['chưa có', '-', 'không có', 'N/A', 'x'], chung: ['daotao@truong.example', 'lop22@truong.example'] },
  // Bộ để riêng, khóa trước khi sửa: tên khác, cách ghi "chưa có" khác, tỉ lệ khác
  rieng: { seed: 900000, count: 4000, ho: ['Đặng', 'Võ', 'Hoàng', 'Đỗ', 'Huỳnh'], dem: ['Quốc', 'Thảo', 'Gia', 'Hữu', ''], ten: ['Đạt', 'Phúc', 'Trang', 'Vy', 'Uyên', 'Ánh', 'Sơn'], chuaCo: ['chua co mail', 'đang cập nhật', '...', 'kcó', '0', 'sẽ bổ sung'], chung: ['phongctsv@dh.example', 'khoa.cntt@dh.example'] },
  // Bộ để riêng thứ hai: giữa hai lần nhập có người đổi số, đổi email, đổi ngày vào làm, sửa tên; bảng khác dùng lại mã TTS001
  doi: { seed: 5000000, count: 4000, ho: ['Bùi', 'Hồ', 'Ngô', 'Dương', 'Lý'], dem: ['Thành', 'Mai', 'Bảo', 'Thu', 'Đức'], ten: ['Long', 'Quân', 'Yến', 'My', 'Tú', 'Hiếu', 'Thảo'], chuaCo: ['chưa', 'k có', '—', 'null', 'bổ sung sau'], chung: ['thuctap@cd.example', 'tuyensinh@cd.example'],
    doi: { so: 0.05, mail: 0.08, ngay: 0.05, ten: 0.04, maLai: 0.3 }, chiuThua: { ghepNham: 19 } },
  // Bộ để riêng cuối: cả đợt vào làm cùng ngày, phòng khác dùng lại mã, nhiều người trùng tên hơn
  dot: { seed: 77000000, count: 4000, ho: ['Trương', 'Phan', 'Mai'], dem: ['Công', 'Khánh', 'Diệu'], ten: ['Tâm', 'Hùng', 'Nga', 'Oanh', 'Phong'], chuaCo: ['chưa nộp', 'ko', '--', 'n/a', 'hỏi lại'], chung: ['hr@congty.example', 'lienhe@truong.example'],
    ngay: ['01/06/2026', '07/12/2026'], doi: { so: 0.04, mail: 0.05, ngay: 0.02, ten: 0.02, maLai: 0.5 }, chiuThua: { matNguoi: 24, ghiDe: 145, ghepNham: 181 } },
};
const LICH = ['T2-T6', 'Sáng T2-T6', 'Chiều T2, T4, T6', 'T2 S+C, T3 S', 'T3, T5', 'Cả ngày T7, CN'];

function scenario(r, set) {
  const style = { phone: r.yes(0.8), email: r.yes(0.7), code: r.yes(0.2), lostZero: r.yes(0.4), noMail: r.next() * 0.6, sharedMail: r.yes(0.35) ? r.next() * 0.7 : 0, noPhone: r.next() * 0.25, sharedPhone: r.yes(0.2) ? 0.15 : 0 };
  let made = 0;
  const people = [];
  const person = () => {
    const key = 'P' + (++made), digits = String(100000000 + r.int(899999999)).replace(/^./, '9');
    const one = { key, name: [r.pick(set.ho), r.pick(set.dem), r.pick(set.ten)].filter(Boolean).join(' '),
      phone: r.yes(style.noPhone) ? '' : r.yes(style.sharedPhone) && people.length ? people[r.int(people.length)].phone : '0' + digits,
      email: r.yes(style.sharedMail) ? r.pick(set.chung) : r.yes(style.noMail) ? '' : 'tts' + digits + '@mail.example',
      onboard: `${String(1 + r.int(28)).padStart(2, '0')}/${String(1 + r.int(12)).padStart(2, '0')}/2026`, schedule: r.pick(LICH) };
    if (set.ngay) one.onboard = r.pick(set.ngay);
    people.push(one);
    return one;
  };
  const row = (p, lostZero) => {
    const out = { name: p.name, onboard: p.onboard, schedule: p.schedule, note: p.key };
    if (style.phone) out.phone = !p.phone ? r.pick(['', '', r.pick(set.chuaCo)]) : lostZero ? p.phone.slice(1) : r.pick([p.phone, p.phone.replace(/(\d{4})(\d{3})/, '$1 $2 '), '+84' + p.phone.slice(1)]);
    if (style.email) out.email = p.email || r.pick(['', r.pick(set.chuaCo), r.pick(set.chuaCo)]);
    if (style.code) out.id = 'TTS' + p.key.slice(1).padStart(3, '0');
    return out;
  };
  for (let i = 2 + r.int(14); i > 0; i--) person();
  const steps = [people.slice().map((p) => row(p, style.lostZero))];
  // Vài tuần sau: đổi lịch vài người, thêm người mới, đảo dòng, có khi đổi định dạng cột số
  const later = people.slice();
  later.forEach((p) => { if (r.yes(0.25)) p.schedule = r.pick(LICH); });
  if (set.doi) later.forEach((p) => {
    if (r.yes(set.doi.so)) p.phone = '09' + String(10000000 + r.int(89999999));
    if (r.yes(set.doi.mail)) p.email = 'moi' + r.int(1e9) + '@mail.example';
    if (r.yes(set.doi.ngay)) p.onboard = `${String(1 + r.int(28)).padStart(2, '0')}/01/2027`;
    if (r.yes(set.doi.ten)) p.name = p.name.replace(/\S+$/, r.pick(set.ten));
  });
  for (let i = r.int(5); i > 0; i--) later.push(person());
  if (r.yes(0.5)) later.sort(() => r.next() - 0.5);
  const zero = r.yes(0.3) ? !style.lostZero : style.lostZero;
  steps.push(later.map((p) => { const x = row(p, zero); if (r.yes(0.1)) x.name = r.pick([x.name.toUpperCase(), engine.stripVN(x.name), '  ' + x.name + ' ']); return x; }));
  // Bảng của phòng khác: người khác hẳn, mã lại đếm từ TTS001
  if (set.doi && style.code && r.yes(set.doi.maLai)) {
    const first = made;
    for (let i = 2 + r.int(5); i > 0; i--) person();
    steps.push(people.slice(first).map((p, i) => ({ ...row(p, zero), id: 'TTS' + String(i + 1).padStart(3, '0') })));
  }
  return { steps, people };
}
/** Đổi một dòng của bảng thành thứ mà màn hình nhập đưa vào hàm nhập. */
const wire = (x) => ({ id: x.id || '', name: x.name, phone: x.phone, email: x.email, onboard: x.onboard, type: '', track: '', grid: engine.parseGrid(x.schedule), perWeek: 0, note: x.note });

function run(set) {
  const r = random(set.seed), sum = { lanNhap: 0, nguoi: 0, matNguoi: 0, ghiDe: 0, nhanDoi: 0, nhanDoiCoBao: 0, bangCoMatNguoi: 0, xemTruocSai: 0 };
  for (let n = 0; n < set.count; n++) {
    const { steps, people } = scenario(r, set), app = makeApp(engine), owner = {};
    const said = new Set();
    steps.forEach((rows) => {
      const preview = app.nhap(rows.map(wire), true), done = app.nhap(rows.map(wire), true, true);
      sum.lanNhap++;
      if (preview.add !== done.add || preview.update !== done.update) sum.xemTruocSai++;
      (preview.near || []).forEach((x) => said.add(x.row.note));
      app.interns.forEach((x) => { if (!owner[x.id]) owner[x.id] = x.note; else if (owner[x.id] !== x.note) { sum.ghiDe++; owner[x.id] = x.note; } });
    });
    const have = {};
    app.interns.forEach((x) => { have[x.note] = (have[x.note] || 0) + 1; });
    const lost = people.filter((p) => !have[p.key]).length;
    sum.nguoi += people.length; sum.matNguoi += lost; if (lost) sum.bangCoMatNguoi++;
    people.forEach((p) => { if (have[p.key] > 1) { sum.nhanDoi++; if (said.has(p.key)) sum.nhanDoiCoBao++; } });
  }
  return sum;
}
/** Bước ghép tab master của Code.gs, chạy trên bảng tính giả. Bản gọn nhúng hàm này vào giữa hàm đồng bộ nên lấy ra theo nội dung. */
function loadMaster(file) {
  let code = fs.readFileSync(file, 'utf8');
  if (/function xemHuongDan\(\)\{\s*$/.test(code)) code += '}';
  const step = /function masterPre_\(/.test(code) ? 'masterPre_' : take(code, code.match(/\([\w$,]+\)=>\{var [\w$]+=\{on:!1,ttsDeletes/)[0]);
  let count = 0;
  const utilities = { getUuid: () => 'uuid-' + (++count) + '-0000000000000000', formatDate: String, parseDate: String };
  return new Function('SpreadsheetApp', 'Utilities', 'Logger', code + ';return ' + step)({}, utilities, console);
}
const sheet = (name, rows) => ({
  getName: () => name, getLastRow: () => rows.length, getLastColumn: () => Math.max(0, ...rows.map((r) => r.length)), appendRow: (r) => rows.push(r),
  getRange: (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (rows[r - 1 + i] || [])[c - 1 + j] ?? '')),
    getFormulas: () => Array.from({ length: nr }, () => Array(nc).fill('')), getRichTextValues: () => null, clearContent() {}, setValues() {},
    setValue(v) { (rows[r - 1] = rows[r - 1] || [])[c - 1] = v; },
  }),
});
/** Hồ sơ nhập ở bước 1 đã có nhật ký riêng, rồi lần đầu nối với tab master là bảng của bước 2. */
function runMaster(set, file) {
  const r = random(set.seed + 7), masterPre = loadMaster(file), sum = { lanGhep: 0, dong: 0, ghepNham: 0, matNhatKy: 0 };
  for (let n = 0; n < set.count; n++) {
    const [before, after] = scenario(r, set).steps;
    const data = { rows: before.map((x, i) => ({ idx: i, raw: null, wire: { id: 'tts-hoso' + i, name: x.name.trim(), phone: engine.normPhone(x.phone), email: String(x.email || '').trim(), onboard: engine.parseDate(x.onboard), type: 'Full-time', track: 'Công ty', schedule: engine.formatGrid(engine.parseGrid(x.schedule)), perWeek: 0, absences: 0, makeups: 0, note: '', log: x.note, updatedAt: 1 } })) };
    const heads = [['name', 'Họ và tên'], ['phone', 'Số điện thoại'], ['email', 'Email'], ['onboard', 'Ngày onboard'], ['schedule', 'Lịch đăng ký']].filter(([k]) => k in after[0]);
    const tabs = [sheet('Theo dõi TTS', [heads.map(([, v]) => v), ...after.map((x) => heads.map(([k]) => x[k] ?? ''))]), sheet('_TTS master đã nhập', []), sheet('_TTS master đã xoá', [])];
    const ss = { getSheetByName: (v) => tabs.find((t) => t.getName() === v) || null, getSheets: () => tabs, getSpreadsheetTimeZone: () => 'Asia/Ho_Chi_Minh' };
    const known = new Set(before.map((x) => x.note)), out = masterPre(ss, 'Theo dõi TTS', data, {}, 2);
    if (!out.on || out.rows.length !== after.length) throw new Error('Không ghép được tab master: ' + JSON.stringify(out.error));
    sum.lanGhep++;
    out.rows.forEach((R, i) => {
      const record = data.rows.find((q) => q.wire.id === R.id).wire, truth = after[i].note;
      sum.dong++;
      if (record.log && record.log !== truth) sum.ghepNham++;
      else if (!record.log && known.has(truth)) sum.matNhatKy++;
    });
  }
  return sum;
}
const chon = process.argv[3];
const result = Object.fromEntries(Object.entries(SETS).filter(([name]) => !chon || name === chon).map(([name, set]) => [name, { nhap: run(set), master: runMaster(set, path.join(folder, 'Code.gs.txt')) }]));
console.log(JSON.stringify(result, null, 1));
if (!process.argv[2]) { // Code.gs đọc được phải cho kết quả y hệt bản gọn
  const readable = path.join(__dirname, '..', 'apps-script', 'Code.gs');
  Object.entries(SETS).forEach(([name, set]) => {
    if (JSON.stringify(runMaster(set, readable)) !== JSON.stringify(result[name].master)) throw new Error('Code.gs và web/Code.gs.txt ghép khác nhau ở bộ ' + name);
  });
}
// Có những dòng không ai phân biệt được: cùng tên, cùng ngày vào làm, không số, không email. Mỗi bộ ghi sẵn số trường hợp đó (chiuThua).
process.exitCode = Object.entries(result).some(([name, { nhap, master }]) => {
  const limit = SETS[name].chiuThua || {};
  return nhap.xemTruocSai || nhap.matNguoi > (limit.matNguoi || 0) || nhap.ghiDe > (limit.ghiDe || 0) || (!SETS[name].doi && nhap.nhanDoi) || master.ghepNham > (limit.ghepNham || 0);
}) ? 1 : 0;
