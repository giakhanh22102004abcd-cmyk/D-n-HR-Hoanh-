# Sinh các ca thử ngẫu nhiên cho việc kiểm chứng lõi tính (cố định seed để chạy lại ra đúng bộ ca).
# Dùng: python -I tao-ca.py <số ca> <tệp ra .json>
import json, random, sys, datetime as dt

n = int(sys.argv[1]); out = sys.argv[2]
rnd = random.Random(20261207)
D0 = dt.date(2025, 12, 1)

def day(k): return (D0 + dt.timedelta(days=k)).isoformat()

cases = []
for i in range(n):
    p = rnd.choice([0.15, 0.3, 0.5, 0.7, 0.9])
    grid = [[rnd.random() < p * (0.35 if d >= 5 else 1), rnd.random() < p * (0.35 if d >= 5 else 1)] for d in range(7)]
    if not any(a or b for a, b in grid):
        grid[rnd.randrange(5)][rnd.randrange(2)] = True
    ob = rnd.randrange(0, 700)
    c = {
        "id": i,
        "onboard": day(ob),
        "grid": grid,
        "absences": rnd.choice([0, 0, 0, 1, 2, 3, 5, 8, 12]),
        "makeups": rnd.choice([0, 0, 0, 1, 2, 4, 10]),
        "required": rnd.choice([88, 88, 88, 88, 60, 120, 1]),
        "today": day(ob + rnd.randrange(-40, 420)),
        "track": "Trường" if rnd.random() < 0.25 else "Công ty",
        "extraHolidays": [day(ob + rnd.randrange(0, 200)) for _ in range(rnd.choice([0, 0, 0, 1, 3]))],
    }
    if c["track"] == "Trường":
        c["schoolDays"] = rnd.choice([10, 30, 45, 60, 90, 120])
        c["schoolDayMode"] = rnd.choice(["work", "cal"])
    if rnd.random() < 0.15:
        c["stopDate"] = day(ob + rnd.randrange(0, 300))
    cases.append(c)
json.dump(cases, open(out, "w", encoding="utf-8"), ensure_ascii=False)
print(len(cases), "ca ->", out)
