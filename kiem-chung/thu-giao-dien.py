"""Mở bản web bằng trình duyệt thật rồi thao tác như nhân sự: nhập bảng, đối chiếu, thêm buổi nghỉ, xem trên điện thoại.

    python -m pip install playwright
    python kiem-chung/thu-giao-dien.py          (cần Google Chrome đã cài; thêm --anh THUMUC để lưu ảnh)

Đồng hồ của trang được đặt cố định ở 27/12/2026 nên kết quả không đổi theo ngày chạy. Dữ liệu đều là giả lập.
"""
import argparse
import http.server
import sys
import threading
from functools import partial
from pathlib import Path

from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[1] / 'web'
PAGES = ('dashboard', 'interns', 'notifications', 'holidays', 'sync', 'doi-chieu', 'settings')
TABLE = '''Họ và tên\tNgày onboard\tLịch đăng ký\tSố buổi nghỉ\tNgày kết thúc dự kiến
Lan Demo\t07/12/2026\tSáng T2-T6\t0\t12/02/2027
Khoa Demo\t07/12/2026\tT2 → T6\t0\t12/02/2027
Nhi Demo\t07/12/2026\tThứ 2, 4, 6\t2 buổi (3/12, 5/12)\t01/03/2027
Tín <b>Demo</b>\t07/12/2026\tFull-time\t0\t12/02/2027
'''
# Google Sheet làm mất số 0 đầu; cột email ghi "chưa có" hoặc email chung của trường
PEOPLE = '''Họ và tên\tSố điện thoại\tEmail\tNgày onboard\tLịch đăng ký
An Demo\t901000001\tchưa có\t07/12/2026\tT2-T6
Bình Demo\t901000002\tchưa có\t07/12/2026\tT2-T6
Chi Demo\t901000003\tdaotao@truong.example\t07/12/2026\tT2-T6
Dũng Demo\t901000004\tdaotao@truong.example\t07/12/2026\tT2-T6
'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--anh', type=Path, help='thư mục lưu ảnh chụp màn hình')
    args = parser.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    if args.anh:
        args.anh.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(WEB)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    home, problems, checks = f'http://127.0.0.1:{server.server_port}/', [], 0

    def expect(ok, what):
        nonlocal checks
        checks += 1
        print(('ĐẠT  ' if ok else 'HỎNG ') + what)
        if not ok:
            problems.append(what)

    with sync_playwright() as player:
        browser = player.chromium.launch(channel='chrome')

        def open_app(width, height):
            context = browser.new_context(viewport={'width': width, 'height': height}, locale='vi-VN', timezone_id='Asia/Ho_Chi_Minh',
                                          service_workers='block')
            page = context.new_page()
            page.clock.set_fixed_time('2026-12-27T09:00:00+07:00')
            page.on('pageerror', lambda error: problems.append(f'lỗi mã trên trang: {error}'))
            page.on('console', lambda line: problems.append(f'lỗi trong bảng điều khiển: {line.text}') if line.type == 'error' else None)
            page.goto(home)
            return page

        for name, width, height in (('máy tính', 1366, 860), ('điện thoại', 375, 760)):
            page = open_app(width, height)
            page.click('[data-act=load-sample]')
            for tab in PAGES:
                page.goto(f'{home}#/{tab}')
                page.wait_for_timeout(250)
                fits = page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                expect(fits and len(page.inner_text('body')) > 300, f'{name}: trang {tab} hiện đủ, không tràn ngang')
                if args.anh:
                    page.screenshot(path=str(args.anh / f'{width}-{tab}.png'))
            page.context.close()

        page = open_app(1366, 860)
        page.click('[data-act=import-csv]')
        page.fill('#csv-paste', TABLE)
        preview = page.inner_text('#csv-preview')
        expect('Tìm thấy 4 hồ sơ' in preview, 'nhập bảng: nhận ra bốn người')
        expect('1 người có lịch chưa đọc được' in preview and 'Tín <b>Demo</b> (“Full-time”)' in preview, 'nhập bảng: nói rõ lịch nào chưa đọc được')
        page.click('[data-yes]')
        page.wait_for_timeout(300)
        rows = page.inner_text('body')
        for person, day in (('Lan Demo', '15/04/2027'), ('Khoa Demo', '12/02/2027'), ('Nhi Demo', '29/03/2027')):
            line = rows[rows.index(person):][:160]
            expect(day in line, f'{person} kết thúc {day}')
        expect('Thiếu dữ liệu' in rows[rows.index('Tín <b>Demo</b>'):][:120], 'người có lịch chưa rõ hiện "Thiếu dữ liệu"')

        page.click('text=Khoa Demo')
        page.wait_for_timeout(300)
        page.click('[data-act=step][data-f=absences][data-d="1"]')
        page.wait_for_timeout(300)
        expect('15/02/2027' in page.inner_text('body'), 'thêm một buổi nghỉ thì ngày kết thúc lùi từ 12/02 sang 15/02/2027')

        page.goto(f'{home}#/doi-chieu')
        page.fill('textarea', TABLE)
        page.get_by_role('button', name='Đối chiếu', exact=True).click()
        page.wait_for_timeout(300)
        result = page.inner_text('body')
        expect('Sớm hơn 62 ngày' in result and 'Chưa đọc được lịch “Full-time”' in result, 'đối chiếu: chỉ ra dòng ghi sớm và dòng chưa đọc được')
        if args.anh:
            page.screenshot(path=str(args.anh / 'doi-chieu.png'), full_page=True)

        page = open_app(1366, 860)
        names = "() => JSON.parse(localStorage.getItem('tts-manager-v1')).interns.map((x) => x.name).sort().join()"
        for again in (False, True):
            page.goto(f'{home}#/interns')
            page.wait_for_timeout(300)
            page.click('[data-act=import-csv]')
            page.fill('#csv-paste', PEOPLE + ('Hà Demo\t901000001\t\t14/12/2026\tSáng T2-T6\n' if again else ''))
            preview = page.inner_text('#csv-preview')
            if again:
                expect('1 mới (Hà Demo), 4 trùng với hồ sơ đã có' in preview, 'nhập lần hai: nhận ra bốn người cũ, nêu tên người mới')
                expect('Hà Demo (giống An Demo)' in preview, 'nhập lần hai: báo người cùng số điện thoại nhưng khác tên')
                if args.anh:
                    page.screenshot(path=str(args.anh / 'nhap-lan-hai.png'))
            page.click('[data-yes]')
            page.wait_for_timeout(600)
            expect(page.evaluate(names) == 'An Demo,Bình Demo,Chi Demo,Dũng Demo' + (',Hà Demo' if again else ''), f'nhập lần {2 if again else 1}: đủ người, không ai bị ghi đè hay nhân đôi')
        browser.close()
    server.shutdown()
    print(f'{checks} phép thử, {len(problems)} chỗ hỏng')
    for problem in problems:
        print('  -', problem)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
