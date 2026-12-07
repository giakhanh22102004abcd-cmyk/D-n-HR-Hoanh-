# Kiểm chứng lõi tính TTS Manager (12/2026)

Mục đích: chứng minh ngày kết thúc và số buổi mà ứng dụng tính ra đúng quy định, bằng một cách tính thứ hai viết độc lập, không chỉ bằng vài ví dụ.

## Cách chạy lại

```
python -I tao-ca.py 20000 ca.json
node chay-loi-tinh.js ca.json ung-dung.json
python -I bo-tinh-doc-lap.py ca.json ung-dung.json ngay-le-mac-dinh.json ket-qua.json
node ca-tinh-tay.js
```

- `tao-ca.py`: sinh ca ngẫu nhiên, hạt giống cố định 20261207 nên chạy lại ra đúng bộ ca.
- `chay-loi-tinh.js`: chạy lõi tính thật của bản web (`web/engine.js` trên GitHub, `web-online/engine.js` trong thư mục dựng).
- `bo-tinh-doc-lap.py`: bộ tính thứ hai, viết lại từ chữ của quy tắc (mục 3.3 bài Notion), dùng `datetime.date` của Python; so ba con số mỗi ca.
- `ca-tinh-tay.js`: 6 ca có lời giải tay ở dưới.
- `ngay-le-mac-dinh.json`: danh sách ngày lễ mặc định, dùng chung cho hai bộ tính (là dữ liệu đầu vào).

## Bộ ca ngẫu nhiên (20.000 ca)

Lịch đăng ký 1–14 buổi/tuần (có ca làm thứ Bảy, Chủ nhật); ngày vào làm 12/2025–10/2027; 0–12 buổi nghỉ, 0–10 buổi làm bù; quy định 88, 60, 120 hoặc 1 buổi; 25% diện Trường (ngày làm việc hoặc ngày liên tục); 15% dừng giữa chừng; một số ca có thêm ngày nghỉ riêng của công ty.

| Con số so | Lần 1 | Sau khi sửa |
|---|---|---|
| Ngày kết thúc | 20.000/20.000 | 20.000/20.000 |
| Số buổi (ngày) cần | 20.000/20.000 | 20.000/20.000 |
| Số buổi (ngày) đã làm tới "hôm nay" | 19.621/20.000 | 20.000/20.000 |

379 ca lệch đều cùng một kiểu: diện Công ty, dừng trước ngày kết thúc dự kiến, "hôm nay" đã qua ngày đó. Ứng dụng trả "đã làm = 88" (đủ buổi) thay vì số buổi tới ngày dừng. Đã sửa trong lõi tính của bản web: lấy mốc đếm là ngày dừng nếu đã dừng, chỉ báo đủ buổi khi mốc đó qua ngày kết thúc. Bản máy tính và Code.gs dùng cùng lõi tính nên vẫn còn lỗi này.

## Ca tính tay (6/6 khớp)

Lịch toàn thời gian = thứ Hai tới thứ Sáu, sáng và chiều, 10 buổi/tuần. Ngày lễ theo danh sách mặc định.

1. **Vào làm 07/12/2026, cần 88 buổi.** Tuần 07–11/12, 14–18/12, 21–25/12: 30 buổi. Tuần 28/12–01/01: 01/01/2027 (thứ Sáu) là Tết Dương lịch, được 8, cộng dồn 38. Bốn tuần 04/01–29/01: 78. Tuần 01–05/02: 04 và 05/02 là Tết Đinh Mùi, được 6, cộng dồn 84. Tuần 08–12/02: 08, 09, 10/02 là Tết; thứ Năm 11/02 lên 86, thứ Sáu 12/02 đủ 88. **Kết thúc 12/02/2027.** Đã làm tới 20/12/2026: 20 buổi.
2. **Như ca 1, 3 buổi nghỉ, 1 buổi làm bù: cần 90.** Sau 12/02 cần thêm 2 buổi: thứ Hai 15/02. **Kết thúc 15/02/2027.** Đã làm tới hết thứ Hai 04/01/2027: 30 + 8 + 2 = 40 buổi theo lịch, trừ 3 nghỉ, cộng 1 làm bù = **38**. (Lần đầu viết lời giải, em quên tính chính ngày 04/01 nên ra 36; bộ tính báo lệch và em sửa lại.)
3. **Vào làm 08/12/2026, toàn thời gian:** ít hơn ca 1 hai buổi ngày 07/12, nên đủ 88 vào thứ Hai **15/02/2027**.
4. **Như ca 1, dừng 31/12/2026, xem ngày 01/03/2027:** đếm tới 31/12: 30 + 8 (28–31/12) = **38 buổi**, không phải 88.
5. **Diện Trường, 10 ngày làm việc từ 24/08/2026:** 24–28/08 được 5 ngày; 31/08, 01/09, 02/09 là ngày nghỉ trong danh sách; 03, 04/09 lên 7; 07, 08, 09/09 đủ 10. **Kết thúc 09/09/2026.**
6. **Diện Trường, 30 ngày liên tục từ 04/01/2027:** 04/01 + 29 ngày = **02/02/2027**. Đã làm tới 10/01: 7 ngày.

## Giới hạn

- Hai bộ tính dùng chung danh sách ngày lễ, nên không bắt được ngày lễ nhập sai; danh sách này cần đối chiếu với văn bản mỗi năm.
- Bộ tính thứ hai cũng do em viết: nếu hiểu sai quy tắc thì cả hai cùng sai. Ca tính tay và trang Đối chiếu trên dữ liệu thật là hai lớp kiểm tra thêm.
