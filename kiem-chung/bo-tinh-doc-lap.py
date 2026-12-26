# Bộ tính độc lập, viết lại từ quy tắc trong bài (mục 3.3), không dùng mã của ứng dụng:
#   - Buổi trong một ngày: 0 nếu là ngày lễ; nếu không, số buổi (sáng, chiều) đã đăng ký cho thứ đó.
#   - Diện Công ty: cần đủ = số buổi quy định + nghỉ - làm bù (không âm); ngày kết thúc là ngày đầu tiên
#     tổng số buổi tính từ ngày vào làm đạt mức cần đủ (cần đủ = 0 thì kết thúc ngay ngày vào làm).
#     Đã làm = số buổi theo lịch từ ngày vào làm tới hôm nay (hoặc ngày dừng nếu đã dừng) - nghỉ + làm bù,
#     giữ trong khoảng 0 .. số buổi quy định.
#   - Diện Trường: đủ N ngày; "ngày làm việc" = ngày có đăng ký buổi và không phải ngày lễ,
#     "ngày liên tục" = mọi ngày lịch. Đã làm đếm tới hôm nay, ngày dừng hoặc ngày kết thúc, cái nào sớm hơn.
# Dùng ngày kiểu datetime.date của Python (thứ tính bằng weekday(), thứ Hai = 0).
import json, sys, datetime as dt

D = dt.date.fromisoformat
GIOI_HAN = 4000

def buoi(grid, d, hol):
    if d in hol: return 0
    s, c = grid[d.weekday()]
    return int(bool(s)) + int(bool(c))

def ket_thuc_cong_ty(ob, grid, can, hol):
    if can <= 0: return ob
    tong, d = 0, ob
    for _ in range(GIOI_HAN):
        tong += buoi(grid, d, hol)
        if tong >= can: return d
        d += dt.timedelta(days=1)
    return None

def dem_buoi(grid, a, b, hol):
    t, d = 0, a
    while d <= b:
        t += buoi(grid, d, hol); d += dt.timedelta(days=1)
    return t

def dem_ngay_co_buoi(grid, a, b, hol):
    t, d = 0, a
    while d <= b:
        t += 1 if buoi(grid, d, hol) > 0 else 0; d += dt.timedelta(days=1)
    return t

def tinh(c, hol_chung):
    hol = set(hol_chung) | {D(x) for x in c["extraHolidays"]}
    ob, hom_nay, grid, quy_dinh = D(c["onboard"]), D(c["today"]), c["grid"], c["required"]
    dung = D(c["stopDate"]) if c.get("stopDate") else None
    if c["track"] == "Trường":
        n = c["schoolDays"]
        if c["schoolDayMode"] == "cal":
            kt = ob + dt.timedelta(days=n - 1)
        else:
            kt, dem, d = None, 0, ob
            for _ in range(GIOI_HAN):
                if buoi(grid, d, hol) > 0:
                    dem += 1
                    if dem >= n: kt = d; break
                d += dt.timedelta(days=1)
        if hom_nay < ob: da = 0
        else:
            moc = min([x for x in (hom_nay, dung, kt) if x])
            da = (moc - ob).days + 1 if c["schoolDayMode"] == "cal" else dem_ngay_co_buoi(grid, ob, moc, hol)
            da = max(0, min(n, da))
        return {"endDate": kt.isoformat() if kt else None, "done": da, "need": n}
    can = max(0, quy_dinh + c["absences"] - c["makeups"])
    kt = ket_thuc_cong_ty(ob, grid, can, hol)
    if hom_nay < ob: da = 0
    else:
        moc = dung if dung and dung < hom_nay else hom_nay
        da = max(0, min(quy_dinh, dem_buoi(grid, ob, moc, hol) - c["absences"] + c["makeups"]))
    return {"endDate": kt.isoformat() if kt else None, "done": da, "need": can}

if __name__ == "__main__":
    ca, ung_dung, hol_file, out = sys.argv[1:5]
    cases = json.load(open(ca, encoding="utf-8"))
    app = {r["id"]: r for r in json.load(open(ung_dung, encoding="utf-8"))}
    hol_chung = [D(x) for x in json.load(open(hol_file, encoding="utf-8"))]
    lech = {"endDate": [], "done": [], "need": []}
    for c in cases:
        a, b = tinh(c, hol_chung), app[c["id"]]
        for k in lech:
            if a[k] != b[k]:
                lech[k].append({"ca": c, "doc_lap": a[k], "ung_dung": b[k]})
    tong = len(cases)
    tom = {k: {"khop": tong - len(v), "tong": tong} for k, v in lech.items()}
    json.dump({"tom_tat": tom, "lech": {k: v[:20] for k, v in lech.items()}}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(tom, ensure_ascii=False))
    sys.exit(1 if any(lech.values()) else 0)
