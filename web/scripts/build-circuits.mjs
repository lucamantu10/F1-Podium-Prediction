// Turns the circuit outlines from https://github.com/bacinger/f1-circuits (MIT)
// into flat SVG paths the app can draw: `node scripts/build-circuits.mjs [file.geojson]`.
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson";
const W = 600;
const H = 360;
const PAD = 34;

const local = process.argv[2];
const geo = local ? JSON.parse(await readFile(local, "utf8")) : await (await fetch(SOURCE)).json();

const circuits = geo.features.map((f) => {
  const pts = f.geometry.coordinates;
  const lats = pts.map((p) => p[1]);
  const lngs = pts.map((p) => p[0]);
  const lat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const lng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  // Equirectangular projection around the circuit's own centre, north up.
  const k = Math.cos((lat * Math.PI) / 180);
  const xy = pts.map(([x, y]) => [(x - lng) * k, -(y - lat)]);
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const s = Math.min((W - 2 * PAD) / w, (H - 2 * PAD) / h);
  const ox = (W - w * s) / 2 - Math.min(...xs) * s;
  const oy = (H - h * s) / 2 - Math.min(...ys) * s;
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${(x * s + ox).toFixed(1)} ${(y * s + oy).toFixed(1)}`).join("") + "Z";
  return { id: f.properties.id, name: f.properties.Name, location: f.properties.Location, lat: +lat.toFixed(4), lng: +lng.toFixed(4), length: f.properties.length, d };
});

await writeFile(new URL("../public/circuits.json", import.meta.url), JSON.stringify(circuits));
console.log(`Wrote ${circuits.length} circuits`);
