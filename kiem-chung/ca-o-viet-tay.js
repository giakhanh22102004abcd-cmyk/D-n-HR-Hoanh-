// Số buổi viết tay trong Google Sheet: đọc nhầm thành số lớn là ngày kết thúc lùi hàng tháng.
// Dùng: node ca-o-viet-tay.js     (chạy trên cả ba bản của lõi tính)
const fs = require('fs'), path = require('path');
const want = [['2', 2], ['2 buổi', 2], ['1,5', 2], ['1.5', 2], ['2 buổi (3/12, 5/12)', 2], ['nghỉ 2', 2], ['3+1', 4], ['3 + 1', 4], [4, 4], ['0', 0], ['', 0], ['không', 0], [null, 0]];
let wrong = 0;
const cores = ['../web/engine.js', '../apps-script/Code.gs', '../web/Code.gs.txt'].map((file) => {
  let code = fs.readFileSync(path.join(__dirname, file), 'utf8');
  if (/function xemHuongDan\(\)\{\s*$/.test(code)) code += '}';
  return [file, new Function(code + '\n;return TTSEngine;')()];
});
for (const [file, T] of cores) for (const [text, n] of want) if (T.normInt(text, 0) !== n) { wrong++; console.log('SAI', file, JSON.stringify(text), '→', T.normInt(text, 0), 'đúng là', n); }
// Bản đọc được và hai bản rút gọn phải trả về y hệt nhau trên câu ghép ngẫu nhiên, kể cả câu vô nghĩa.
const bits = ['T2', 'T3', 't4', 'thứ 5', 'Thứ Sáu', 'CN', 'chủ nhật', 'sáng', 'chiều', 'S', 'C', 'S+C', 'cả ngày', ',', ';', '\n', '. ', ' - ', '→', ' đến ', 'trừ', 'nghỉ', 'không đi', '8h-12h', '13h30-17h30',
  '18h-21h', '5 buổi/tuần', '3 ngày/tuần', '(', ')', ' ', 'và', '4', '6', '246', 'T246', 'full-time', 'part time', 'cách tuần', 'hoặc', 'tối', 'từ', 'buổi', 'abc', '7:30', '+', '/'];
let seed = 7;
const next = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
for (let k = 0; k < 100000; k++) {
  let text = '';
  for (let n = 1 + Math.floor(next() * 8); n--;) text += bits[Math.floor(next() * bits.length)] + (next() < 0.7 ? ' ' : '');
  const got = cores.map(([, T]) => T.formatGrid(T.parseGrid(text)));
  if (got[0] !== got[1] || got[0] !== got[2]) { if (wrong++ < 5) console.log('BA BẢN KHÁC NHAU', JSON.stringify(text), got); }
}
// Lịch ở dạng chuẩn của ứng dụng luôn đọc lại được: đủ 16.383 lịch tuần có thể có.
for (let n = 1; n < 16384; n++) {
  const grid = [0, 1, 2, 3, 4, 5, 6].map((d) => [!!((n >> (2 * d)) & 1), !!((n >> (2 * d + 1)) & 1)]), text = cores[0][1].formatGrid(grid);
  for (const [file, T] of cores) if (T.formatGrid(T.parseGrid(text)) !== text) { if (wrong++ < 5) console.log('KHÔNG ĐỌC LẠI ĐƯỢC', file, text); }
}
console.log(wrong ? wrong + ' chỗ sai' : 'Số buổi viết tay, 100.000 câu ghép và 16.383 lịch chuẩn: cả ba bản khớp');
process.exitCode = wrong ? 1 : 0;
