import { motion, MotionGlobalConfig, useReducedMotion } from "framer-motion";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Btn, Panel, Segmented, Stripe } from "@/components/kit";
import { CIRCUIT_BOX, GENERIC_TRACK, useCircuitShape } from "@/lib/circuits";
import { simulateReplay, type ReplayLap } from "@/lib/replay";
import { applyGrid, paramsFor, type ModelFile, type RaceFile, type Scenario } from "@/lib/simulator";
import { livery } from "@/lib/teams";
import { cn } from "@/lib/utils";

/** Seconds per lap at 1×, and the lap time used to spread the field around the circuit. */
const SECONDS_PER_LAP = 0.55;
const SPREAD = 34;

/** Gaps to the leader that always grow down the order, so the tower reads like a real one. */
function orderedGaps(lap: ReplayLap) {
  const out = new Map<number, number | null>();
  let prev = -0.3;
  for (const id of lap.order) {
    const g = lap.gaps[id];
    if (g == null) out.set(id, null);
    else {
      prev = Math.max(prev + 0.3, g);
      out.set(id, prev);
    }
  }
  return out;
}

/** One simulated race, lap by lap: a timing tower and the cars circulating. */
export function RaceReplay({ model, race, scenario, order }: { model: ModelFile; race: RaceFile; scenario: Scenario; order: number[] }) {
  const reduce = useReducedMotion();
  const totalLaps = race.laps ?? 57;
  const [seed, setSeed] = useState(race.raceId);
  const replay = useMemo(
    () => simulateReplay(applyGrid(race.entries, order, model.features), paramsFor(model, race), model.features, totalLaps, { ...scenario, seed }),
    [model, race, order, scenario, seed, totalLaps],
  );
  const still = reduce || MotionGlobalConfig.skipAnimations;
  const [t, setT] = useState(still ? totalLaps : 0);
  const [playing, setPlaying] = useState(!still);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      setT((v) => {
        const next = Math.min(totalLaps, v + (dt * speed) / SECONDS_PER_LAP);
        if (next >= totalLaps) setPlaying(false);
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, totalLaps]);

  const restart = (newSeed?: number) => {
    if (newSeed != null) setSeed(newSeed);
    setT(0);
    setPlaying(true);
  };

  // The cars run on the circuit's real outline when we have it.
  const shape = useCircuitShape(race.circuit);
  const track = shape?.d ?? GENERIC_TRACK;
  const pathRef = useRef<SVGPathElement>(null);
  const [length, setLength] = useState(0);
  useLayoutEffect(() => setLength(pathRef.current?.getTotalLength() ?? 0), [track]);
  const line = length && pathRef.current ? pathRef.current.getPointAtLength(0) : null;

  const lap = Math.max(0, Math.min(totalLaps, Math.floor(t)));
  const now = replay.laps[lap];
  const next = replay.laps[Math.min(totalLaps, lap + 1)];
  const frac = t - lap;
  const gapsNow = orderedGaps(now);
  const gapsNext = orderedGaps(next);
  const cars = new Map(replay.cars.map((c) => [c.driverId, c]));
  const finished = t >= totalLaps;

  const dots = now.order.map((id, p) => {
    const a = gapsNow.get(id);
    if (a == null) return null;
    const b = gapsNext.get(id) ?? a;
    const gap = lap === 0 ? p * 0.4 * (1 - frac) + b * frac : a + (b - a) * frac;
    const along = (((t - gap / SPREAD) % 1) + 1) % 1;
    const pt = length && pathRef.current ? pathRef.current.getPointAtLength(along * length) : { x: 0, y: 0 };
    return { id, p, x: pt.x, y: pt.y };
  });

  return (
    <Panel
      title="Race replay"
      hint={`One of the 10,000 simulated races${shape ? `, on the real layout of ${shape.name}` : ""}. The result follows the prediction's odds; the laps in between are an illustration.`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            id="replay-speed"
            label="Playback speed"
            value={speed}
            onChange={setSpeed}
            options={[
              { value: 1, label: "1×" },
              { value: 2, label: "2×" },
              { value: 4, label: "4×" },
            ]}
          />
          <Btn variant="ghost" className="h-10 px-5 text-[14px]" onClick={() => (finished ? restart() : setPlaying((v) => !v))}>
            {finished ? "Watch again" : playing ? "Pause" : "Play"}
          </Btn>
          <Btn className="h-10 px-5 text-[14px]" onClick={() => restart(Math.floor(Math.random() * 1_000_000))}>
            Run another race
          </Btn>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <div className="flex items-end justify-between gap-4">
            <p className="display stat text-[clamp(40px,5vw,72px)]">
              {lap}
              <span className="text-[0.45em] text-dim"> / {totalLaps}</span>
            </p>
            <p className="pb-2 text-[13px] text-muted-foreground">{finished ? "Chequered flag" : lap === 0 ? "Lights out" : "Lap"}</p>
          </div>
          <svg viewBox={CIRCUIT_BOX} className="mt-2 w-full" role="img" aria-label={`Cars on ${shape?.name ?? "the track"}, lap ${lap} of ${totalLaps}`}>
            <path d={track} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="16" strokeLinejoin="round" />
            <path ref={pathRef} d={track} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="2 7" />
            {line && <circle cx={line.x} cy={line.y} r="10" fill="none" stroke="var(--signal)" strokeWidth="2.5" />}
            {length > 0 &&
              dots
                .filter((d): d is NonNullable<typeof d> => d != null)
                .reverse()
                .map((d) => {
                  const c = cars.get(d.id)!;
                  return (
                    <g key={d.id} transform={`translate(${d.x} ${d.y})`}>
                      <circle r={d.p === 0 ? 7 : 5.5} fill={livery(c.team).primary} stroke="var(--background)" strokeWidth="2" />
                      {d.p < 3 && (
                        <text y="-12" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--foreground)" className="stat">
                          {c.code}
                        </text>
                      )}
                    </g>
                  );
                })}
          </svg>
          <label className="mt-2 block">
            <span className="sr-only">Lap</span>
            <input
              type="range"
              className="track"
              min={0}
              max={totalLaps}
              step={1}
              value={lap}
              onChange={(e) => {
                setPlaying(false);
                setT(Number(e.target.value));
              }}
              aria-valuetext={`Lap ${lap} of ${totalLaps}`}
              style={{ background: `linear-gradient(90deg, var(--signal) ${(t / totalLaps) * 100}%, rgba(255,255,255,0.1) ${(t / totalLaps) * 100}%)` }}
            />
          </label>
        </div>

        <ol className="grid content-start gap-1 text-[13px]" aria-label="Running order">
          {now.order.map((id, p) => {
            const c = cars.get(id)!;
            const gap = gapsNow.get(id) ?? null;
            const out = gap == null;
            const moved = c.grid - (p + 1);
            return (
              <motion.li
                key={id}
                layout={!still}
                transition={{ type: "spring", duration: 0.45, bounce: 0.1 }}
                className={cn("grid grid-cols-[1.75rem_auto_2.75rem_1fr_auto] items-center gap-2 rounded-lg px-2 py-1", p < 3 && !out && "bg-white/[0.05]", out && "opacity-40")}
              >
                <span className="stat text-muted-foreground">{out ? "–" : p + 1}</span>
                <Stripe team={c.team} className="h-4" />
                <span className="stat font-semibold">{c.code}</span>
                <span className="stat text-[11px] text-dim">{out || lap === 0 || moved === 0 ? "" : moved > 0 ? `▲ ${moved}` : `▼ ${-moved}`}</span>
                <span className="stat text-right text-muted-foreground">{out ? "Out" : p === 0 ? "Leader" : lap === 0 ? "" : `+${gap.toFixed(1)}s`}</span>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </Panel>
  );
}
