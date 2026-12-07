// Ca tính tay: mỗi ca có lời giải từng tuần (ghi trong KET-QUA.md), so với lõi tính của ứng dụng.
// Dùng: node ca-tinh-tay.js
const path = require('path');
global.window = global;
// Lõi tính của bản web: web-online/ trong thư mục dựng, web/ trong repo GitHub
require(['web-online', 'web'].map((d) => path.resolve(__dirname, '..', d, 'engine.js')).find(require('fs').existsSync));
const T = global.TTSEngine;
const hol = T.holidayMap(T.DEFAULT_HOLIDAYS);
const FT = [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [0, 0], [0, 0]]; // T2–T6 cả ngày, 10 buổi/tuần
const cases = [
  { ten: 'Toàn thời gian từ 07/12/2026, không nghỉ', rec: { onboard: '2026-12-07', grid: FT }, today: '2026-12-20', end: '2027-02-12', done: 20 },
  { ten: 'Như trên, 3 buổi nghỉ, 1 buổi làm bù (cần 90 buổi)', rec: { onboard: '2026-12-07', grid: FT, absences: 3, makeups: 1 }, today: '2027-01-04', end: '2027-02-15', done: 40 - 3 + 1 },
  { ten: 'Vào làm 08/12/2026 (README: ra 15/02/2027)', rec: { onboard: '2026-12-08', grid: FT }, today: '2026-12-01', end: '2027-02-15', done: 0 },
  { ten: 'Dừng 31/12/2026, xem ngày 01/03/2027 (đã qua ngày kết thúc dự kiến)', rec: { onboard: '2026-12-07', grid: FT, stopDate: '2026-12-31' }, today: '2027-03-01', end: '2027-02-12', done: 38 },
  { ten: 'Diện Trường, 10 ngày làm việc từ 24/08/2026 (qua Quốc khánh)', rec: { onboard: '2026-08-24', grid: FT, track: 'Trường', schoolDays: 10, schoolDayMode: 'work' }, today: '2026-09-30', end: '2026-09-09', done: 10 },
  { ten: 'Diện Trường, 30 ngày liên tục từ 04/01/2027', rec: { onboard: '2027-01-04', grid: FT, track: 'Trường', schoolDays: 30, schoolDayMode: 'cal' }, today: '2027-01-10', end: '2027-02-02', done: 7 },
];
let ok = 0;
for (const c of cases) {
  const e = T.evaluate(Object.assign({ absences: 0, makeups: 0, track: 'Công ty' }, c.rec), { today: c.today, required: 88, hol });
  const pass = e.endDate === c.end && e.done === c.done;
  ok += pass;
  console.log((pass ? 'KHỚP ' : 'LỆCH ') + c.ten + ' | kết thúc ' + e.endDate + ' (tay ' + c.end + '), đã làm ' + e.done + ' (tay ' + c.done + ')');
}
console.log(ok + '/' + cases.length + ' ca tính tay khớp');
process.exitCode = ok === cases.length ? 0 : 1;
