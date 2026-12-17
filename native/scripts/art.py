"""Draws the app icons and launch screens from the umpires logo. Run: python3 native/scripts/art.py"""
import glob, os
from PIL import Image
N = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
badge = Image.open(os.path.join(N, "scripts/badge.png")).convert("RGB")
ORANGE = badge.getpixel((5, 5))
logo = badge.crop((112, 140, 912, 824)).convert("RGBA")  # the badge on its own orange, so it sits flat on the background

def draw(w, h, width, bg=ORANGE, alpha=False):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0) if bg is None else bg + (255,))
    l = logo.resize((round(width), round(width * logo.height / logo.width)), Image.LANCZOS)
    im.alpha_composite(l, ((w - l.width) // 2, (h - l.height) // 2))
    return im if alpha else im.convert("RGB")

draw(1024, 1024, 790).save(f"{N}/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png")
for f in glob.glob(f"{N}/ios/App/App/Assets.xcassets/Splash.imageset/*.png"): draw(2732, 2732, 620).save(f)
res = f"{N}/android/app/src/main/res"
for f in glob.glob(f"{res}/mipmap-*/ic_launcher*.png"):
    s = Image.open(f).width
    if "foreground" in f: draw(s, s, s * 0.54, None, True).save(f)
    elif "round" in f:
        big = draw(s * 4, s * 4, s * 4 * 0.68, alpha=True); m = Image.new("L", big.size, 0)
        from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255); big.putalpha(m); big.resize((s, s), Image.LANCZOS).save(f)
    else: draw(s, s, s * 0.78).save(f)
for f in glob.glob(f"{res}/drawable*/splash.png"):
    w, h = Image.open(f).size; draw(w, h, min(w, h) * 0.5).save(f)
