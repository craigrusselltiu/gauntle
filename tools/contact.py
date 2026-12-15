"""Contact sheets of candidate screenshots, for checking by eye: python tools/contact.py games|shows OUTDIR"""
import io, json, sys, random, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
kind, out = sys.argv[1:3]
data = json.load(open(f"tools/cache/{kind}.json", encoding="utf8"))
names = [l.split(" | ")[0].strip() for l in open(f"tools/src/{kind}.txt", encoding="utf8") if l.strip()]
N = 8
def pick(name):
    d = data[name]
    if kind == "games":
        return [(i, s.replace("1920x1080", "600x338")) for i, s in enumerate(d["shots"][:N])]
    eps = d["eps"]
    random.seed(name)
    idx = sorted(random.sample(range(len(eps)), min(N, len(eps))))
    return [(i, eps[i][2].replace("original_untouched", "medium_landscape")) for i in idx]
def load(u):
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
        return Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=30).read())).convert("RGB").resize((190, 107))
    except Exception:
        return Image.new("RGB", (190, 107), "red")
rows = [(n, pick(n)) for n in names]
with ThreadPoolExecutor(16) as ex:
    imgs = list(ex.map(load, [u for _, p in rows for _, u in p]))
k = 0
for s in range(0, len(rows), 13):
    part = rows[s:s + 13]
    sheet = Image.new("RGB", (190 * N, 121 * len(part)), "white")
    d = ImageDraw.Draw(sheet)
    for r, (n, p) in enumerate(part):
        d.text((2, r * 121 + 1), n, fill="black")
        for c, (i, _) in enumerate(p):
            sheet.paste(imgs[k], (c * 190, r * 121 + 13)); k += 1
            d.text((c * 190 + 150, r * 121 + 1), f"#{i}", fill="blue")
    sheet.save(f"{out}/{kind}{s // 13}.jpg", quality=80)
print(len(rows))
