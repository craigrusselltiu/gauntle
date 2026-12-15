"""Draws the 36 crafting ingredients as one sprite (docs/img/items.png), blocks in isometric view."""
import io, os, urllib.request
from PIL import Image, ImageEnhance

BASE = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/"
CACHE = "tools/cache/mc/"
PALETTE = "oak_planks oak_slab stick chest cobblestone stone obsidian glass sand iron_ingot iron_nugget gold_ingot gold_nugget copper_ingot diamond redstone redstone_torch torch coal quartz amethyst_shard ender_eye blaze_rod slime_ball gunpowder string feather flint leather white_wool paper book compass wheat sugar apple".split()
BLOCKS = {"oak_planks", "cobblestone", "stone", "obsidian", "glass", "sand", "white_wool", "oak_slab", "chest"}
TORCHES = {"redstone_torch", "torch"}
SIZE = 48

def tex(path):
    os.makedirs(CACHE, exist_ok=True)
    f = CACHE + path.replace("/", "_") + ".png"
    if not os.path.exists(f):
        open(f, "wb").write(urllib.request.urlopen(BASE + path + ".png").read())
    return Image.open(f).convert("RGBA")

def faces(name):
    if name == "chest":
        t = tex("entity/chest/normal")
        top = t.crop((28, 0, 42, 14))
        side = Image.new("RGBA", (14, 14))
        side.paste(t.crop((14, 14, 28, 19)).transpose(Image.ROTATE_180), (0, 0))
        side.paste(t.crop((14, 33, 28, 43)).transpose(Image.ROTATE_180), (0, 4))
        front = side.copy()
        front.paste((90, 90, 90, 255), (6, 3, 8, 7))
        return top.resize((16, 16), 0), side.resize((16, 16), 0), front.resize((16, 16), 0)
    t = tex("block/" + ("oak_planks" if name == "oak_slab" else name)).crop((0, 0, 16, 16))
    return t, t, t

def iso(name):
    s = 10  # oversample
    top, left, right = faces(name)
    k = 0.5 if name == "oak_slab" else 1
    W = 32 * s
    out = Image.new("RGBA", (W, W))
    cx, h, q = W / 2, 7.2 * s, 14 * s  # half width q, quarter height h
    side = 16 * s * k
    y0 = (W - (2 * h + 16 * s)) / 2 + (16 * s - side)
    def put(img, o, u, v, shade):
        # maps texture (0..16, 0..16) to o + u*x + v*y
        img = ImageEnhance.Brightness(img).enhance(shade)
        (a, b), (c, d) = u, v
        det = a * d - b * c
        inv = (d / det * 16, -c / det * 16, (-d * o[0] + c * o[1]) / det * 16, -b / det * 16, a / det * 16, (b * o[0] - a * o[1]) / det * 16)
        out.alpha_composite(img.transform((W, W), Image.AFFINE, inv, Image.NEAREST))
    if k < 1:
        left = left.crop((0, 8, 16, 16)).resize((16, 16), 0)
        right = left
    put(top, (cx, y0), (q, h), (-q, h), 1.0)
    put(left, (cx - q, y0 + h), (q, h), (0, side), 0.8)
    put(right, (cx, y0 + 2 * h), (q, -h), (0, side), 0.62)
    return out.resize((SIZE, SIZE), Image.LANCZOS)

sheet = Image.new("RGBA", (SIZE * 9, SIZE * 4))
for i, name in enumerate(PALETTE):
    if name in BLOCKS:
        img = iso(name)
    else:
        t = tex(("block/" if name in TORCHES else "item/") + {"compass": "compass_00"}.get(name, name)).crop((0, 0, 16, 16))
        img = t.resize((SIZE, SIZE), Image.NEAREST)
    sheet.paste(img, (i % 9 * SIZE, i // 9 * SIZE))
sheet.save("docs/img/items.png", optimize=True)
