"""Shrink the textures inside a .glb: every image becomes WebP, at most MAX px on a side.

    python scripts/glb_textures.py in.glb out.glb [max_px]

gltf-transform then compresses the geometry (see scripts/build-cars.mjs). This step is
in Python because the image library gltf-transform relies on is unreliable on Windows.
"""

import io
import json
import struct
import sys

from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
MAX = int(sys.argv[3]) if len(sys.argv) > 3 else 2048

raw = open(src, "rb").read()
json_len = struct.unpack("<I", raw[12:16])[0]
gltf = json.loads(raw[20 : 20 + json_len])
bin_start = 20 + json_len + 8
binary = raw[bin_start : bin_start + struct.unpack("<I", raw[20 + json_len : 24 + json_len])[0]]

views = gltf["bufferViews"]
chunks = [binary[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]] for v in views]
for image in gltf.get("images", []):
    if "bufferView" not in image:
        continue
    im = Image.open(io.BytesIO(chunks[image["bufferView"]]))
    im.load()
    has_alpha = im.mode in ("RGBA", "LA", "P") and "A" in im.convert("RGBA").getbands()
    im = im.convert("RGBA" if has_alpha else "RGB")
    im.thumbnail((MAX, MAX), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "WEBP", quality=82, method=5)
    chunks[image["bufferView"]] = out.getvalue()
    image["mimeType"] = "image/webp"

# Lay the buffer views out again, 4-byte aligned.
blob = bytearray()
for view, chunk in zip(views, chunks):
    blob += b"\0" * (-len(blob) % 4)
    view["byteOffset"] = len(blob)
    view["byteLength"] = len(chunk)
    blob += chunk
blob += b"\0" * (-len(blob) % 4)
gltf["buffers"] = [{"byteLength": len(blob)}]
for ext in ("extensionsUsed", "extensionsRequired"):
    if ext == "extensionsUsed" or gltf.get(ext):
        gltf[ext] = sorted(set(gltf.get(ext, [])) | {"EXT_texture_webp"}) if ext == "extensionsUsed" else gltf[ext]
for tex in gltf.get("textures", []):
    if "source" in tex:
        tex.setdefault("extensions", {})["EXT_texture_webp"] = {"source": tex["source"]}

head = json.dumps(gltf, separators=(",", ":")).encode()
head += b" " * (-len(head) % 4)
total = 12 + 8 + len(head) + 8 + len(blob)
with open(dst, "wb") as f:
    f.write(struct.pack("<4sII", b"glTF", 2, total))
    f.write(struct.pack("<I4s", len(head), b"JSON") + head)
    f.write(struct.pack("<I4s", len(blob), b"BIN\0") + bytes(blob))
print(f"{src} -> {dst}: {len(raw) // 1024} KB -> {total // 1024} KB")
