<div align="center">

# TTS Manager

**Quản lý thực tập sinh cho bộ phận Nhân sự, đồng bộ hai chiều với Google Sheet**

[Bài viết đầy đủ trên Notion](https://www.notion.so/42dadf769ce081f6bd1bcbcb9f7084ec) · [Hồ sơ tác giả](https://github.com/giakhanh22102004abcd-cmyk) · Vai trò: **Người làm chính**

| **88** | **~20 giây** | **12 tuần** | **3** |
|:---:|:---:|:---:|:---:|
| buổi tự tính | đồng bộ hai chiều | dự báo nhân lực | nền tảng: Windows, macOS, điện thoại |

<img src="docs/screens/dashboard.jpg" width="900" alt="Trang Tổng quan, giao diện 2.0">

<sub>Giao diện 2.0. Ảnh chụp từ chế độ dữ liệu mẫu, không có dữ liệu thật của công ty.</sub>

</div>

## Tóm tắt

TTS Manager thay việc dò tay hằng ngày của bộ phận Nhân sự khi theo dõi thực tập sinh. Một lõi tính dùng chung cho cả ứng dụng và Apps Script tự tính ngày kết thúc theo quy định 88 buổi (đếm theo lịch đăng ký, bỏ ngày lễ, cộng nghỉ, trừ làm bù). Google Sheet vẫn là nguồn dữ liệu chính; ứng dụng đồng bộ hai chiều, báo ai sắp kết thúc, ai thiếu hồ sơ và dự báo số thực tập sinh 12 tuần tới. Bản giao diện 2.0 (12/2026) làm lại màu sắc và bố cục để Nhân sự nhìn một lần là biết hôm nay cần làm gì. Bản web (thư mục [`web/`](web/)) chạy ngay trên trình duyệt, không cần cài đặt: dán danh sách qua lại với Google Sheet và thêm ngày vào làm, ngày kết thúc vào lịch. Lõi tính được kiểm chứng bằng một bộ tính viết độc lập trên 20.000 ca ngẫu nhiên, ở cả bản web, bản máy tính và Code.gs (thư mục [`kiem-chung/`](kiem-chung/)); danh sách ngày lễ được đối chiếu từng ngày với văn bản. Đo trên 1.498 hồ sơ, các cách tính tay nhanh thường gặp ra sai ngày kết thúc ở 92–100% hồ sơ. Bản web có trang Đối chiếu để doanh nghiệp so ngày kết thúc đang ghi trong Sheet với ngày tính theo quy định và xem cách tính tắt nào có thể gây lệch.

## 1. Bài toán doanh nghiệp

**Việc đang làm tay.** Bộ phận Nhân sự theo dõi thực tập sinh trong một file Google Sheet lớn. Mỗi người một lịch đăng ký buổi sáng/chiều khác nhau, phải đủ 88 buổi, có nghỉ, làm bù và ngày lễ xen giữa. Ngày kết thúc phải đếm tay, ai sắp kết thúc phải tự lọc, hồ sơ thiếu thông tin chỉ lộ ra khi cần dùng, còn số người cần tuyển thì ước lượng bằng cảm giác.

**Người dùng.** Nhân viên Nhân sự phụ trách thực tập sinh. Không cần biết lập trình, chỉ cần quen Google Sheet.

**Mục tiêu.**

1. Tính đúng ngày kết thúc cho diện Công ty và diện Trường.
2. Đồng bộ hai chiều, Sheet là nguồn chính.
3. Dùng trên máy tính và điện thoại.
4. Sao lưu, hoàn tác, chặn xóa hàng loạt.

## 2. Đầu vào, xử lý, đầu ra

| | Nội dung | Ví dụ (dữ liệu mẫu) |
|---|---|---|
| **Đầu vào** | Hồ sơ thực tập sinh: họ tên, liên hệ, trường, team, diện Công ty hoặc Trường; ngày onboard; lịch đăng ký hoặc số buổi mỗi tuần; số buổi nghỉ và làm bù; danh sách ngày lễ | `Onboard 08/10/2026` · `Lịch T2 S+C, T3 S, T5 C` |
| **Lấy từ đâu** | Tab master trong Google Sheet của Nhân sự (nguồn chính), nhập trực tiếp trên ứng dụng, dán thẳng từ Google Sheet (bản web), hoặc file CSV | |
| **Xử lý** | Lõi tính `engine.js` đếm buổi theo lịch đăng ký từ ngày onboard, bỏ ngày lễ, tới khi đủ 88 + nghỉ − làm bù (diện Trường: đủ số ngày trường yêu cầu), rồi xếp trạng thái từng người theo ngày hôm nay. Cùng một mã chạy trên ứng dụng và trong Apps Script, nên ứng dụng và Sheet luôn ra cùng một kết quả | |
| **Đầu ra** | Ngày kết thúc dự kiến, số buổi đã làm và còn lại, trạng thái, danh sách việc cần làm, dự báo 12 tuần, thông báo trong ứng dụng và email nhắc việc; ngày dự kiến được ghi ngược vào Sheet | `Kết thúc 09/12/2026 · còn 2 ngày · 84/88 buổi` |

## 3. Dùng trong thực tế

| Khi nào | Nhân sự làm gì | Ứng dụng trả lời gì |
|---|---|---|
| Đầu ngày | Mở trang Tổng quan | Bốn thẻ số liệu và thanh phân bố trạng thái: ai vào làm hôm nay, ai sắp kết thúc, hồ sơ nào thiếu dữ liệu. Bấm vào một màu là ra đúng danh sách đó |
| Có người sắp onboard | Xem mục Việc cần làm | Việc chuẩn bị: chỗ ngồi và thiết bị, tài khoản, tài liệu đào tạo, người hướng dẫn; đánh dấu từng việc đã xong |
| Có người sắp kết thúc | Nhận thông báo trong ứng dụng và email hằng ngày (mặc định trước 7 ngày) | Việc kết thúc: nghiệm thu, giấy xác nhận thực tập, thu hồi tài khoản, kế hoạch tuyển thay thế |
| Thực tập sinh nghỉ hoặc làm bù | Gõ số buổi trên ứng dụng hoặc ngay trên Sheet | Ngày kết thúc tự lùi hoặc kéo sớm; bên còn lại cập nhật sau khoảng 20 giây |
| Lên kế hoạch tuyển | Xem dự báo 12 tuần | Số thực tập sinh từng tuần, cảnh báo khi xuống dưới định biên |

**Giải quyết được gì.** Ngày kết thúc không còn phải đếm tay; việc cần làm tự hiện ra đúng ngày; Sheet vẫn là nguồn chính nên Nhân sự không phải đổi cách làm việc quen thuộc. Repo không ghi số giờ tiết kiệm được vì chưa đo.

## 4. Nguồn của quy tắc

- **88 buổi, buổi sáng 8h–12h, buổi chiều 13h–17h**: quy định nội bộ của công ty, không phải quy định pháp luật; đổi được trong ứng dụng.
- **Ngày nghỉ lễ**: căn cứ Điều 112 Bộ luật Lao động số 45/2019/QH14 ([văn bản](https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Bo-Luat-lao-dong-2019-333670.aspx)). Danh sách mặc định theo lịch nghỉ của cán bộ, công chức; doanh nghiệp tự chọn ngày nghỉ Tết và ngày nghỉ thêm dịp Quốc khánh, nên Nhân sự cần sửa ở trang Ngày nghỉ lễ cho khớp lịch công ty. Bảng đối chiếu từng ngày với văn bản (Thông báo 9441/TB-BNV, 11483/TB-BNV, Nghị quyết 28/2026/QH16) ở [`kiem-chung/KET-QUA.md`](kiem-chung/KET-QUA.md#danh-sách-ngày-lễ-mặc-định-so-với-văn-bản). Chỗ khác lớn nhất: 31/08/2026 chỉ là ngày nghỉ hoán đổi của công chức; công ty không nghỉ ngày này mà để nguyên thì 20,2% hồ sơ trong bộ đo ra ngày kết thúc muộn hơn.
- **Dữ liệu thực tập sinh**: lấy từ chính Google Sheet của doanh nghiệp; ứng dụng không tự tạo dữ liệu. Mọi ảnh chụp trong repo dùng dữ liệu mẫu.

## 5. Giao diện 2.0

| Trước (1.14) | Sau (2.0) |
|---|---|
| <img src="docs/screens/v1/dashboard.jpg" alt="Tổng quan bản 1.14"> | <img src="docs/screens/dashboard.jpg" alt="Tổng quan bản 2.0"> |

- **Mỗi trạng thái một màu, giống nhau ở mọi trang**: xanh lá đang thực tập, xanh ngọc sắp vào làm, đỏ sắp kết thúc, vàng thiếu dữ liệu, xanh dương đã hoàn thành, xám đã dừng.
- **Thanh phân bố trạng thái** trên trang Tổng quan; bấm vào một màu để lọc danh sách.
- **Bảng hồ sơ dễ dò hơn**: ảnh đại diện chữ cái cạnh tên, tiến độ buổi chia ô, hồ sơ chi tiết vẽ 88 buổi thành bảng ô.
- **Dễ đọc**: màu chữ chính và nhãn trạng thái đạt tỉ lệ tương phản từ 4,5:1 trở lên (WCAG 2.2, mức AA); có viền nổi khi điều khiển bằng bàn phím; tắt hiệu ứng chuyển động khi máy bật chế độ giảm chuyển động.
- **Không đổi cách tính**: chỉ thay phần hiển thị. Code.gs, dữ liệu và kết quả tính giữ nguyên.
- Bản macOS đã có giao diện 2.0; bản Windows vẫn dùng giao diện 1.14.

## 6. Bản web

[Mở bản web trên Claude](https://claude.ai/artifact/QB1nr51dvtPEbVvjLv7Wup) · mã chạy được: thư mục [`web/`](web/)

| | Nội dung |
|---|---|
| **Việc làm tay được thay** | Muốn xem thử hoặc dùng ngay thì không phải cài ứng dụng máy tính; đưa danh sách giữa Google Sheet và ứng dụng không phải tải rồi nhập file |
| **Đầu vào** | Danh sách dán thẳng từ Google Sheet hoặc Excel, cùng các cột với bảng của bản máy tính (kể cả Team, Trường, Ngành, diện Trường); file CSV; hoặc nhập tay. Ô ngày luôn ở dạng ngày/tháng/năm, máy cài tiếng Anh cũng vậy |
| **Đầu ra** | Như bản máy tính: ngày kết thúc, trạng thái, việc cần làm, dự báo. Thêm: danh sách sao chép để dán lại vào Sheet; tệp lịch `.ics` có ngày vào làm, ngày kết thúc và giờ nhắc 9 giờ sáng, mở được bằng Outlook, Google Calendar, Lịch iPhone |
| **Cách dùng** | Mở trang → "Dùng thử 11 hồ sơ mẫu", hoặc "Nhập từ Google Sheet" rồi dán (Ctrl+V). Muốn được nhắc khi không mở trang: Thông báo → "Thêm vào lịch" |
| **Lưu ở đâu** | Trên Claude: lưu riêng theo tài khoản, mở máy khác vẫn thấy. Mở nhiều tab hoặc nhiều máy: nơi khác vừa lưu thì trang cập nhật ngay; mỗi lúc chỉ một nơi được ghi; hai nơi sửa hai ô khác nhau của cùng một hồ sơ thì giữ cả hai, cùng sửa một ô thì lấy bản sửa sau. Chạy thư mục `web/` trên máy: lưu trong trình duyệt |
| **Đối chiếu** | Dán danh sách đang dùng trong Google Sheet (có cột ngày kết thúc): trang báo từng dòng khớp hay ghi sớm hơn, muộn hơn quy định mấy ngày, đoán nguyên nhân (quên trừ ngày lễ, quên tính buổi nghỉ, làm bù, ước theo số tuần, đếm từ hôm sau ngày vào làm), mở bảng cộng dồn từng tuần để tự đếm lại, tải kết quả CSV. Cùng trang: đồng hồ đo thời gian tính tay, tóm tắt cho quản lý. Thêm `#/doi-chieu/mau` vào địa chỉ trang để mở sẵn bảng mẫu |

<img src="docs/screens/doi-chieu.jpg" width="900" alt="Trang Đối chiếu với bảng mẫu">

**Kiểm thử** (trên bản giả lập tài khoản ở máy, 12/2026):

- Gõ `08122026` vào ô ngày: hiện 08/12/2026, lưu 2026-12-08, ngày kết thúc tính ra 15/02/2027.
- Dán bảng có dòng tiêu đề giống Google Sheet: nhận đủ cột; hồ sơ diện Trường 30 ngày liên tục từ 04/01/2027 ra 02/02/2027.
- Tệp lịch: 16 sự kiện, 16 lời nhắc, dòng không quá 75 byte theo chuẩn iCalendar (RFC 5545).
- Hai tab cùng thêm hồ sơ: cả hai hồ sơ đều còn; hồ sơ xoá ở tab này thì tab kia cũng mất.
- Lỗi tìm ra khi kiểm thử: hai tab xếp danh sách khác thứ tự từng lưu đè qua lại mỗi 30 giây; đã sửa để chỉ lưu khi có hồ sơ, ngày nghỉ hay cài đặt mới hơn.
- Hai tab sửa hai ô khác nhau của cùng một hồ sơ, một tab bị giữ giữa lúc ghi quá 15 giây (khóa ghi hết hạn): cả hai thay đổi đều còn, kho chỉ còn mục lục và một ô dữ liệu.
- Hai tab cùng sửa một ô: bản sửa sau thắng ở cả hai tab. Tab kia thấy thay đổi sau chưa tới 2 giây; để yên 12 giây thì không ghi lần nào.
- Lỗi tìm ra khi kiểm thử lần hai: bản đầu ghi luân phiên vào hai ô cố định, khi khóa hết hạn giữa lúc ghi thì tab chậm ghi đè lên bản tab kia vừa lưu và làm mất một thay đổi. Đã đổi sang mỗi lần lưu một ô mới và đọc lại mục lục ngay trước khi đổi; thử lại thì không mất.
- Chưa thử trên trang Claude thật bằng hai máy (cách nền tảng báo thay đổi và cấp khóa mới theo tài liệu), chưa nhập tệp lịch vào từng ứng dụng lịch.

**Kiểm chứng độc lập lõi tính** (thư mục [`kiem-chung/`](kiem-chung/), cách chạy lại trong [`KET-QUA.md`](kiem-chung/KET-QUA.md)):

- Một bộ tính thứ hai bằng Python, viết lại từ chữ của quy tắc (không đọc mã ứng dụng), chạy cùng 20.000 ca ngẫu nhiên với lõi tính của bản web: lịch 1–14 buổi/tuần, qua hai kỳ Tết, có nghỉ, làm bù, diện Trường, người dừng giữa chừng. Hạt giống cố định nên chạy lại ra đúng bộ ca.
- Lần đầu: ngày kết thúc 20.000/20.000 khớp, số buổi cần 20.000/20.000, số buổi đã làm 19.621/20.000. 379 ca lệch cùng một lỗi: người dừng giữa chừng, qua ngày kết thúc dự kiến thì hiện "88/88 buổi" như đã hoàn thành. Đã sửa ở cả bản web, bản máy tính và `apps-script/Code.gs` 1.14.1 (cùng một lõi tính); chạy lại trên bốn bản lõi tính (bản web, bản máy tính, Code.gs bản đọc được và bản gọn) cả ba con số 20.000/20.000, hai bản gốc vẫn 19.621/20.000.
- 6 ca tính tay có lời giải từng tuần (ví dụ toàn thời gian từ 07/12/2026 kết thúc 12/02/2027 vì Tết Dương lịch và Tết Đinh Mùi): khớp 6/6.
- Cách tính tay nhanh sai bao nhiêu (`cach-tinh-nhanh.py`): 6 kiểu lịch × mọi ngày vào làm 01/2026–04/2027 = 1.498 hồ sơ, so với bộ tính độc lập. Quên trừ ngày lễ: sai ngày ở 92,4% hồ sơ, lệch trung vị 5 ngày, tới 19 ngày. Ước theo số tuần: 93,5%. Đếm từ hôm sau ngày vào làm: 98,8% (luôn muộn). Quên cộng 3 buổi nghỉ, trừ 1 làm bù: 100%. Hồ sơ qua Tết sai 98,8–100% với cả bốn cách. Đây là sai số của cách tính, không phải số liệu đo trên người.
- Trang Đối chiếu: bảng mẫu 8 dòng (cố ý ghi sai 5 dòng theo bốn cách tắt trên) báo đúng 2 khớp, 3 sớm hơn, 2 muộn hơn, 1 chưa ghi, và ghi đúng nguyên nhân có thể ở cả 5 dòng sai; dán lại danh sách sao chép từ chính ứng dụng thì 0 dòng lệch. Chưa chạy trên Google Sheet thật của doanh nghiệp.

**Phần riêng của bản web:** [`web/boot.js`](web/boot.js) chọn nơi lưu, nén dữ liệu, giữ khóa ghi ngắn hạn, mỗi lần lưu ghi vào một ô mới rồi mới đổi mục lục (mất mạng giữa chừng vẫn còn bản cũ), và nhận thay đổi từ tab hoặc máy khác ngay khi có; hàm gộp ba chiều theo từng ô của hồ sơ (`TTSAbsorb`) nằm trong [`web/app.js`](web/app.js); [`web/vn-date.js`](web/vn-date.js) làm ô ngày dạng ngày/tháng/năm; trang Đối chiếu nằm trong [`web/app.js`](web/app.js) (các hàm `au…`). Giao diện và lõi tính dùng lại của bản máy tính, sửa thêm cho bản web.

## 7. Phương pháp và kiến trúc

- **Apps Script:** API Web App có token, `onEdit` tự tính lại, email nhắc việc.
- **Lõi tính (JavaScript):** dùng chung cho ứng dụng và Sheet.
- **Ứng dụng Go:** máy chủ cục bộ, lưu dữ liệu, cổng Wi-Fi cho điện thoại.
- **Giao diện:** HTML, CSS, JavaScript thuần.
- **Bản web:** cùng giao diện và lõi tính; lưu theo tài khoản Claude hoặc trên trình duyệt; trao đổi với Google Sheet bằng sao chép, dán; nhiều tab dùng chung một dữ liệu nhờ nhận thay đổi tức thì, khóa ghi ngắn hạn và gộp ba chiều theo từng ô.

## 8. Kết quả

| Hạng mục | Kết quả |
|---|---|
| Tính ngày kết thúc | tự động, nhắc trước 7 ngày |
| Đồng bộ | khoảng 20 giây mỗi chiều |
| Dự báo | 12 tuần, cảnh báo theo định biên |
| Giao diện | 2.0: một hệ màu trạng thái, thanh phân bố, bảng 88 ô |
| Bản web | không cần cài đặt; dán qua lại với Google Sheet; tệp lịch nhắc việc |
| Độ đúng lõi tính | 20.000/20.000 ca khớp một bộ tính độc lập ở bản web, bản máy tính, Code.gs 1.14.1; 6/6 ca tính tay; tìm và sửa 1 lỗi |
| Cách tính tay nhanh | sai ngày kết thúc ở 92–100% của 1.498 hồ sơ thử, lệch tới 19 ngày |
| Ngày lễ | đối chiếu từng ngày với văn bản; chỉ ra 31/08/2026 chỉ là ngày nghỉ của công chức |
| Đối chiếu | so ngày trong Sheet với quy định, nêu dòng lệch và nguyên nhân có thể (bốn cách tính tắt) |

Chưa đo số giờ tiết kiệm ở doanh nghiệp thật nên README không nêu con số này. Doanh nghiệp tự đo bằng trang Đối chiếu: dán danh sách đang dùng để xem bao nhiêu dòng lệch, bấm đồng hồ khi tính tay vài người để biết mỗi lần rà soát tốn bao lâu. Căn cứ và cách đo ở mục 6.1 của [bài viết trên Notion](https://www.notion.so/42dadf769ce081f6bd1bcbcb9f7084ec): các đợt kiểm tra bảng tính kỹ trong doanh nghiệp tìm thấy lỗi ở ít nhất 86% số bảng (tài liệu 10).

## 9. Giới hạn và hướng tiếp theo

**Giới hạn.**

- Dùng nội bộ, chưa có đăng nhập.
- Điện thoại cần chung Wi-Fi.
- Bản Windows chưa có giao diện 2.0.
- Bản web trên Claude không tự đồng bộ với Google Sheet (chỉ sao chép, dán) và mỗi tài khoản một dữ liệu riêng; tệp lịch là bản chụp lúc tải, danh sách đổi thì tải lại.
- Bản web: hai nơi cùng sửa một ô thì bản sửa sau thắng, người sửa trước chưa được báo.
- Google Sheet đang chạy Code.gs cũ cần dán lại `apps-script/Code.gs` 1.14.1 để có bản sửa lỗi người dừng giữa chừng; Code.gs 1.14.1 mới chạy qua bộ kiểm chứng, chưa thử trên Google Sheet thật.
- Danh sách ngày lễ mặc định theo lịch công chức; doanh nghiệp tự chọn ngày nghỉ Tết và ngày nghỉ dịp Quốc khánh nên cần sửa ở trang Ngày nghỉ lễ. Giỗ Tổ 16/04/2027 tính theo âm lịch, chưa có thông báo; 27/07/2027 mới đọc qua báo.

Đánh giá nhược điểm chi tiết (nguyên nhân kỹ thuật, ảnh hưởng, hướng xử lý) nằm ở mục 7 của [bài viết trên Notion](https://www.notion.so/42dadf769ce081f6bd1bcbcb9f7084ec).

**Hướng tiếp theo.**

1. Thêm đăng nhập và phân quyền.
2. Truy cập an toàn ngoài mạng nội bộ.
3. Dữ liệu chung cho cả nhóm Nhân sự trên bản web.
4. Chạy bộ kiểm chứng tự động mỗi lần đổi lõi tính; cho chọn phương án nghỉ của doanh nghiệp thay vì sửa tay từng ngày lễ.
5. Lấy số liệu đối chiếu và thời gian tính tay từ một bộ phận Nhân sự thật.
6. Dự báo theo từng bộ phận.

## 10. Tài liệu tham khảo

1. Quốc hội (2019). *Bộ luật Lao động số 45/2019/QH14*, Điều 112: Nghỉ lễ, tết. [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Bo-Luat-lao-dong-2019-333670.aspx)
2. Google. *Apps Script: Web Apps (doGet, doPost).* [developers.google.com](https://developers.google.com/apps-script/guides/web)
3. Google. *Apps Script: Simple Triggers (onEdit).* [developers.google.com](https://developers.google.com/apps-script/guides/triggers)
4. The Go Authors. *Package embed.* [pkg.go.dev](https://pkg.go.dev/embed)
5. W3C (2023). *Web Content Accessibility Guidelines 2.2, 1.4.3 Contrast (Minimum).* [w3.org](https://www.w3.org/TR/WCAG22/#contrast-minimum)
6. Nielsen J. (1994). *10 Usability Heuristics for User Interface Design.* Nielsen Norman Group. [nngroup.com](https://www.nngroup.com/articles/ten-usability-heuristics/)
7. Desruisseaux B. (2009). *RFC 5545: Internet Calendaring and Scheduling Core Object Specification (iCalendar).* IETF. [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc5545)
8. Google. *Set a spreadsheet's location and calculation settings.* [support.google.com](https://support.google.com/docs/answer/58515)
9. Khanna S., Kunal K., Pierce B. C. (2007). *A Formal Investigation of Diff3.* FSTTCS 2007. [cis.upenn.edu](https://www.cis.upenn.edu/~sanjeev/papers/fsttcs07_diff3.pdf)
10. Panko R. R. (2000). *Spreadsheet Errors: What We Know. What We Think We Can Do.* EuSpRIG 2000. [arxiv.org](https://arxiv.org/abs/0802.3457)
11. Panko R. R. (2015). *What We Don't Know About Spreadsheet Errors Today.* EuSpRIG 2015. [arxiv.org](https://arxiv.org/abs/1602.02601)
12. VOV (2025). *Thủ tướng Chính phủ đồng ý phương án nghỉ Tết Bính Ngọ 9 ngày liên tục.* [vov.vn](https://vov.vn/xa-hoi/thu-tuong-chinh-phu-dong-y-phuong-an-nghi-tet-binh-ngo-9-ngay-lien-tuc-post1237646.vov)
13. Freivalds A. (2014). *Niebel's Methods, Standards, and Work Design*, 13th ed., chương 10 (Time Study). McGraw-Hill. [mheducation.com](https://www.mheducation.com/highered/product/niebel-s-methods-standards-work-design-niebel-freivalds/M9780073376363.html)
14. VOV (2025). *Chính thức lịch nghỉ Tết Nguyên đán và Quốc khánh năm 2026* (Thông báo 9441/TB-BNV). [vov.vn](https://vov.vn/xa-hoi/chinh-thuc-lich-nghi-tet-nguyen-dan-va-quoc-khanh-nam-2026-post1238570.vov)
15. VTC News (2026). *Lịch nghỉ Tết Nguyên đán Đinh Mùi 2027* (Thông báo 11483/TB-BNV). [vtcnews.vn](https://vtcnews.vn/lich-nghi-tet-nguyen-dan-dinh-mui-2027-ar1054475.html)
16. CafeF (2026). *Bộ Nội vụ thông báo chi tiết lịch nghỉ Tết Âm lịch, Quốc khánh 2027.* [cafef.vn](https://cafef.vn/bo-noi-vu-thong-bao-chi-tiet-lich-nghi-tet-am-lich-quoc-khanh-2027-188261010120450778.chn)
17. Quốc hội (2026). *Nghị quyết 28/2026/QH16 về phát triển văn hóa Việt Nam*, Điều 2 (24/11 nghỉ hưởng nguyên lương). [thuvienphapluat.vn](https://thuvienphapluat.vn/van-ban/Van-hoa-Xa-hoi/Nghi-quyet-28-2026-QH16-phat-trien-van-hoa-Viet-Nam-704355.aspx)
18. CafeF (2026). *Người lao động có thêm 2 ngày nghỉ lễ hằng năm, hưởng nguyên lương* (27/7 và 24/11 vào Bộ luật Lao động). [cafef.vn](https://cafef.vn/nguoi-lao-dong-co-them-2-ngay-nghi-le-hang-nam-huong-nguyen-luong-18826112114295241.chn)

Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md).

---

## 11. Phụ lục kỹ thuật

Cài đặt, cách dùng, cấu trúc mã nguồn và kiểm thử.

<div align="center">

![Version](https://img.shields.io/badge/version-1.14-6B4423?style=for-the-badge)
![UI](https://img.shields.io/badge/giao_di%E1%BB%87n-2.0-6B4423?style=for-the-badge)
![Apps Script](https://img.shields.io/badge/Google_Apps_Script-4A2E1C?style=for-the-badge&logo=google&logoColor=white)
![Go](https://img.shields.io/badge/Go-desktop_server-4A2E1C?style=for-the-badge&logo=go&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-UI-4A2E1C?style=for-the-badge&logo=javascript&logoColor=white)

</div>

### 1. Câu hỏi hằng ngày của Nhân sự

| Câu hỏi hằng ngày | Trước đây | Với TTS Manager |
|---|---|---|
| Ai sắp kết thúc thực tập? | Lọc tay, tự tính ngày | Tự tính ngày kết thúc theo quy định 88 buổi, nhắc trước 7 ngày |
| Mỗi bạn còn bao nhiêu buổi? | Đếm theo lịch, trừ nghỉ, cộng bù | Thanh tiến độ "đã làm / 88 buổi" cho từng người |
| Hồ sơ nào còn thiếu thông tin? | Không biết cho đến khi cần | Nhóm "Thiếu dữ liệu" (thiếu ngày onboard hoặc lịch đăng ký; diện Trường: thiếu số ngày trường yêu cầu) |
| Sắp tới có hụt người không? | Ước lượng bằng cảm giác | Dự báo số thực tập sinh 12 tuần tới, cảnh báo theo định biên |
| Ai sắp vào làm cần chuẩn bị gì? | Nhắn nhau qua chat | Danh sách việc cần làm khi onboard và kết thúc |

### 2. Giải pháp

- **Đồng bộ hai chiều với Google Sheet.** Sửa trên app hay trên Sheet thì bên kia tự cập nhật (khoảng 20 giây). Tab dữ liệu gốc của Nhân sự vẫn là nguồn chính.
- **Lõi tính toán dùng chung.** Cùng một engine tính ngày cho cả ứng dụng và Apps Script, nên kết quả trên app và trên Sheet luôn khớp.
- **Chạy trên Windows, macOS và điện thoại.** Ứng dụng máy tính mở cổng Wi-Fi nội bộ, quét QR là dùng được trên iPhone/Android.
- **Nhắc việc.** Thông báo trong app và email hằng ngày từ Google Sheet.
- **An toàn dữ liệu.** Tự sao lưu mỗi ngày, có hoàn tác khi xoá, giữ bản sao các dòng bị xoá trên Sheet, chặn xoá hàng loạt bất thường.

### 3. Màn hình chính (giao diện 2.0)

| Danh sách thực tập sinh | Thông báo nhắc việc |
|---|---|
| <img src="docs/screens/interns.jpg" alt="Danh sách"> | <img src="docs/screens/notifications.jpg" alt="Thông báo"> |

| Đồng bộ Google Sheet | Trên điện thoại |
|---|---|
| <img src="docs/screens/sync.jpg" alt="Đồng bộ"> | <img src="docs/screens/mobile.jpg" width="260" alt="Điện thoại"> |

| Ngày nghỉ lễ |
|---|
| <img src="docs/screens/holidays.jpg" alt="Ngày nghỉ lễ"> |

### 4. Kiến trúc

```text
Google Sheet (tab master của HR)
        ▲  doGet / doPost (Web App, token)
        │  onEdit → tính lại ngày, trạng thái
Apps Script  Code.gs  ── engine.js (lõi tính 88 buổi, dùng chung)
        ▲
        │  đồng bộ: đẩy thay đổi + hỏi "có gì mới" mỗi 20 giây
Ứng dụng máy tính (Go)  ── lưu data.json, sao lưu hằng ngày
        │  cổng Wi-Fi nội bộ
Giao diện web (HTML/CSS/JS thuần)  ── máy tính · iPhone · Android
```

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| `apps-script/Code.gs` | Google Apps Script | API đồng bộ, tự tính lại khi sửa Sheet, email nhắc việc |
| Lõi tính toán | JavaScript | Đếm buổi theo lịch đăng ký, bỏ ngày lễ, cộng nghỉ và làm bù |
| Ứng dụng máy tính | Go | Máy chủ cục bộ, nhúng giao diện, lưu dữ liệu, cổng cho điện thoại |
| Giao diện | HTML, CSS, JavaScript | Tổng quan, danh sách, lịch, dự báo, đồng bộ |
| `web/` | HTML, CSS, JavaScript | Bản web: lưu theo tài khoản Claude hoặc trên trình duyệt, gộp dữ liệu giữa các tab, dán qua lại với Google Sheet, tệp lịch |
| Kiểm thử | Node.js | Kiểm thử lõi tính và Apps Script trên Sheet giả lập |
| `kiem-chung/` | Python, Node.js | Kiểm chứng độc lập lõi tính (20.000 ca ngẫu nhiên, 6 ca tính tay), đo sai số cách tính tay nhanh, bảng ngày lễ theo văn bản |

### 5. Quy tắc tính

| Mục | Cách tính |
|---|---|
| Ngày kết thúc (diện Công ty) | Đếm buổi theo lịch đăng ký từ ngày onboard, bỏ ngày lễ, đến khi đủ **88 + buổi nghỉ − buổi làm bù** |
| Ngày kết thúc (diện Trường) | Theo số ngày nhà trường yêu cầu, đếm theo ngày làm việc hoặc ngày liên tục |
| Đã làm | Số buổi theo lịch tới hôm nay − nghỉ + làm bù |
| Sắp onboard / sắp kết thúc | Trong 3 / 7 ngày (chỉnh được) |
| Thiếu dữ liệu | Chưa có ngày onboard, lịch, hoặc ngày kết thúc với diện Trường |

### 6. Cài đặt nhanh

1. Mở Google Sheet → **Tiện ích mở rộng → Apps Script**, dán `apps-script/Code.gs`, chạy hàm `caiDat`.
2. **Triển khai → Ứng dụng web** (Thực thi: Tôi · Truy cập: Bất kỳ ai), sao chép URL `/exec`.
3. Mở ứng dụng → **Đồng bộ Google Sheet** → dán URL và token.

**Bản web trên máy:** trong thư mục `web/`, chạy `python -m http.server 8000` rồi mở `http://localhost:8000`. Dữ liệu lưu trong trình duyệt đó.

**Chạy lại kiểm chứng:** trong thư mục `kiem-chung/`, chạy `python tao-ca.py 20000 ca.json`, `node chay-loi-tinh.js ca.json ung-dung.json`, `python bo-tinh-doc-lap.py ca.json ung-dung.json ngay-le-mac-dinh.json ket-qua.json`, `node ca-tinh-tay.js`, `python cach-tinh-nhanh.py ngay-le-mac-dinh.json cach-tinh-nhanh.json`. Thêm đường dẫn lõi tính khác làm tham số thứ ba của `chay-loi-tinh.js` để kiểm Code.gs: `node chay-loi-tinh.js ca.json ung-dung.json ../apps-script/Code.gs`.

Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md). Bản cài đặt Windows và macOS gửi riêng theo yêu cầu.

### 7. Vai trò

Em (Đặng Gia Khánh) nhận bài toán trực tiếp từ bộ phận Nhân sự, phân tích quy trình đang làm tay, thiết kế cách tính và luồng đồng bộ, dùng công cụ AI hỗ trợ viết code, rồi kiểm thử và bàn giao cho người dùng.

---

<div align="center">

[Hồ sơ GitHub](https://github.com/giakhanh22102004abcd-cmyk) · giakhanh22102004abcd@gmail.com

</div>
