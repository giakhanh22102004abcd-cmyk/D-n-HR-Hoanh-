# TTS Manager — Quản lý thực tập sinh

Web quản lý thực tập sinh (TTS) chạy trên máy tính Windows (file `.exe`) và MacBook, mở được trên iPhone/Android qua Wi-Fi, đồng bộ hai chiều với Google Sheet (tuỳ chọn).

- Tự tính **ngày kết thúc** theo quy định **88 buổi** (sáng 8h–12h hoặc chiều 13h–17h, mỗi buổi tính 1), tự bỏ qua ngày nghỉ lễ.
- TTS **diện Trường**: nhập tay ngày kết thúc theo lịch của nhà trường.
- **Số buổi nghỉ / làm bù**: mỗi buổi nghỉ lùi ngày kết thúc, mỗi buổi làm bù kéo ngày về sớm. Có nhật ký theo ngày, tự đếm số buổi theo lịch đăng ký.
- **Nhắc việc**: thông báo trong app và trên máy khi TTS sắp onboard hoặc sắp kết thúc; email hằng ngày từ Google Sheet.
- Thêm, sửa, xoá ở mọi trang (TTS, nhật ký nghỉ, ngày lễ, thông báo, dữ liệu), có hoàn tác khi xoá.
- Lịch tuần / 3 tuần / tháng, dự báo số TTS 12 tuần tới (cảnh báo hụt người theo định biên), việc cần làm khi onboard và kết thúc.
- Nhập/xuất CSV (mở bằng Excel), sao lưu/khôi phục, tự sao lưu mỗi ngày.

## Bài toán, đầu vào, đầu ra

**Bài toán.** Phòng nhân sự theo dõi nhiều TTS cùng lúc, mỗi người một lịch đăng ký buổi sáng/chiều khác nhau, phải đủ số buổi theo quy định, có nghỉ, làm bù và ngày lễ xen giữa. Tính tay trên Google Sheet dễ sai ngày kết thúc, và dễ quên việc khi có người sắp vào hoặc sắp kết thúc.

| | Nội dung |
|---|---|
| **Đầu vào** | Hồ sơ TTS (họ tên, liên hệ, trường, team, diện Công ty hoặc Trường), ngày onboard, lịch đăng ký (VD `T2 S+C, T3 S`) hoặc số buổi/tuần, số buổi nghỉ và làm bù, danh sách ngày lễ. Nhập trên app, nhập file CSV, hoặc lấy từ tab master của Google Sheet. |
| **Xử lý** | `engine.js` đếm buổi theo lịch đăng ký từ ngày onboard, bỏ ngày lễ, tới khi đủ 88 + nghỉ − làm bù (diện Trường: đủ số ngày trường yêu cầu), rồi xếp trạng thái từng người theo ngày hôm nay. Cùng một mã tính chạy trên app và trên Google Sheet. |
| **Đầu ra** | Ngày kết thúc dự kiến, số buổi đã làm và còn lại, trạng thái (đang thực tập, sắp onboard, sắp kết thúc, thiếu dữ liệu, đã xong, đã dừng), lịch tuần/tháng, dự báo số TTS 12 tuần tới, thông báo và email nhắc việc, file CSV, và Google Sheet được ghi ngược lại. |
| **Dùng hằng ngày** | Mở trang Tổng quan: thẻ số liệu và thanh phân bố trạng thái cho biết hôm nay ai vào, ai kết thúc, hồ sơ nào thiếu dữ liệu; bấm vào một màu để ra đúng danh sách cần xử lý. Làm theo việc cần làm khi onboard / kết thúc (cấp, thu hồi tài khoản, bàn giao), và xem dự báo 12 tuần để biết khi nào cần tuyển thêm. |

**Nguồn của quy tắc.**
- **88 buổi** là quy định nội bộ của công ty, không phải quy định pháp luật; đổi được trong app.
- **Ngày nghỉ lễ**: căn cứ Điều 112 Bộ luật Lao động số 45/2019/QH14 (xem bản hợp nhất mới nhất trên Cổng văn bản Chính phủ hoặc [Thư viện Pháp luật](https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Bo-Luat-lao-dong-2019-333670.aspx)) và thông báo lịch nghỉ hằng năm. Lịch Tết cụ thể do doanh nghiệp chọn, nên hãy đối chiếu ở trang **Ngày nghỉ lễ** (xem mục 4).
- **Dữ liệu TTS** lấy từ chính Google Sheet của doanh nghiệp; app không tự tạo dữ liệu.

## Giao diện 2.0 (bản này)

- Bảng màu xanh mực, nền ngà, bỏ tông tím; mỗi trạng thái một màu cố định trên mọi trang: **xanh lá** đang thực tập, **xanh ngọc** sắp onboard, **đỏ** sắp kết thúc, **vàng** thiếu dữ liệu, **xanh dương** đã xong, **xám** đã dừng.
- Trang Tổng quan có **thanh phân bố trạng thái**: bấm vào màu để lọc danh sách.
- Danh sách TTS có ảnh đại diện chữ cái cạnh tên; hồ sơ vẽ **88 buổi thành bảng ô** (ô xanh là buổi đã làm).
- Giao diện 2.0 không đổi cách tính. Bản 12/2026 sửa một lỗi của lõi tính: thực tập sinh đã dừng giữa chừng, qua ngày kết thúc dự kiến thì hiện đủ 88 buổi; nay hiện đúng số buổi tới ngày dừng. **Code.gs lên 1.14.1: dán lại Code.gs** theo bước 2–3 của mục 0 để Google Sheet tính giống app. Bản Windows (`.exe`) chưa có giao diện 2.0 và chưa có bản sửa này.
- **27/12/2026, Code.gs lên 1.14.3: dán lại Code.gs** theo bước 2–3 của mục 0. Bản này không còn để người ghi email "chưa có" hay dùng email chung ghi đè lên nhau khi nhập danh sách và khi ghép tab master; nếu từng nhập danh sách như vậy, hãy đếm lại xem có thiếu người không. Bản này cũng đọc đúng lịch viết tay như "Sáng T2-T6", "Thứ 2, 4, 6", "T2-T6 trừ T4"; trước đây các câu này bị đọc sai nên ngày kết thúc sai theo. Hồ sơ đã nhập giữ lịch cũ: hãy mở lại những người có lịch viết kiểu này để kiểm tra. Bản máy tính (macOS, Windows) chưa có bản sửa này.

---

## 0. Cập nhật lên bản 1.14 (làm 1 lần, khoảng 3 phút)

Bản 1.6 lấy tab master ("Master Data (new)") làm gốc và đồng bộ 2 chiều với app: thêm, sửa, xoá ở bên nào thì bên kia theo. Bản này cũng sửa lỗi người có trên Google Sheet nhưng không hiện lên app và cho app nhận thay đổi từ Sheet sau khoảng 20 giây. **Nên tạo một bản sao file Google Sheet trước khi cập nhật** (Tệp → Tạo bản sao). Dữ liệu đang có trong app được giữ nguyên.

1. **Thoát hẳn app cũ**: Cài đặt → kéo xuống → **Thoát** (chỉ đóng cửa sổ thì bản cũ vẫn chạy ngầm; nếu mở lại vẫn thấy số phiên bản cũ ở góc dưới bên trái, mở Terminal gõ `pkill -f "TTS Manager"`). Sau đó thay file **TTS Manager** cũ bằng file trong thư mục này. Lần mở đầu macOS hỏi lại như mục 1b.
2. Mở Google Sheet → **Tiện ích mở rộng → Apps Script** → xoá hết mã cũ, dán toàn bộ **Code.gs** mới → **Lưu**.
3. **Triển khai → Quản lý các bản triển khai → biểu tượng bút chì → Phiên bản: Phiên bản mới → Triển khai.** URL `/exec` và token giữ nguyên, không phải dán lại vào app. (Nếu bỏ bước này, Sheet vẫn chạy mã cũ.)
4. Mở app → trang **Đồng bộ Google Sheet** → **Đồng bộ ngay**. Ở thẻ **Tab master**, kiểm tra tab đang chọn có đúng tab gốc của bạn không; nếu chưa thì chọn lại trong danh sách.

Nếu trang Đồng bộ hiện dòng *"Code.gs trên Google Sheet là bản cũ"* thì bước 2 hoặc 3 chưa xong.

## 1. Chạy trên Windows

1. Giải nén `TTS-Manager-Windows.zip`, nháy đúp **TTS-Manager.exe**.
2. Lần đầu Windows có thể hiện *"Windows đã bảo vệ máy tính của bạn"* (vì file chưa có chữ ký số): bấm **Thông tin bổ sung → Vẫn chạy**.
3. App mở thành một cửa sổ riêng (dùng Microsoft Edge có sẵn trên Windows 10/11). Đóng cửa sổ là app tự thoát.

**Dữ liệu** lưu tại `%APPDATA%\TTS Manager\data.json` (Cài đặt → *Mở thư mục*). Mỗi ngày tự sao lưu 1 bản vào thư mục `backups`, giữ 30 bản gần nhất.
Muốn mang theo dữ liệu cạnh file `.exe` (chạy từ USB): tạo thư mục `TTS-Data` nằm cùng chỗ với `TTS-Manager.exe`.

Phím tắt: `Alt + N` thêm TTS · `Ctrl + K` tìm kiếm · `Esc` đóng cửa sổ/ngăn chi tiết.

## 1b. Chạy trên MacBook (chip Apple M và Intel)

1. Tải `TTS-Manager-Mac.zip`, nháy đúp để giải nén, mở thư mục `TTS-Manager-Mac`.
2. Nháy đúp **TTS Manager**. Lần đầu macOS báo *không thể mở vì Apple không thể kiểm tra…* (file chưa có chứng nhận của Apple): bấm **Xong**.
3. Mở **Cài đặt hệ thống → Quyền riêng tư & Bảo mật**, kéo xuống mục *Bảo mật*, bấm **Vẫn mở** → xác nhận bằng mật khẩu / Touch ID → **Mở**.
   (macOS 14 trở về trước: chuột phải vào **TTS Manager** → **Mở** → **Mở**.)
4. Một cửa sổ Terminal hiện lên rồi app mở ra: trong cửa sổ riêng nếu máy có Google Chrome/Edge, không thì trong Safari. Có thể đóng cửa sổ Terminal. Từ lần sau chỉ cần nháy đúp.

Dữ liệu trên Mac lưu tại `~/Library/Application Support/TTS Manager`. Đóng cửa sổ (hoặc tab Safari) của app là app tự tắt sau vài giây.

## 2. Dùng trên iPhone / Android (qua Wi-Fi, không cần đưa lên web nào)

1. Trên máy tính: **Cài đặt → Dùng trên điện thoại → bật công tắc**. Nếu Windows hỏi về **Tường lửa** (hoặc macOS hỏi cho phép kết nối đến), chọn **Cho phép**.
2. Điện thoại kết nối **cùng Wi-Fi** với máy tính, mở **Camera** quét mã QR (hoặc gõ địa chỉ dạng `http://192.168.x.x:47232` vào Safari) là vào thẳng app, **không cần đăng nhập**.
3. iPhone: bấm **Chia sẻ → Thêm vào MH chính** để có biểu tượng như ứng dụng.

Điện thoại và máy tính **dùng chung một dữ liệu** (sửa bên nào cũng thấy bên kia sau vài giây).
Khi đang bật, TTS Manager **chạy ngầm** sau khi đóng cửa sổ để điện thoại vẫn vào được. Muốn tắt hẳn, vào Cài đặt → **Thoát**. Có thể bật **Tự chạy ngầm khi mở máy**.
App dùng cá nhân, không có đăng nhập. Nên bật khi dùng Wi-Fi ở nhà hoặc công ty, và tắt khi không cần.

## 3. Kết nối Google Sheet (làm 1 lần)

1. Mở file Google Sheet quản lý TTS → **Tiện ích mở rộng → Apps Script**.
2. Xoá nội dung mặc định, dán toàn bộ file **Code.gs** → **Lưu**.
3. Chọn hàm `caiDat` → **Chạy** → cấp quyền. Sheet có thêm 3 tab **Danh sách TTS**, **TTS - Ngày lễ**, **TTS - Cấu hình** và menu **📋 TTS**. Các tab sẵn có của bạn không bị đụng tới.
4. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**. *Thực thi dưới dạng*: **Tôi** · *Ai có quyền truy cập*: **Bất kỳ ai** → Triển khai → sao chép URL kết thúc bằng `/exec`.
5. Trong app: **Đồng bộ Google Sheet** → dán URL và **mã token** (ở tab *TTS - Cấu hình*) → **Lưu & kiểm tra kết nối**.
6. Trong Google Sheet: menu **📋 TTS → Bật email nhắc việc hằng ngày**, điền email nhận ở tab *TTS - Cấu hình* (hoặc ở trang Cài đặt của app).

Sau đó:
- Thêm, sửa hoặc xoá trên app thì **tự lên Sheet** (vài giây sau mỗi thao tác và định kỳ 5 phút).
- Sửa trực tiếp trên tab *Danh sách TTS* (VD gõ *Số buổi nghỉ*, đổi *Ngày onboard*, gõ thêm dòng mới) thì **Sheet tự tính lại** ngày kết thúc và trạng thái, rồi **tự về app sau khoảng 20 giây** khi app đang mở (app hỏi Sheet "có gì đổi không" mỗi 20 giây, thấy đổi mới đồng bộ).
- Chép một dòng có sẵn rồi sửa tên cũng được: dòng mới tự nhận **ID** riêng. Không cần gõ cột *ID*.
- **Tab master (VD "Master Data (new)") là gốc và đồng bộ 2 chiều với app** — thêm, sửa, xoá ở bên nào thì bên kia theo:
  - **Lần ghép đầu tiên**: app được làm cho giống hệt tab master. Mọi người có tên trong tab master lên app; ai đang có trên app mà không có trong tab master thì bị bỏ khỏi app (bản sao lưu ở tab ẩn *_TTS master đã xoá*).
  - Thêm người trên app → ghi vào dòng trống đầu tiên ngay dưới người cuối cùng của tab master (dòng đã điền sẵn *Mã TTS* thì giữ mã đó; chưa có thì đánh mã kế tiếp, VD TTS-298). Thêm dòng ở tab master → người đó lên app.
  - Sửa trên app → ô tương ứng ở tab master đổi theo. Sửa ô ở tab master → app đổi theo (khoảng 20 giây khi app đang mở).
  - Xoá trên app → **cả dòng** ở tab master bị xoá. Xoá dòng ở tab master (hoặc xoá trắng họ tên) → người đó mất trên app.
  - Tab *Danh sách TTS* luôn giống app; sửa/xoá ở đó cũng sang tab master.
  - Các cột được đồng bộ ở tab "Master Data (new)": **Họ và tên, Số điện thoại, Giới tính, Email, CV, Trường ĐH/CĐ, Kỹ năng** (hiện trên app là *Ngành học / Kỹ năng*), **Phòng ban phụ trách** (hiện trên app là *Team*), **Chế độ thực tập** (fulltime/partime), **Số buổi/tuần, Ngày bắt đầu thực tế, Số buổi nghỉ, Số ngày bù, Ghi chú**.
  - **Ngày kết thúc dự kiến** của sheet là gốc: ô nào bạn đã ghi ngày thì app hiển thị đúng ngày đó và không ghi đè. Ô nào **trống** thì app tự tính (88 buổi, hoặc số ngày của diện Trường) rồi **điền ngày dự kiến vào sheet**, và tự cập nhật ngày đó khi số buổi nghỉ / lịch thay đổi. Nếu bạn sửa tay ngày app đã điền, từ đó ngày của bạn là gốc. Ô có công thức thì app không đụng tới.
  - Các cột **không bị đụng tới**: Mã TTS (trừ khi đánh mã cho dòng mới), Số tài khoản, Ngân hàng, "Hàm đang test", Ngày kết thúc thực tế, Trạng thái thực tập, Khác. Trạng thái trên app do app tự tính, có thể khác cột *Trạng thái thực tập* của bạn.
  - Khi triển khai Apps Script: loại **Ứng dụng web**, *Người có quyền truy cập*: **Bất kỳ ai**; URL dán vào app có dạng `https://script.google.com/macros/s/…/exec` (không phải `…/macros/library/…`).
  - Các dòng được ghép với hồ sơ trên app theo cột **Mã TTS** của bạn (TTS-001…), nên tab master **không cần cột "ID TTS"**; cột đó (nếu bản trước đã thêm) sẽ tự bị xoá ở lần đồng bộ đầu. **Đừng đổi Mã TTS của người đang có** — đổi mã thì app coi như người mới. Dòng mới chưa có mã sẽ được đánh mã kế tiếp.
  - Cột **CV** của sheet lên app thành nút *Mở CV*: ô là đường link thì dùng luôn; ô là "chip" tệp Google Drive thì app lấy link của tệp đó (nếu Google không trả về link, app hiện tên tệp).
  - **An toàn**: mỗi dòng bị xoá khỏi tab master được giữ bản sao ở tab ẩn *_TTS master đã xoá* (Xem → Trang tính ẩn). Nếu tab master mất hơn nửa danh sách cùng lúc (trên 5 dòng), app không xoá theo mà chép lại các dòng đó và báo ở trang Đồng bộ.
  - Chọn tab: Sheet tự chọn tab có chữ "Master" trong tên; đổi ở trang **Đồng bộ Google Sheet → Tab master** trên app hoặc menu **📋 TTS → Chọn tab master**.
- Cột *Lịch đăng ký* trên Sheet ghi dạng `T2 S+C, T3 S, T5 C` (S = sáng, C = chiều) hoặc viết như thường nói: `T2-T6 cả ngày`, `Sáng thứ 2, 4, 6`, `T2-T6 8h-12h`, `T2-T6 trừ T4`. Câu chưa đủ rõ thì hồ sơ hiện *Thiếu dữ liệu*; mở hồ sơ để tích lịch. Nếu chỉ ghi *Số buổi/tuần*, hệ thống tạm ước tính lịch và gắn nhãn "(lịch ước tính)".
- Các cột *Ngày kết thúc dự kiến, Đã làm, Còn lại, Trạng thái* là cột **tự tính**, không cần nhập.

## 4. Quy tắc tính

| Mục | Cách tính |
|---|---|
| Ngày kết thúc (diện Công ty) | Đếm các buổi theo lịch đăng ký từ ngày onboard, bỏ qua ngày lễ, tới khi đủ **88 + số buổi nghỉ − số buổi làm bù** |
| Ngày kết thúc (diện Trường) | Không quy ước 88 buổi. Trường yêu cầu bao nhiêu ngày thì nhập bấy nhiêu ngày; app đếm từ ngày onboard theo **ngày làm việc trong lịch đăng ký** (bỏ ngày lễ) hoặc theo **ngày liên tục** (cả T7, CN), tuỳ bạn chọn |
| Đã làm | Số buổi theo lịch tới hôm nay − buổi nghỉ + buổi làm bù (đã dừng thì tính tới ngày dừng) |
| Sắp onboard / sắp kết thúc | Trong vòng 3 / 7 ngày (đổi ở Cài đặt) |
| Thiếu dữ liệu | Chưa có ngày onboard, hoặc chưa có lịch / số buổi mỗi tuần, hoặc diện Trường chưa có ngày kết thúc |

Lịch nghỉ lễ mặc định 2026–2027 theo lịch của cán bộ, công chức (Tết Đinh Mùi 04–10/02/2027, Giỗ Tổ 16/04/2027, 30/4–1/5, Quốc khánh 02–03/09/2027, Ngày Văn hoá 24/11…). Doanh nghiệp tự chọn ngày nghỉ Tết và ngày nghỉ thêm dịp Quốc khánh (01/9 hoặc 03/9), nên hãy kiểm tra và sửa ở trang **Ngày nghỉ lễ** cho khớp lịch công ty. Ngày 31/08/2026 chỉ là ngày nghỉ hoán đổi của công chức: công ty không nghỉ ngày này thì xoá đi. Giỗ Tổ 16/04/2027 tính theo âm lịch, chưa có thông báo; 27/7/2027 theo luật sửa đổi Bộ luật Lao động (hiệu lực 01/03/2027).

## 5. Xử lý sự cố

- **Điện thoại không vào được**: kiểm tra cùng Wi-Fi; thử các địa chỉ khác hiện bên dưới mã QR; cho phép TTS Manager trong *Tường lửa của Windows* (mạng riêng); Wi-Fi khách ở một số công ty chặn các máy nói chuyện với nhau, khi đó hãy dùng Wi-Fi nội bộ.
- **Đồng bộ báo "yêu cầu đăng nhập"**: khi triển khai Web App phải chọn *Ai có quyền truy cập: Bất kỳ ai*.
- **Đồng bộ báo sai token**: sao chép lại token ở tab *TTS - Cấu hình*.
- **Trang Đồng bộ báo "ô hoặc đối tượng được bảo vệ"**: tab master có dải ô được bảo vệ mà tài khoản chạy Apps Script không có quyền sửa. Mở Google Sheet → **Dữ liệu → Bảo vệ trang tính và dải ô** → bấm từng mục của tab master → *Thay đổi quyền* → thêm tài khoản đó (hoặc chọn *Hiển thị cảnh báo khi chỉnh sửa*), hoặc gỡ bảo vệ. Chỉ chủ sở hữu file hoặc người đặt bảo vệ mới sửa được mục này.
- **Sửa Code.gs xong không thấy thay đổi**: Triển khai → Quản lý các bản triển khai → sửa → *Phiên bản mới*.
- **Có người trên Sheet mà app không hiện**: kiểm tra đã cập nhật Code.gs bản 1.14 (mục 0), dòng đó có *Họ và tên*, và nằm ở tab *Danh sách TTS* hoặc ở tab master đã chọn (thẻ *Tab master* ở trang Đồng bộ). Bấm **Đồng bộ ngay** rồi xem *Nhật ký đồng bộ*.
- **Thêm/sửa/xoá trên app mà tab master không đổi**: xem thẻ *Tab master* ở trang Đồng bộ (đã chọn đúng tab chưa, có báo lỗi không). Tab master cần một dòng tiêu đề có cột *Họ và tên* và ít nhất một cột khác.
- **Gõ ngày trên Sheet bị hiểu sai tháng/ngày**: đổi Tệp → Cài đặt → Ngôn ngữ: Việt Nam, hoặc gõ dạng `2026-12-05`.
- Nhật ký lỗi: Windows `%APPDATA%\TTS Manager\logs\app.log` · Mac `~/Library/Application Support/TTS Manager/logs/app.log`.
- **Mac báo "đã bị hỏng" hoặc không có nút "Vẫn mở"**: mở Terminal, gõ `xattr -cr ` (có dấu cách) rồi kéo file *TTS Manager* vào cửa sổ Terminal, nhấn Enter, sau đó nháy đúp lại.

---

### Dành cho kỹ thuật

- `web/`: giao diện (HTML/CSS/JS thuần, không phụ thuộc CDN). `engine.js` là lõi tính 88 buổi, dùng chung cho web và Apps Script.
- `desktop/`: máy chủ Go nhúng giao diện, lưu `data.json`, chuyển tiếp yêu cầu tới Apps Script, cổng Wi-Fi cho điện thoại (không đăng nhập).
- `gas/main.gs.js` + `web/engine.js` → `Code.gs`.
- `tests/`: kiểm thử lõi tính toán và Apps Script trên Google Sheet giả lập (`node tests/engine.test.js`, `node tests/gas.test.js`).
- `./build.sh` build lại toàn bộ (cần Go 1.22+, Node, Python 3 + Pillow).
- Font Be Vietnam Pro theo giấy phép SIL Open Font License 1.1.
