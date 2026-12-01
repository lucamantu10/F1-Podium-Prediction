import { useQuery } from "@tanstack/react-query";
import type { Circuit } from "./simulator";

/** A circuit outline as an SVG path inside a 600 × 360 box (see scripts/build-circuits.mjs). */
export type CircuitShape = { id: string; name: string; location: string; lat: number; lng: number; length: number; d: string };

export const CIRCUIT_BOX = "0 0 600 360";

/** Used when a circuit has no outline: a made-up layout, clearly not a real track. */
export const GENERIC_TRACK =
  "M 90 250 C 60 180 80 90 170 70 L 330 50 C 400 40 430 90 400 130 C 370 170 420 200 470 170 C 540 130 580 190 540 250 C 510 300 430 310 350 300 L 180 310 C 130 310 105 290 90 250 Z";

/** The outline whose centre is closest to the race's coordinates, if it is within a few kilometres. */
export function matchCircuit(shapes: CircuitShape[], circuit: Circuit | null | undefined) {
  if (circuit?.lat == null || circuit.lng == null) return null;
  let best: CircuitShape | null = null;
  let bestD = 0.06;
  for (const s of shapes) {
    const d = Math.hypot(s.lat - circuit.lat, (s.lng - circuit.lng) * Math.cos((circuit.lat * Math.PI) / 180));
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function useCircuitShape(circuit: Circuit | null | undefined) {
  const q = useQuery({
    queryKey: ["circuits"],
    queryFn: async () => {
      const res = await fetch("/circuits.json");
      if (!res.ok) throw new Error(`Could not load circuit outlines (${res.status})`);
      return res.json() as Promise<CircuitShape[]>;
    },
    staleTime: Infinity,
  });
  return q.data ? matchCircuit(q.data, circuit) : null;
}
