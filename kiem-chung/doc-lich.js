// Bộ đọc lịch viết tay của ứng dụng có đọc đúng cách nhân sự hay viết không?
// Dùng: node doc-lich.js [lõi tính] [--chi-tiet]     (mặc định: ../web/engine.js; cũng nhận ../apps-script/Code.gs)
// Mỗi câu rơi vào một trong ba nhóm:
//   đúng            đọc ra đúng lịch, hoặc nhận ra câu chưa rõ và để người dùng tự tích
//   hỏi lại         không đọc được một câu thật ra đã rõ: phiền hơn nhưng không sai
//   sai trong im lặng  đọc ra một lịch khác: ngày kết thúc sai mà không ai biết
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), detail = args.includes('--chi-tiet');
const src = path.resolve(__dirname, args.filter((a) => a !== '--chi-tiet')[0] || '../web/engine.js');
let code = fs.readFileSync(src, 'utf8');
if (/function xemHuongDan\(\)\{\s*$/.test(code)) code += '}';
const T = new Function(code + '\n;return TTSEngine;')();
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'lich-viet-tay.json'), 'utf8'));
const hol = T.holidayMap(T.DEFAULT_HOLIDAYS);
const end = (grid) => (grid ? T.evaluate({ onboard: '2026-12-07', grid, absences: 0, makeups: 0, track: 'Công ty' }, { today: '2026-12-07', required: 88, hol }).endDate : null);
// Câu sinh ngẫu nhiên: cùng một lịch, viết theo nhiều kiểu (thứ tự buổi và ngày, dấu nối, chữ số hay chữ, có dấu hay không).
function randomSentences(n) {
  let seed = 20261227;
  const next = () => {                                            // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (list) => list[Math.floor(next() * list.length)];
  const NUMBER = ['2', '3', '4', '5', '6', '7'], WORD = ['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy'];
  const naming = {
    t: (d) => (d === 6 ? 'CN' : 'T' + NUMBER[d]), thu: (d) => (d === 6 ? 'Chủ nhật' : 'Thứ ' + NUMBER[d]),
    chu: (d) => (d === 6 ? 'Chủ nhật' : 'thứ ' + WORD[d]) };
  const PART = { 1: ['sáng', 'buổi sáng', 'S', '8h-12h', '(sáng)', 'ca sáng', '8h00 - 11h30', '8-12h', '9:00-11:30'], 2: ['chiều', 'buổi chiều', 'C', '13h-17h', '(chiều)', 'ca chiều', '13h30 - 17h30', '13-17h', '14:00 – 18:00'],
    3: ['cả ngày', 'S+C', 'sáng chiều', 'sáng và chiều', '8h-17h', 'sáng + chiều'] };
  const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  function days(list, name) {
    const run = list.length > 1 && list.every((d, i) => !i || d === list[i - 1] + 1);
    if (run && next() < 0.7) return naming[name](list[0]) + pick(['-', ' - ', ' → ', ' đến ', ' tới ', '–', '~']) + naming[name](list[list.length - 1]);
    if (name !== 'chu' && !list.includes(6) && next() < 0.4) return naming[name](list[0]) + list.slice(1).map((d) => pick([', ', ',']) + NUMBER[d]).join('');
    return list.map(naming[name]).join(pick([', ', ' và ', ' ', '/', ' + ']));
  }
  const out = [], seen = new Set();
  while (out.length < n) {
    const pool = [0, 1, 2, 3, 4, 5, 6].filter(() => next() < 0.55), name = pick(['t', 't', 'thu', 'chu']);
    if (!pool.length) continue;
    const cut = pool.length > 1 && next() < 0.5 ? 1 + Math.floor(next() * (pool.length - 1)) : pool.length;
    const parts = cut < pool.length ? [pool.slice(0, cut), pool.slice(cut)] : [pool];
    const first = next() < 0.45, grid = T.emptyGrid();
    let text = parts.map((list) => {
      const mask = pick([1, 2, 3]), written = pick(PART[mask]), hours = /\d/.test(written);
      list.forEach((d) => { grid[d] = [!!(mask & 1), !!(mask & 2)]; });
      return first ? (hours ? written : written[0].toUpperCase() + written.slice(1)) + pick([' ', ': ']) + days(list, name) : days(list, name) + pick([' ', ': ']) + written;
    }).join(pick(['; ', '\n', '. ']));
    if (parts.length === 1 && pool.length > 3 && next() < 0.3) {
      const free = pick(pool.slice(1, -1)); grid[free] = [false, false]; text += pick([', trừ ', ' (trừ ']) + naming[name](free) + (text.includes('(trừ') ? ')' : '');
    }
    const style = next(), sentence = style < 0.2 ? strip(text) : style < 0.35 ? text.toLowerCase() : text;
    if (!seen.has(sentence)) { seen.add(sentence); out.push([sentence, T.formatGrid(grid)]); }
  }
  return out;
}
data.ngau_nhien = randomSentences(20000);
const report = { loi_tinh: path.relative(path.resolve(__dirname, '..'), src) };
let silent = 0;
let shown = 0;
for (const set of ['phat_trien', 'de_rieng', 'ngau_nhien']) {
  const count = { cau: 0, dung: 0, hoi_lai: 0, sai_trong_im_lang: 0, lech_ngay_ket_thuc: [] };
  for (const [text, want] of data[set]) {
    const grid = T.parseGrid(text), got = grid ? T.formatGrid(grid) : null;
    const kind = got === want ? 'dung' : got === null ? 'hoi_lai' : 'sai_trong_im_lang';
    count.cau++; count[kind]++;
    if (kind === 'sai_trong_im_lang' && want) count.lech_ngay_ket_thuc.push(T.diffDays(end(T.parseGrid(want)), end(grid)));
    if (detail && kind !== 'dung' && (set !== 'ngau_nhien' || shown++ < 40)) console.log(`  ${kind.padEnd(18)} ${JSON.stringify(text)}  ra ${got}  đúng là ${want}`);
  }
  const off = count.lech_ngay_ket_thuc.map(Math.abs).sort((a, b) => a - b);
  count.lech_ngay_ket_thuc = off.length ? { so_cau: off.length, trung_vi: off[off.length >> 1], lon_nhat: off[off.length - 1] } : { so_cau: 0 };
  silent += count.sai_trong_im_lang;
  report[set] = count;
}
console.log(JSON.stringify(report, null, 1));
process.exitCode = silent ? 1 : 0;
