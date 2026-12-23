"""Turns frames from film.mjs into a looping WebP: python3 scripts/film.py <frames> <out.webp> [width] [quality]. Needs Pillow."""
import sys, glob, os
from PIL import Image
src, out = sys.argv[1:3]; width = int(sys.argv[3]) if len(sys.argv) > 3 else 1200; quality = int(sys.argv[4]) if len(sys.argv) > 4 else 55; extra = 6
files = sorted(glob.glob(f'{src}/*.png'))
def load(p):
    im = Image.open(p).convert('RGB'); return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
frames = [load(p) for p in files]; tail = frames[-extra:]; frames = frames[:-extra]
for i, t in enumerate(tail): frames[i] = Image.blend(t, frames[i], (i + 1) / (extra + 1))
frames[0].save(out, save_all=True, append_images=frames[1:], duration=67, loop=0, quality=quality, method=4)
print(out, len(frames), 'frames', round(os.path.getsize(out) / 1e6, 2), 'MB')
