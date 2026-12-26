# Kiểm chứng lõi tính TTS Manager (12/2026)

Mục đích: chứng minh ngày kết thúc và số buổi mà ứng dụng tính ra đúng quy định, bằng một cách tính thứ hai viết độc lập, không chỉ bằng vài ví dụ; đo xem các cách tính tay nhanh sai bao nhiêu; và đối chiếu danh sách ngày lễ với văn bản.

## Cách chạy lại

```
python chay-het.py
```

Lệnh trên chạy mọi phép kiểm chứng cho cả ba bản lõi tính. Chạy riêng từng bước:

```
python -I tao-ca.py 20000 ca.json
node chay-loi-tinh.js ca.json ung-dung.json
python -I bo-tinh-doc-lap.py ca.json ung-dung.json ngay-le-mac-dinh.json ket-qua.json
node ca-tinh-tay.js
python -X utf8 -I cach-tinh-nhanh.py ngay-le-mac-dinh.json cach-tinh-nhanh.json
```

- `tao-ca.py`: sinh ca ngẫu nhiên, hạt giống cố định 20261207 nên chạy lại ra đúng bộ ca.
- `chay-loi-tinh.js`: chạy lõi tính thật của ứng dụng. Mặc định là bản web (`web/engine.js` trên GitHub, `web-online/engine.js` trong thư mục dựng). Thêm tham số thứ ba để chạy lõi khác, kể cả Code.gs: `node chay-loi-tinh.js ca.json ung-dung.json ../apps-script/Code.gs`.
- `bo-tinh-doc-lap.py`: bộ tính thứ hai, viết lại từ chữ của quy tắc (mục 3.3 bài Notion), dùng `datetime.date` của Python; so ba con số mỗi ca.
- `ca-tinh-tay.js`: 6 ca có lời giải tay ở dưới.
- `doc-lich.js`, `ca-o-viet-tay.js`: lịch và số buổi nhân sự gõ tay.
- `nhap-bang.js`: nhập danh sách nhiều lần và ghép tab master, xem có ai bị mất, ghi đè hay nhân đôi.
- `thu-giao-dien.py`: mở bản web bằng Chrome, nhập bảng, đối chiếu, thêm buổi nghỉ, xem ở cỡ điện thoại (cần `pip install playwright`).
- `cach-tinh-nhanh.py`: đo sai số của bốn cách tính tay nhanh, dùng bộ tính độc lập làm chuẩn.
- `ngay-le-mac-dinh.json`: danh sách ngày lễ mặc định, dùng chung cho các bộ tính (là dữ liệu đầu vào).

## Bộ ca ngẫu nhiên (20.000 ca)

Lịch đăng ký 1–14 buổi/tuần (có ca làm thứ Bảy, Chủ nhật); ngày vào làm 12/2025–10/2027; 0–12 buổi nghỉ, 0–10 buổi làm bù; quy định 88, 60, 120 hoặc 1 buổi; 25% diện Trường (ngày làm việc hoặc ngày liên tục); 15% dừng giữa chừng; một số ca có thêm ngày nghỉ riêng của công ty.

| Lõi tính | Ngày kết thúc | Số buổi cần | Số buổi đã làm tới "hôm nay" |
|---|---|---|---|
| Bản gốc 1.14.1 (bản web, bản máy tính, Code.gs 1.14.0) | 20.000/20.000 | 20.000/20.000 | 19.621/20.000 |
| Sau khi sửa: bản web `engine.js` | 20.000/20.000 | 20.000/20.000 | 20.000/20.000 |
| Sau khi sửa: bản máy tính `engine.js` | 20.000/20.000 | 20.000/20.000 | 20.000/20.000 |
| Sau khi sửa: Code.gs 1.14.1 (bản đọc được và bản gọn) | 20.000/20.000 | 20.000/20.000 | 20.000/20.000 |

379 ca lệch đều cùng một kiểu: diện Công ty, dừng trước ngày kết thúc dự kiến, "hôm nay" đã qua ngày đó. Ứng dụng trả "đã làm = 88" (đủ buổi) thay vì số buổi tới ngày dừng. Đã sửa ở cả ba nơi dùng lõi tính (bản web, bản máy tính, Code.gs 1.14.1): lấy mốc đếm là ngày dừng nếu đã dừng, chỉ báo đủ buổi khi mốc đó qua ngày kết thúc. Google Sheet đang chạy Code.gs cũ cần dán lại Code.gs 1.14.1 (bản máy tính và bản web có nút tải về).

## Ca tính tay (6/6 khớp)

Lịch toàn thời gian = thứ Hai tới thứ Sáu, sáng và chiều, 10 buổi/tuần. Ngày lễ theo danh sách mặc định.

1. **Vào làm 07/12/2026, cần 88 buổi.** Tuần 07–11/12, 14–18/12, 21–25/12: 30 buổi. Tuần 28/12–01/01: 01/01/2027 (thứ Sáu) là Tết Dương lịch, được 8, cộng dồn 38. Bốn tuần 04/01–29/01: 78. Tuần 01–05/02: 04 và 05/02 là Tết Đinh Mùi, được 6, cộng dồn 84. Tuần 08–12/02: 08, 09, 10/02 là Tết; thứ Năm 11/02 lên 86, thứ Sáu 12/02 đủ 88. **Kết thúc 12/02/2027.** Đã làm tới 20/12/2026: 20 buổi.
2. **Như ca 1, 3 buổi nghỉ, 1 buổi làm bù: cần 90.** Sau 12/02 cần thêm 2 buổi: thứ Hai 15/02. **Kết thúc 15/02/2027.** Đã làm tới hết thứ Hai 04/01/2027: 30 + 8 + 2 = 40 buổi theo lịch, trừ 3 nghỉ, cộng 1 làm bù = **38**. (Lần đầu viết lời giải, em quên tính chính ngày 04/01 nên ra 36; bộ tính báo lệch và em sửa lại.)
3. **Vào làm 08/12/2026, toàn thời gian:** ít hơn ca 1 hai buổi ngày 07/12, nên đủ 88 vào thứ Hai **15/02/2027**.
4. **Như ca 1, dừng 31/12/2026, xem ngày 01/03/2027:** đếm tới 31/12: 30 + 8 (28–31/12) = **38 buổi**, không phải 88.
5. **Diện Trường, 10 ngày làm việc từ 24/08/2026:** 24–28/08 được 5 ngày; 31/08, 01/09, 02/09 là ngày nghỉ trong danh sách; 03, 04/09 lên 7; 07, 08, 09/09 đủ 10. **Kết thúc 09/09/2026.**
6. **Diện Trường, 30 ngày liên tục từ 04/01/2027:** 04/01 + 29 ngày = **02/02/2027**. Đã làm tới 10/01: 7 ngày.

## Cách tính tay nhanh sai bao nhiêu

Đây là sai số của **cách tính**, không phải số liệu đo trên người thật: nếu Nhân sự dùng một cách tắt dưới đây thì ngày kết thúc lệch bao nhiêu. Chuẩn so sánh là bộ tính độc lập ở trên.

Tập hồ sơ: 6 kiểu lịch đăng ký (toàn thời gian 10 buổi/tuần; 4 ngày cả ngày; thứ Hai, Tư, Sáu cả ngày; sáng thứ Hai–Sáu; thứ Ba, Năm cả ngày và sáng thứ Bảy; chiều thứ Hai–Tư) × mọi ngày vào làm từ 05/01/2026 tới 30/04/2027 mà lịch có buổi và không phải ngày lễ = **1.498 hồ sơ**, quy định 88 buổi, danh sách ngày lễ mặc định.

| Cách tính tắt | Hồ sơ ra sai ngày | Trong đó ghi sớm hơn | Lệch trung vị | Lệch lớn nhất |
|---|---|---|---|---|
| Quên trừ ngày nghỉ lễ | 92,4% | 92,4% | 5 ngày | 19 ngày |
| Quên cộng buổi nghỉ, trừ làm bù (3 nghỉ, 1 làm bù) | 100% | 100% | 2 ngày | 13 ngày |
| Ước theo số tuần: vào làm + (88 ÷ buổi/tuần, làm tròn lên) tuần − 1 ngày | 93,5% | 78,9% | 2 ngày | 13 ngày |
| Đếm từ ngày hôm sau ngày vào làm | 98,8% | 0% (luôn muộn hơn) | 1 ngày | 12 ngày |

- Hồ sơ có thời gian thực tập qua Tết: cả bốn cách tắt đều sai ở 98,8–100% số hồ sơ. Lệch lớn nhất (12–19 ngày) đều do ngày tính ra rơi ở hai phía của kỳ nghỉ Tết.
- Ghi **sớm hơn** là lỗi nặng hơn: thực tập sinh có thể được cho kết thúc khi chưa đủ 88 buổi.
- Kiểm tay một hồ sơ: toàn thời gian, vào làm 07/12/2026. Đúng: 12/02/2027. Quên ngày lễ: 04/02/2027 (sớm 8 ngày). Ước theo tuần: 9 tuần → 07/02/2027 (sớm 5 ngày). Đếm từ hôm sau: 15/02/2027 (muộn 3 ngày). Có 3 nghỉ, 1 làm bù: đúng là 15/02/2027, quên tính thì ra 12/02/2027 (sớm 3 ngày).
- Trang Đối chiếu trên bản web thử từng cách tắt này với ngày ghi trong Sheet và ghi "có thể …" ở dòng lệch.

## Lịch viết tay (27/12/2026)

Các phép thử ở trên đưa thẳng lịch đã tích vào lõi tính, nên không thấy một lỗi nằm ngay trước đó: đọc nhầm ô *Lịch đăng ký* mà nhân sự gõ tay. `doc-lich.js` đo riêng bước này. Mỗi câu rơi vào một trong ba nhóm: đọc đúng, hỏi lại (hồ sơ hiện "Thiếu dữ liệu"), hoặc **sai trong im lặng** (ra một lịch khác mà không ai được báo).

| Bộ câu | Bản | Đúng | Hỏi lại câu đã rõ | Sai trong im lặng | Ngày kết thúc lệch, trung vị |
|---|---|---|---|---|---|
| 62 câu dùng khi sửa | trước | 20 | 2 | **40** | 105 ngày |
| | sau | 62 | 0 | **0** | |
| 24 câu để riêng | trước | 9 | 1 | **14** | 62 ngày |
| | sau | 24 | 0 | **0** | |
| 20.000 câu sinh ngẫu nhiên | trước | 4.068 | 2.155 | **13.777** | 80 ngày |
| | sau | 18.395 | 1.605 | **0** | |

- Bộ để riêng được viết và khóa bằng một commit trước khi chạy bộ đọc mới. Lần chạy đầu đúng 23 trên 24, một câu hỏi lại ("T3,5,7 buổi chiều"), không câu nào sai trong im lặng; câu đó được sửa sau.
- Câu ngẫu nhiên là cùng một lịch viết theo nhiều kiểu: buổi đứng trước hay sau ngày, dấu nối, chữ số hay chữ, giờ đồng hồ, có dấu hay không dấu.
- 1.605 câu ngẫu nhiên có hai cách hiểu, như "T2, T4, T7 sáng": buổi sáng cho cả ba ngày hay chỉ cho thứ Bảy? Bản này hỏi lại. Chỉ tính 18.395 câu còn lại thì bản trước sai trong im lặng 12.596 câu.
- Độ lệch tính cho người vào làm 07/12/2026, cần 88 buổi.
- Đủ 16.383 lịch tuần có thể có, viết ở dạng chuẩn `T2 S+C, T3 S`, đều đọc lại đúng.
- Kết quả đầy đủ: `ket-qua-doc-lich.json`. Danh sách câu: `lich-viet-tay.json`.

| Nhân sự viết | Bản trước hiểu là | Nay |
|---|---|---|
| Sáng T2-T6 | T2–T6 cả ngày | T2–T6 buổi sáng |
| Thứ 2, 4, 6 | chỉ thứ Hai | thứ Hai, Tư, Sáu |
| T2 → T6 | thứ Hai và thứ Sáu | T2–T6 |
| T2-T6 8h-12h | T2–T6 cả ngày | T2–T6 buổi sáng |
| T2-T6 trừ T4 | có cả thứ Tư | bỏ thứ Tư |
| T2-T6, sáng T7 | T2–T6 và thứ Bảy, đều cả ngày | T2–T6 cả ngày, sáng thứ Bảy |
| T2-T6, T7 sáng | T2–T6 cả ngày, sáng thứ Bảy | hỏi lại: có thể là sáng cả tuần |
| T2-T6 cách tuần | T2–T6 mọi tuần | hỏi lại |

Số buổi viết tay cũng được đọc lại cho đúng: "1,5" từng thành 15, "2 buổi (3/12, 5/12)" từng thành 2.312.512. Nay là 2 và 2.

Bản web và Code.gs dùng chung bộ đọc này từ bản 1.14.2, `ca-o-viet-tay.js` kiểm tra ba bản khớp nhau. **Bản máy tính chưa có**: mã của bản đó không nằm trong kho này.

## Nhập danh sách và ghép tab master (27/12/2026)

`nhap-bang.js` lấy nguyên hàm nhập trong `web/app.js` và bước ghép tab master trong `Code.gs`, rồi cho chạy trên bảng tính giả. Mỗi lần thử có 2–15 người, nhập một lần, vài tuần sau nhập lại bảng đã đổi lịch, thêm người, đảo dòng. Bảng có những chỗ hay gặp: ô email ghi "chưa có", email chung của trường, số điện thoại mất số 0 đầu, hai người dùng chung một số.

| Bộ thử, 4.000 lần mỗi bộ | Bản | Người mất hồ sơ | Hồ sơ bị người khác ghi đè | Người có hai hồ sơ | Dòng tab master nối nhầm |
|---|---|---|---|---|---|
| Dùng khi sửa, 41.824 người | trước | 3.324 | 1.773 | 6.892 | 1.636 |
| | sau | **0** | **0** | **0** | **0** |
| Để riêng, 41.651 người | trước | 3.046 | 1.578 | 7.177 | 1.737 |
| | sau | **0** | **0** | **0** | **0** |
| Để riêng thứ hai, 43.046 người: có người đổi số, email, ngày vào làm, đổi tên; bảng khác dùng lại mã TTS001 | trước | 3.844 | 2.742 | 7.737 | 1.717 |
| | sau | **0** | **0** | 1.857 | 19 |
| Để riêng cuối, 44.104 người: cả đợt vào làm cùng ngày, chỉ 45 họ tên khác nhau | trước | 4.648 | 3.350 | 7.301 | 2.051 |
| | sau | 24 | 145 | 1.039 | 181 |

- Các bộ để riêng được khóa bằng commit trước khi chạy. Lần chạy đầu của ba bộ: mất 5, 12 và 87 người. Sau mỗi lần, cách ghép được sửa thêm rồi đo lại, nên số "sau" ở bảng trên không còn là lần chạy đầu. Riêng cột tab master được đo lần đầu bằng mã cuối cùng.
- Người có hai hồ sơ ở hai bộ cuối phần lớn là người đổi tên. Bản xem trước đã báo 1.691 trên 1.857 và 983 trên 1.039 trường hợp; nó cũng nêu tên từng người mới.
- 24 người còn mất: 17 người trùng cả họ tên lẫn mã TTS với người ở bảng khác, 6 người trùng cả họ tên, số điện thoại và ngày vào làm, 1 người trùng số điện thoại, mã và ngày.
- Bản trước báo số người mới, người trùng khác với kết quả thật ở 1.484–1.691 lần nhập mỗi bộ. Bản này: 0.
- Tỉ lệ ô "chưa có", email chung, trùng số là do nhóm đặt ra, không phải số đo trên bảng thật của doanh nghiệp.
- Kết quả đầy đủ: `ket-qua-nhap-bang.json`.

## Danh sách ngày lễ mặc định so với văn bản

Danh sách mặc định theo lịch nghỉ của cán bộ, công chức. Doanh nghiệp theo Điều 112 Bộ luật Lao động và tự chọn một số ngày, nên cần xem lại ba chỗ đánh dấu.

| Ngày trong danh sách | Doanh nghiệp | Căn cứ |
|---|---|---|
| 01/01/2026, 01/01/2027 | Nghỉ | Điều 112 khoản 1 |
| 14–22/02/2026 (Tết Bính Ngọ, gồm 2 cuối tuần) | **Tự chọn** 5 ngày Tết; ngày đăng ký làm rơi ngoài 5 ngày đó vẫn là ngày làm | Công chức: Thông báo 9441/TB-BNV (16/10/2025) |
| 26/04/2026 (Giỗ Tổ, Chủ nhật) và 27/04/2026 (nghỉ bù) | Nghỉ (nghỉ bù vì ngày lễ trùng ngày nghỉ hằng tuần, Điều 112 khoản 3) | Bộ Nội vụ không hoán đổi thêm ngày |
| 30/04, 01/05/2026 | Nghỉ | Điều 112 khoản 1 |
| **31/08/2026** | **Không phải ngày nghỉ** của doanh nghiệp: đây là ngày hoán đổi của công chức | Thông báo 9441/TB-BNV: doanh nghiệp nghỉ 02/09 và chọn 01/09 hoặc 03/09 |
| 01/09, 02/09/2026 | Nghỉ 02/09; 01/09 nếu công ty chọn 01/09 (nếu chọn 03/09 thì sửa lại) | như trên |
| 24/11/2026 | Nghỉ | Nghị quyết 28/2026/QH16 (Ngày Văn hoá Việt Nam, hiệu lực 01/07/2026) |
| 04–10/02/2027 (Tết Đinh Mùi) | **Tự chọn** như Tết 2026 | Công chức: Thông báo 11483/TB-BNV (09/10/2026) |
| 16/04/2027 (Giỗ Tổ) | Nghỉ; ngày tính từ 10/3 âm lịch, **chưa thấy thông báo** của Bộ Nội vụ | Điều 112 khoản 1 |
| 30/04, 01/05/2027 (thứ Bảy) và 03/05/2027 (nghỉ bù) | Nghỉ | Điều 112 khoản 1 và 3 |
| 27/07/2027 | Nghỉ, theo luật sửa đổi Bộ luật Lao động (hiệu lực 01/03/2027); mới thấy qua báo, chưa đọc văn bản gốc | Luật sửa đổi, bổ sung Bộ luật Lao động (Quốc hội thông qua 11/2026) |
| 02/09, 03/09/2027 | Nghỉ 02/09; chọn 01/09 hoặc 03/09 | Thông báo 11483/TB-BNV |
| 24/11/2027 | Nghỉ | Nghị quyết 28/2026/QH16; luật sửa đổi Bộ luật Lao động |

Ảnh hưởng của 31/08/2026: trên 1.498 hồ sơ ở mục trên, nếu công ty không nghỉ ngày này mà vẫn để trong danh sách thì **20,2%** hồ sơ ra ngày kết thúc muộn hơn thực tế, lệch lớn nhất 12 ngày (khi ngày kết thúc rơi sát Tết 2027). Ví dụ vào làm 03/08/2026, toàn thời gian: 06/10/2026 thay vì 05/10/2026. Cách sửa: trang Ngày nghỉ lễ, xoá dòng 31/08/2026.

Nguồn: Bộ luật Lao động 2019, Điều 112 (thuvienphapluat.vn); Thông báo 9441/TB-BNV qua VOV, Tiền Phong, Hà Tĩnh; Thông báo 11483/TB-BNV qua VTC News, CafeF, Hà Tĩnh; Nghị quyết 28/2026/QH16 qua thuvienphapluat.vn, Hà Tĩnh; luật sửa đổi Bộ luật Lao động qua CafeF. Đường dẫn ở mục 8 bài Notion.

## Giới hạn

- Các bộ tính dùng chung danh sách ngày lễ, nên không bắt được ngày lễ nhập sai; danh sách đã đối chiếu với văn bản ở bảng trên và cần làm lại mỗi năm.
- Bộ tính thứ hai cũng do em viết: nếu hiểu sai quy tắc thì cả hai cùng sai. Ca tính tay và trang Đối chiếu trên dữ liệu thật là hai lớp kiểm tra thêm.
- Phần cách tính tắt đo sai số của cách tính, không đo tần suất Nhân sự thật dùng cách đó; tần suất chỉ có khi doanh nghiệp chạy trang Đối chiếu trên Sheet của mình.
