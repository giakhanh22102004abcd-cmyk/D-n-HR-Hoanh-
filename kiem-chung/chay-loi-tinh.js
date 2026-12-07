// Chạy lõi tính thật của ứng dụng trên bộ ca, ghi kết quả ra JSON.
// Dùng: node chay-loi-tinh.js <ca.json> <ra.json> [tệp lõi tính]
//   Tệp lõi tính mặc định là lõi của bản web (web-online/ trong thư mục dựng, web/ trong repo GitHub).
//   Cũng nhận Code.gs (bản đọc được hoặc bản gọn): cả hai đều khai báo TTSEngine ở phạm vi toàn cục.
const fs = require('fs'), path = require('path');
const [inp, out, file] = process.argv.slice(2);
const src = file ? path.resolve(file) : ['web-online', 'web'].map((d) => path.resolve(__dirname, '..', d, 'engine.js')).find(fs.existsSync);
let code = fs.readFileSync(src, 'utf8');
// Code.gs bản gọn dừng ở "function xemHuongDan(){": ứng dụng ghép thân hàm khi cho tải về. Lõi tính không cần nó.
if (/function xemHuongDan\(\)\{\s*$/.test(code)) code += '}';
const T = new Function(code + '\n;return TTSEngine;')();
const cases = JSON.parse(fs.readFileSync(inp, 'utf8'));
const res = cases.map((c) => {
  const hol = T.holidayMap(T.DEFAULT_HOLIDAYS.concat(c.extraHolidays.map((d) => ({ date: d, name: 'Nghỉ riêng' }))));
  const rec = { onboard: c.onboard, grid: c.grid, absences: c.absences, makeups: c.makeups, track: c.track,
    schoolDays: c.schoolDays || 0, schoolDayMode: c.schoolDayMode || 'work', stopDate: c.stopDate || '' };
  const e = T.evaluate(rec, { today: c.today, required: c.required, hol });
  return { id: c.id, endDate: e.endDate || null, done: e.done, need: e.need };
});
fs.writeFileSync(out, JSON.stringify(res));
console.log(res.length, 'kết quả ->', out, '(' + path.relative(process.cwd(), src) + ')');
