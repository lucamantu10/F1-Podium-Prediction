# Credits for bundled assets

## 3D car

`f1-2026.glb` is made from **"F1 2026 concept (polygon model)" by Qvist_Designs**
(https://sketchfab.com/3d-models/f1-2026-concept-polygon-model-ea3bde709b1e4dc9b0ec8557d106ed42),
licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

Changes: the web-ready file (split into parts, decimated, meshopt-compressed) comes from the
MIT-licensed project https://github.com/BadCodesGG/interactive-f1. Lights Out repaints it at runtime
in a plain team colour and adds its own lettering (car number, driver code, team name). It carries no
team or sponsor artwork.

## Background photograph

`../img/track-night.jpg` is **"Yas Marina circuit by night" by JiteshJagadish**
(https://commons.wikimedia.org/wiki/File:Yas_Marina_circuit_by_night.jpg),
licensed under [Creative Commons Attribution 2.0](https://creativecommons.org/licenses/by/2.0).
Changes: resized; shown darkened, desaturated and blurred.

## Circuit outlines

`../circuits.json` is derived from https://github.com/bacinger/f1-circuits (MIT licence):
each GeoJSON outline is projected to a flat SVG path.

## Circuit photos

`../img/circuits/*.webp` are photographs from Wikimedia Commons, each under the licence listed with
its author in `../circuit-photos.json` (CC BY, CC BY-SA or public domain). Changes: resized and
recompressed; shown darkened and blurred. The page footer credits the photo shown on each race page.

## Flags

`../flags/*.svg` come from https://github.com/lipis/flag-icons (MIT licence).

## Team cars

`cars/*.glb` are the 2026 cars by **Dave Love (Tyler_Dave)** on Sketchfab, each under
[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/):
[Red Bull RB22](https://sketchfab.com/3d-models/0a3d24a58e0549d591a5a48c22eec383),
[Mercedes W17](https://sketchfab.com/3d-models/b806f1e70aa343219e7158169549b97b),
[Ferrari SF-26](https://sketchfab.com/3d-models/e5ca6cecdc42449283f4bed27360f2a7),
[McLaren MCL40](https://sketchfab.com/3d-models/96214ad5624f42a0861f77008f8d29e7),
[Aston Martin AMR26](https://sketchfab.com/3d-models/a50d1c7bc086455c9412470d93fc3fc7),
[Williams FW48](https://sketchfab.com/3d-models/4efa51e6d64a4192a83418f1b715c671),
[Haas VF-26](https://sketchfab.com/3d-models/1f41e03886724bc6acd16c92402989bc),
[Audi R26](https://sketchfab.com/3d-models/32bf228264b047669b100b0f1b8769ac),
[Cadillac MAC-26](https://sketchfab.com/3d-models/95bcd37aa7c649779efc33b90b6c023e).
Changes: textures resized to 2048 px WebP, geometry meshopt-compressed (scripts/glb_textures.py, gltf-transform).
The liveries show team and sponsor marks, which belong to their owners.

## Helmet

`helmet.glb` is **"F1 helmet" by SABLE (huzaifainnovator)**
(https://sketchfab.com/3d-models/f1-helmet-6f8b2128689f4dbfaed289eb5dd4b911), CC BY 4.0.
Changes: compressed; its original artwork is replaced at runtime by our own design in team colours.
