<div align="center">

# TTS Manager

**Quản lý thực tập sinh cho bộ phận Nhân sự, đồng bộ hai chiều với Google Sheet**

[Bài viết đầy đủ trên Notion](https://www.notion.so/42dadf769ce081f6bd1bcbcb9f7084ec) · [Hồ sơ tác giả](https://github.com/giakhanh22102004abcd-cmyk) · Vai trò: **Người làm chính**

| **88** | **~20 giây** | **12 tuần** | **3** |
|:---:|:---:|:---:|:---:|
| buổi tự tính | đồng bộ hai chiều | dự báo nhân lực | nền tảng: Windows, macOS, điện thoại |

</div>

## Tóm tắt

TTS Manager thay việc dò tay hằng ngày của bộ phận Nhân sự khi theo dõi thực tập sinh. Một lõi tính dùng chung cho cả ứng dụng và Apps Script tự tính ngày kết thúc theo quy định 88 buổi (đếm theo lịch đăng ký, bỏ ngày lễ, cộng nghỉ, trừ làm bù). Google Sheet vẫn là nguồn dữ liệu chính; ứng dụng đồng bộ hai chiều, báo ai sắp kết thúc, ai thiếu hồ sơ và dự báo số thực tập sinh 12 tuần tới.

## 1. Giới thiệu

**Bài toán.** Nhân sự phải tự đếm buổi, tự dò ai sắp kết thúc, không biết hồ sơ nào thiếu và ước lượng nhân lực bằng cảm giác.

**Mục tiêu.**

1. Tính đúng ngày kết thúc cho diện Công ty và diện Trường.
2. Đồng bộ hai chiều, Sheet là nguồn chính.
3. Dùng trên máy tính và điện thoại.
4. Sao lưu, hoàn tác, chặn xóa hàng loạt.

## 2. Phương pháp và kiến trúc

- **Apps Script:** API Web App có token, `onEdit` tự tính lại, email nhắc việc.
- **Lõi tính (JavaScript):** dùng chung cho ứng dụng và Sheet.
- **Ứng dụng Go:** máy chủ cục bộ, lưu dữ liệu, cổng Wi-Fi cho điện thoại.
- **Giao diện:** HTML, CSS, JavaScript thuần.

## 3. Kết quả

| Hạng mục | Kết quả |
|---|---|
| Tính ngày kết thúc | tự động, nhắc trước 7 ngày |
| Đồng bộ | khoảng 20 giây mỗi chiều |
| Dự báo | 12 tuần, cảnh báo theo định biên |

## 4. Giới hạn và hướng tiếp theo

**Giới hạn.**

- Dùng nội bộ, chưa có đăng nhập.
- Điện thoại cần chung Wi-Fi.

**Hướng tiếp theo.**

1. Thêm đăng nhập và phân quyền.
2. Truy cập an toàn ngoài mạng nội bộ.
3. Dự báo theo từng bộ phận.

## 5. Tài liệu tham khảo

1. Google. *Apps Script: Web Apps (doGet, doPost).*
2. Google. *Apps Script: Simple Triggers (onEdit).*
3. The Go Authors. *net/http and embed packages.*
4. Nielsen J. (1994). *10 Usability Heuristics for User Interface Design.* Nielsen Norman Group.

Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md).

---

## 6. Phụ lục kỹ thuật

Cài đặt, cách dùng, cấu trúc mã nguồn và kiểm thử.

### Tổng quan sản phẩm

<div align="center">


**Ứng dụng quản lý thực tập sinh cho bộ phận Nhân sự, đồng bộ hai chiều với Google Sheet**

![Version](https://img.shields.io/badge/version-1.14-6B4423?style=for-the-badge)
![Apps Script](https://img.shields.io/badge/Google_Apps_Script-4A2E1C?style=for-the-badge&logo=google&logoColor=white)
![Go](https://img.shields.io/badge/Go-desktop_server-4A2E1C?style=for-the-badge&logo=go&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-UI-4A2E1C?style=for-the-badge&logo=javascript&logoColor=white)

<img src="docs/screens/dashboard.jpg" width="900" alt="Trang tổng quan">

<sub>Ảnh chụp từ chế độ dữ liệu mẫu, không có dữ liệu thật của công ty.</sub>

</div>

---

### 1. Bài toán

Bộ phận Nhân sự theo dõi thực tập sinh trong một file Google Sheet lớn. Mỗi ngày chị phụ trách phải tự dò:

| Câu hỏi hằng ngày | Trước đây | Với TTS Manager |
|---|---|---|
| Ai sắp kết thúc thực tập? | Lọc tay, tự tính ngày | Tự tính ngày kết thúc theo quy định 88 buổi, nhắc trước 7 ngày |
| Mỗi bạn còn bao nhiêu buổi? | Đếm theo lịch, trừ nghỉ, cộng bù | Thanh tiến độ "đã làm / 88 buổi" cho từng người |
| Hồ sơ nào còn thiếu thông tin? | Không biết cho đến khi cần | Nhóm "Thiếu dữ liệu" (thiếu ngày onboard, lịch, trường, ngành) |
| Sắp tới có hụt người không? | Ước lượng bằng cảm giác | Dự báo số thực tập sinh 12 tuần tới, cảnh báo theo định biên |
| Ai sắp vào làm cần chuẩn bị gì? | Nhắn nhau qua chat | Danh sách việc cần làm khi onboard và kết thúc |

### 2. Giải pháp

- **Đồng bộ hai chiều với Google Sheet.** Sửa trên app hay trên Sheet thì bên kia tự cập nhật (khoảng 20 giây). Tab dữ liệu gốc của Nhân sự vẫn là nguồn chính.
- **Lõi tính toán dùng chung.** Cùng một engine tính ngày cho cả ứng dụng và Apps Script, nên kết quả trên app và trên Sheet luôn khớp.
- **Chạy trên Windows, macOS và điện thoại.** Ứng dụng máy tính mở cổng Wi-Fi nội bộ, quét QR là dùng được trên iPhone/Android.
- **Nhắc việc.** Thông báo trong app và email hằng ngày từ Google Sheet.
- **An toàn dữ liệu.** Tự sao lưu mỗi ngày, có hoàn tác khi xoá, giữ bản sao các dòng bị xoá trên Sheet, chặn xoá hàng loạt bất thường.

### 3. Màn hình chính

| Danh sách thực tập sinh | Thông báo nhắc việc |
|---|---|
| <img src="docs/screens/interns.jpg" alt="Danh sách"> | <img src="docs/screens/notifications.jpg" alt="Thông báo"> |

| Đồng bộ Google Sheet | Trên điện thoại |
|---|---|
| <img src="docs/screens/sync.jpg" alt="Đồng bộ"> | <img src="docs/screens/mobile.jpg" width="260" alt="Điện thoại"> |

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
| Kiểm thử | Node.js | Kiểm thử lõi tính và Apps Script trên Sheet giả lập |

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

Hướng dẫn đầy đủ: [docs/HUONG-DAN.md](docs/HUONG-DAN.md). Bản cài đặt Windows và macOS gửi riêng theo yêu cầu.

### 7. Vai trò

Em (Đặng Gia Khánh) nhận bài toán trực tiếp từ bộ phận Nhân sự, phân tích quy trình đang làm tay, thiết kế cách tính và luồng đồng bộ, dùng công cụ AI hỗ trợ viết code, rồi kiểm thử và bàn giao cho người dùng.

---

<div align="center">

[Hồ sơ GitHub](https://github.com/giakhanh22102004abcd-cmyk) · giakhanh22102004abcd@gmail.com

</div>
