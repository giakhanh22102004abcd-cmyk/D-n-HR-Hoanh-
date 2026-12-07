# Đo sai số của các cách tính tay nhanh so với cách đếm đúng quy định (dùng bộ tính độc lập bo-tinh-doc-lap.py).
# Không đo con người: đo xem MỖI cách tính tắt, nếu áp dụng, cho ra ngày kết thúc lệch bao nhiêu, trên mọi ngày vào làm
# thực tế (mọi ngày từ 05/01/2026 tới 30/04/2027 mà lịch đăng ký có buổi, không phải ngày lễ) và 6 kiểu lịch đăng ký.
# Đo thêm: nếu công ty không cho nghỉ 31/08/2026 (ngày hoán đổi chỉ áp dụng cho công chức), danh sách mặc định làm lệch bao nhiêu hồ sơ.
# Dùng: python -I cach-tinh-nhanh.py ngay-le-mac-dinh.json cach-tinh-nhanh.json
import importlib.util, json, math, sys, datetime as dt, os
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("doc_lap", os.path.join(os.path.dirname(os.path.abspath(__file__)), "bo-tinh-doc-lap.py"))
dl = importlib.util.module_from_spec(spec); spec.loader.exec_module(dl)

hol_file, out = sys.argv[1:3]
HOL = {dt.date.fromisoformat(x) for x in json.load(open(hol_file, encoding="utf-8"))}
TET = [(dt.date(2026, 2, 14), dt.date(2026, 2, 22)), (dt.date(2027, 2, 4), dt.date(2027, 2, 10))]
F, H = [1, 1], [1, 0]
LICH = {  # kiểu lịch đăng ký: thứ Hai .. Chủ nhật, [sáng, chiều]
    "Toàn thời gian (10 buổi/tuần)": [F, F, F, F, F, [0, 0], [0, 0]],
    "4 ngày cả ngày (8 buổi/tuần)": [F, F, F, F, [0, 0], [0, 0], [0, 0]],
    "T2, T4, T6 cả ngày (6 buổi/tuần)": [F, [0, 0], F, [0, 0], F, [0, 0], [0, 0]],
    "Sáng T2–T6 (5 buổi/tuần)": [H, H, H, H, H, [0, 0], [0, 0]],
    "T3, T5 cả ngày và sáng T7 (5 buổi/tuần)": [[0, 0], F, [0, 0], F, [0, 0], H, [0, 0]],
    "Chiều T2–T4 (3 buổi/tuần)": [[0, 1], [0, 1], [0, 1], [0, 0], [0, 0], [0, 0], [0, 0]],
}
CACH = {
    "quen_le": "Quên trừ ngày nghỉ lễ",
    "quen_nghi": "Quên cộng buổi nghỉ, trừ làm bù (3 nghỉ, 1 bù)",
    "theo_tuan": "Ước theo số tuần: vào làm + (cần ÷ buổi/tuần, làm tròn lên) tuần − 1 ngày",
    "tu_hom_sau": "Đếm từ ngày hôm sau ngày vào làm",
}

def tuan(ob, g, need):
    return ob + dt.timedelta(days=math.ceil(need / sum(a + b for a, b in g)) * 7 - 1)

ket = {k: {"tong": 0, "sai": 0, "som": 0, "lech": [], "tet_tong": 0, "tet_sai": 0, "khac_tong": 0, "khac_sai": 0, "theo_lich": {}} for k in CACH}
dn = {"tong": 0, "doi": 0, "lech": []}
d, het = dt.date(2026, 1, 5), dt.date(2027, 4, 30)
while d <= het:
    for ten, g in LICH.items():
        if d not in HOL and sum(g[d.weekday()]):
            for k in CACH:
                vang, bu = (3, 1) if k == "quen_nghi" else (0, 0)
                need = 88 + vang - bu
                dung = dl.ket_thuc_cong_ty(d, g, need, HOL)
                if k == "quen_le": tat = dl.ket_thuc_cong_ty(d, g, need, set())
                elif k == "quen_nghi": tat = dl.ket_thuc_cong_ty(d, g, 88, HOL)
                elif k == "theo_tuan": tat = tuan(d, g, need)
                else: tat = dl.ket_thuc_cong_ty(d + dt.timedelta(days=1), g, need, HOL)
                lech = (tat - dung).days
                r = ket[k]; r["tong"] += 1
                qua_tet = any(a <= dung and d <= b for a, b in TET)
                r["tet_tong" if qua_tet else "khac_tong"] += 1
                tl = r["theo_lich"].setdefault(ten, [0, 0]); tl[0] += 1
                if lech:
                    r["sai"] += 1; r["lech"].append(lech); tl[1] += 1
                    r["tet_sai" if qua_tet else "khac_sai"] += 1
                    if lech < 0: r["som"] += 1
            # Lịch doanh nghiệp: bỏ 31/08/2026 khỏi danh sách nghỉ
            a, b = dl.ket_thuc_cong_ty(d, g, 88, HOL), dl.ket_thuc_cong_ty(d, g, 88, HOL - {dt.date(2026, 8, 31)})
            dn["tong"] += 1
            if a != b: dn["doi"] += 1; dn["lech"].append((a - b).days)
    d += dt.timedelta(days=1)

res = {}
for k, r in ket.items():
    L = sorted(abs(x) for x in r["lech"])
    res[k] = {
        "cach": CACH[k], "so_ho_so": r["tong"],
        "ti_le_sai": round(100 * r["sai"] / r["tong"], 1),
        "ti_le_som": round(100 * r["som"] / r["tong"], 1),
        "lech_trung_vi_ngay": L[len(L) // 2] if L else 0, "lech_lon_nhat_ngay": L[-1] if L else 0,
        "qua_tet_ti_le_sai": round(100 * r["tet_sai"] / r["tet_tong"], 1) if r["tet_tong"] else None,
        "khong_qua_tet_ti_le_sai": round(100 * r["khac_sai"] / r["khac_tong"], 1) if r["khac_tong"] else None,
        "theo_lich_ti_le_sai": {t: round(100 * v[1] / v[0], 1) for t, v in r["theo_lich"].items()},
    }
res["bo_31_08_2026"] = {"cach": "Danh sách mặc định so với lịch doanh nghiệp không nghỉ 31/08/2026", "so_ho_so": dn["tong"],
    "ti_le_doi": round(100 * dn["doi"] / dn["tong"], 1), "lech_lon_nhat_ngay": max(dn["lech"]) if dn["lech"] else 0}
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for k, v in res.items():
    if k == "bo_31_08_2026":
        print(v["cach"], "|", v["so_ho_so"], "hồ sơ | đổi ngày kết thúc", v["ti_le_doi"], "% | lệch lớn nhất", v["lech_lon_nhat_ngay"], "ngày"); continue
    print(v["so_ho_so"], "hồ sơ |", v["cach"], "| sai", v["ti_le_sai"], "% | sớm", v["ti_le_som"], "% | lệch trung vị", v["lech_trung_vi_ngay"], "ngày, lớn nhất", v["lech_lon_nhat_ngay"],
          "| qua Tết sai", v["qua_tet_ti_le_sai"], "%, không qua Tết sai", v["khong_qua_tet_ti_le_sai"], "%")
