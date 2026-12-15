# TTS Manager · Theo dõi lịch thực tập và kế hoạch nhân sự

[Portfolio](https://giakhanh22102004abcd-cmyk.github.io/) · [Dự án trên website](https://giakhanh22102004abcd-cmyk.github.io/#du-an-intern) · [Nhật ký dự án](https://app.notion.com/p/TTS-Manager-Qu-n-l-th-c-t-p-sinh-3d09a2d450698201a56681a1526034eb) · [CV PDF](https://giakhanh22102004abcd-cmyk.github.io/assets/Dang-Gia-Khanh-CV.pdf)

**Tuần nào đội ngũ sẽ thiếu thực tập sinh?** Mỗi người có lịch làm, ngày nghỉ và số buổi làm bù riêng. TTS Manager tính ngày kết thúc theo từng hồ sơ, báo trường hợp thiếu thông tin và cho nhân sự xem số người dự kiến trong 12 tuần tới.

**Đặng Gia Khánh** · Phụ trách chính · JavaScript, Google Apps Script, Go

Tôi nhận yêu cầu từ bộ phận nhân sự, phân tích cách đếm buổi trên Google Sheets, thiết kế quy tắc tính và luồng đồng bộ. Tôi dùng công cụ AI hỗ trợ viết mã, kiểm thử kết quả rồi bàn giao ứng dụng.

## Kết quả và phạm vi

**379 trường hợp dừng thực tập sớm bị tính thừa buổi.** Khi ngày hiện tại đã qua mốc kết thúc dự kiến, bản cũ có thể hiển thị đủ số buổi cho người đã nghỉ giữa chừng. Bản sửa giới hạn việc đếm tại ngày dừng thực tế.

| Dữ liệu so với bộ tính độc lập | Trước khi sửa | Sau khi sửa |
| --- | ---: | ---: |
| Ngày kết thúc | 20.000/20.000 | 20.000/20.000 |
| Số buổi cần hoàn thành | 20.000/20.000 | 20.000/20.000 |
| Số buổi đã làm | 19.621/20.000 | **20.000/20.000** |

[Báo cáo tháng 12/2026](kiem-chung/KET-QUA.md) ghi kết quả trên **cùng 20.000 ca mô phỏng** ở bản web, bản máy tính và Apps Script sau sửa. Bộ tính Python đối chiếu từng trường với kết quả JavaScript. Cả hai dùng chung danh sách ngày nghỉ. Cần kiểm tra lịch áp dụng thực tế của doanh nghiệp trước khi sử dụng.

## Cách kiểm chứng

1. [Trình sinh ca](kiem-chung/tao-ca.py) dùng hạt giống cố định `20261207`. Bộ thử có lịch 1–14 buổi mỗi tuần, ngày nghỉ, buổi bù, trường hợp dừng sớm và hồ sơ theo quy định của trường.
2. Xem [lõi web](web/engine.js) và [Code.gs 1.14.1](apps-script/Code.gs). Tìm `stopDate` để kiểm tra mốc dừng đếm, sau đó so với [cách tính viết riêng bằng Python](kiem-chung/bo-tinh-doc-lap.py).
3. Từ thư mục gốc, chạy các lệnh bên dưới với Python 3 và Node.js. Các tệp đầu ra dùng dữ liệu mô phỏng. Bộ thử mặc định đối chiếu bản web.

```sh
cd kiem-chung
python -I tao-ca.py 20000 ca.json
node chay-loi-tinh.js ca.json ung-dung.json ../web/engine.js
python -I bo-tinh-doc-lap.py ca.json ung-dung.json ngay-le-mac-dinh.json ket-qua.json
```

Để kiểm tra riêng Apps Script, dùng lại `ca.json` trong cùng thư mục.

```sh
node chay-loi-tinh.js ca.json apps-script.json ../apps-script/Code.gs
python -I bo-tinh-doc-lap.py ca.json apps-script.json ngay-le-mac-dinh.json ket-qua-script.json
```

Đối chiếu các trường `endDate`, `need`, `done` trong `tom_tat`. Mỗi trường cần khớp 20.000 ca để tái hiện kết quả báo cáo. Bản sửa Apps Script được kiểm tra bằng Node.js. Cần kiểm tra thêm trên bản sao Google Sheets trước khi triển khai.

<img src="docs/screens/dashboard.jpg" width="900" alt="Trang Tổng quan, giao diện 2.0">

## Cách nhân sự sử dụng

| Tình huống | Thao tác | Điều cần kiểm tra |
| --- | --- | --- |
| Tiếp nhận thực tập sinh | Nhập ngày bắt đầu, lịch sáng và chiều, diện thực tập | Hồ sơ thiếu dữ liệu, ngày đi làm đầu tiên |
| Có buổi nghỉ hoặc làm bù | Cập nhật số buổi thay đổi | Ngày kết thúc và số buổi còn lại |
| Rà soát bảng tính đang dùng | Dán danh sách vào trang Đối chiếu | Chênh lệch giữa ngày đang ghi và ngày tính theo lịch |
| Lập kế hoạch tuyển bổ sung | Nhập định biên và xem dự báo 12 tuần | Tuần đầu tiên số thực tập sinh dự kiến thấp hơn nhu cầu |

**Diện công ty** dùng mặc định 88 buổi, có thể thay đổi. Ứng dụng đếm theo lịch đăng ký từ ngày bắt đầu, bỏ ngày nghỉ lễ, cộng số buổi vắng và trừ buổi làm bù khỏi số buổi cần xếp lịch. **Diện trường** dùng số ngày trường yêu cầu, theo ngày làm việc hoặc ngày liên tục.

[Dự báo 12 tuần](web/app.js) dựa trên lịch bắt đầu và kết thúc của các hồ sơ đã nhập. Nếu lịch thay đổi hoặc có thêm người mới, nhân sự cần cập nhật để xem lại dự báo.

### Một phép thử khác trên bảng tính

Nhóm dùng 1.498 hồ sơ mô phỏng để so bốn cách tính tắt. Khi cố ý bỏ qua ngày nghỉ lễ, 92,4% hồ sơ trong bộ đó có ngày kết thúc lệch so với cách đếm theo lịch. Tỉ lệ này chỉ mô tả giả định thử nghiệm. Chưa có phép đo tỉ lệ sai hoặc thời gian tiết kiệm của bộ phận nhân sự ngoài thực tế.

<img src="docs/screens/doi-chieu.jpg" width="900" alt="Trang Đối chiếu với bảng mẫu">

<details>
<summary>Xem thêm giao diện quản lý và đồng bộ</summary>

| Danh sách thực tập sinh | Thông báo nhắc việc |
|---|---|
| <img src="docs/screens/interns.jpg" alt="Danh sách"> | <img src="docs/screens/notifications.jpg" alt="Thông báo"> |

| Đồng bộ Google Sheet | Trên điện thoại |
|---|---|
| <img src="docs/screens/sync.jpg" alt="Đồng bộ"> | <img src="docs/screens/mobile.jpg" width="260" alt="Điện thoại"> |

| Ngày nghỉ lễ |
|---|
| <img src="docs/screens/holidays.jpg" alt="Ngày nghỉ lễ"> |

</details>

## Chạy thử và đồng bộ

### Bản web cục bộ

Từ thư mục gốc, chạy máy chủ thử nghiệm trên máy cá nhân.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory web
```

Mở [trang cục bộ](http://127.0.0.1:8000), chọn **Dùng thử 11 hồ sơ mẫu**, thay đổi số buổi nghỉ và quan sát ngày kết thúc. Bản này lưu dữ liệu trong trình duyệt. Có thể sao chép, dán từ Google Sheets, nhập CSV và xuất lịch `.ics`. Khi lịch thay đổi, cần xuất lại tệp.

### Bản máy tính và Google Sheets

```mermaid
flowchart TD
    A["Google Sheets của nhân sự"] <-->|onEdit| B["Apps Script và lõi tính"]
    B <-->|Đồng bộ hai chiều| C["Máy chủ Go trên máy tính"]
    C --> D["Giao diện máy tính"]
    C --> E["Điện thoại trong cùng mạng"]
    C --> F["Bản sao lưu cục bộ"]
```

Bản máy tính kiểm tra thay đổi khoảng **20 giây một lần** khi đang mở. Độ trễ thực tế phụ thuộc kết nối và thời gian xử lý. Đồng bộ hai chiều có thể chuyển cả thao tác xóa, vì vậy hãy thử trước với bản sao, dữ liệu mẫu và cấu hình riêng.

1. Làm theo [hướng dẫn cài đặt và sao lưu](docs/HUONG-DAN.md) trên bản sao của bảng tính.
2. Cài [Apps Script](apps-script/Code.gs), chạy hàm `caiDat` và cấu hình ứng dụng web theo quyền truy cập phù hợp.
3. Trong **Đồng bộ Google Sheet**, nhập đường dẫn triển khai cùng mã truy cập. Sửa một hồ sơ mẫu ở mỗi phía rồi kiểm tra lịch, số buổi và ngày kết thúc.

## Giới hạn và tài liệu

- Bản máy tính phục vụ mạng nội bộ, chưa có đăng nhập theo từng người. Không mở cổng ứng dụng ra Internet hoặc công khai dữ liệu nhân sự.
- Bản web dùng [cơ chế lưu riêng](web/boot.js). Nếu hai nơi cùng sửa một ô, giá trị ghi sau được giữ lại.
- Giao diện 2.0 đã có trên macOS. Bản Windows trong tài liệu vẫn sử dụng giao diện 1.14.
- [Báo cáo kiểm chứng](kiem-chung/KET-QUA.md) có thêm 6 ca tính tay, bảng đối chiếu từng cách tính tắt và các giả định về ngày nghỉ.

[Hướng dẫn sử dụng](docs/HUONG-DAN.md) · [Mã kiểm chứng](kiem-chung/) · [Tài liệu kỹ thuật của bản trước](https://github.com/giakhanh22102004abcd-cmyk/D-n-HR-Hoanh-/blob/5ffd35931f748595f1c2be519a29f9c43e0cb39d/README.md)

---

[Đặng Gia Khánh](https://giakhanh22102004abcd-cmyk.github.io/) · [Liên hệ](https://giakhanh22102004abcd-cmyk.github.io/#lien-he) · [GitHub](https://github.com/giakhanh22102004abcd-cmyk)
