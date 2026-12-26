"""Chạy mọi phép kiểm chứng của lõi tính, trên cả ba bản đang dùng. Có một chỗ lệch là trả về lỗi.

    python kiem-chung/chay-het.py
"""
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CORES = ('../web/engine.js', '../apps-script/Code.gs', '../web/Code.gs.txt')


def run(title, *command):
    result = subprocess.run([str(part) for part in command], cwd=HERE, capture_output=True, text=True, encoding='utf-8')
    print(('ĐẠT  ' if result.returncode == 0 else 'HỎNG ') + title, flush=True)
    if result.returncode:
        print(result.stdout[-3000:], result.stderr[-3000:], sep='\n')
    return result.returncode == 0


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    passed = []
    with tempfile.TemporaryDirectory() as folder:
        cases, answers, report = (Path(folder) / name for name in ('ca.json', 'ung-dung.json', 'ket-qua.json'))
        passed.append(run('Sinh 20.000 ca mô phỏng', sys.executable, '-I', 'tao-ca.py', 20000, cases))
        for core in CORES:
            name = core.removeprefix('../')
            passed.append(run(f'{name}: chạy lõi tính', 'node', 'chay-loi-tinh.js', cases, answers, core))
            passed.append(run(f'{name}: khớp bộ tính viết riêng bằng Python, 20.000 ca', sys.executable, '-I', 'bo-tinh-doc-lap.py',
                              cases, answers, 'ngay-le-mac-dinh.json', report))
            passed.append(run(f'{name}: đọc đúng lịch viết tay', 'node', 'doc-lich.js', core))
    passed.append(run('Sáu ca có lời giải tay', 'node', 'ca-tinh-tay.js'))
    passed.append(run('Số buổi viết tay, và ba bản khớp nhau', 'node', 'ca-o-viet-tay.js'))
    passed.append(run('Nhập danh sách nhiều lần và ghép tab master: không mất người, không ghép nhầm', 'node', 'nhap-bang.js'))
    print(f'{sum(passed)}/{len(passed)} phép kiểm chứng đạt')
    return 0 if all(passed) else 1


if __name__ == '__main__':
    sys.exit(main())
