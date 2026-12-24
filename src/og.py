"""OG image + touch icon for The Organ."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("ORGAN_OUT", ".")
F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", s)
B, M = "bowlby-one-latin-400-normal", "spline-sans-mono-latin-700-normal"
im = Image.new("RGB", (2400, 1260), "#0b4a34"); d = ImageDraw.Draw(im)
d.text((90, 60), "THE", font=F(B, 150), fill="#fff")
n = sys.argv[1] if len(sys.argv) > 1 else ""
d.text((2310, 130), "organ.cold.fyi" + (f"  {n} sources" if n else ""), font=F(M, 54), fill="#ffd21f", anchor="ra")
for i, c in enumerate("ORGAN"):
    x = 90 + i * 448
    d.rectangle([x, 280, x + 424, 800], fill="#06281c", outline="#2c7a5b", width=6)
    d.text((x + 212, 545), c, font=F(B, 400), fill="#fff", anchor="mm")
d.rectangle([0, 860, 2400, 1260], fill="#1a0a06")
w = 2400 / 14
for i in range(14):
    d.rectangle([i * w + 5, 860, (i + 1) * w - 5, 1250], fill="#ffd21f" if i in (4,) else "#fff")
for i in range(1, 14):
    if i % 7 not in (0, 3):
        d.rectangle([i * w - 52, 860, i * w + 52, 1080], fill="#d81f2a" if i == 8 else "#16181b")
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), "#0b4a34"); k = ImageDraw.Draw(ic)
for i in range(3): k.rectangle([75 + i * 195, 130, 255 + i * 195, 590], fill="#fff")
for i in (0, 1): k.rectangle([200 + i * 195, 130, 325 + i * 195, 400], fill="#d81f2a")
ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
