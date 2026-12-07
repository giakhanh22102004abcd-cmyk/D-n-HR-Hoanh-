// Chạy lõi tính thật của bản web trên bộ ca, ghi kết quả ra JSON.
// Dùng: node chay-loi-tinh.js <ca.json> <ra.json>
const fs = require('fs'), path = require('path');
global.window = global;
// Lõi tính của bản web: web-online/ trong thư mục dựng, web/ trong repo GitHub
require(['web-online', 'web'].map((d) => path.resolve(__dirname, '..', d, 'engine.js')).find(require('fs').existsSync));
const T = global.TTSEngine;
const [inp, out] = process.argv.slice(2);
const cases = JSON.parse(fs.readFileSync(inp, 'utf8'));
const res = cases.map((c) => {
  const hol = T.holidayMap(T.DEFAULT_HOLIDAYS.concat(c.extraHolidays.map((d) => ({ date: d, name: 'Nghỉ riêng' }))));
  const rec = { onboard: c.onboard, grid: c.grid, absences: c.absences, makeups: c.makeups, track: c.track,
    schoolDays: c.schoolDays || 0, schoolDayMode: c.schoolDayMode || 'work', stopDate: c.stopDate || '' };
  const e = T.evaluate(rec, { today: c.today, required: c.required, hol });
  return { id: c.id, endDate: e.endDate || null, done: e.done, need: e.need };
});
fs.writeFileSync(out, JSON.stringify(res));
console.log(res.length, 'kết quả ->', out);
