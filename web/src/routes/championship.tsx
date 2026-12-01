import { createFileRoute, Link } from "@tanstack/react-router";
import { useDeferredValue, useMemo, useState } from "react";
import {
  LoadState,
  Meter,
  Page,
  Panel,
  Reveal,
  Segmented,
  StatChip,
  StatusPill,
  Stripe,
  Title,
} from "@/components/kit";
import { Conditions, DEFAULT_SCENARIO } from "@/components/predict/Conditions";
import { fmtDate, pct, useData, type FullModel } from "@/lib/data";
import {
  simulateChampionship,
  type DriverOdds,
  type Standing,
  type TeamStanding,
} from "@/lib/season";
import {
  paramsFor,
  type Circuit,
  type RaceFile,
  type Scenario,
} from "@/lib/simulator";
import { livery } from "@/lib/teams";

export const Route = createFileRoute("/championship")({
  head: () => ({
    meta: [
      { title: "Championship simulator — Lights Out" },
      {
        name: "description",
        content:
          "Play out the rest of the Formula 1 season 10,000 times: title odds, final positions and projected points.",
      },
    ],
  }),
  component: Championship,
});

type ChampionshipFile = {
  year: number;
  afterRound: number;
  entryListRace: string;
  pointsSystem: number[];
  remaining: { round: number; name: string; date: string; circuit: Circuit }[];
  drivers: (Standing & { position: number; wins: number })[];
  teams: (TeamStanding & { position: number })[];
};

/** Sequential scale, one hue: more likely = brighter. */
const heat = (p: number) =>
  `rgba(244,244,245,${p < 0.005 ? 0 : 0.06 + Math.min(1, p) * 0.94})`;

function PositionGrid({
  drivers,
  places,
}: {
  drivers: DriverOdds[];
  places: number;
}) {
  const [hover, setHover] = useState<{ d: DriverOdds; p: number } | null>(null);
  return (
    <div>
      <div className="overflow-x-auto" onMouseLeave={() => setHover(null)}>
        <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-[12px]">
          <thead>
            <tr className="text-muted-foreground">
              <th className="w-40 text-left font-normal">Final position</th>
              {Array.from({ length: places }, (_, p) => (
                <th key={p} className="stat w-[6.5%] pb-1 font-normal">
                  P{p + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.driverId}>
                <th scope="row" className="text-left font-normal">
                  <Link
                    to="/drivers/$id"
                    params={{ id: String(d.driverId) }}
                    className="flex items-center gap-2 py-1 text-[14px] hover:underline"
                  >
                    <Stripe team={d.team} className="h-4" />
                    <span className="stat w-9">{d.code}</span>
                    <span className="stat text-dim">{d.points}</span>
                  </Link>
                </th>
                {Array.from({ length: places }, (_, p) => {
                  const v = d.positions[p] ?? 0;
                  return (
                    <td
                      key={p}
                      onMouseEnter={() => setHover({ d, p })}
                      className="stat h-9 rounded-md text-center"
                      style={{
                        background: heat(v),
                        color: v > 0.5 ? "#0a0a0b" : "var(--foreground)",
                      }}
                    >
                      {v >= 0.005 ? Math.round(v * 100) : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p
        className="mt-3 min-h-5 text-[13px] text-muted-foreground"
        aria-live="polite"
      >
        {hover
          ? `${hover.d.name} finishes the season P${hover.p + 1} in ${pct(hover.d.positions[hover.p] ?? 0, 1)} of simulations.`
          : "Numbers are percentages. Hover a cell for the exact figure."}
      </p>
    </div>
  );
}

function Championship() {
  const champ = useData<ChampionshipFile>("championship.json");
  const mdl = useData<FullModel>("model.json");
  const c = champ.data;
  const raceQ = useData<RaceFile>(c ? `races/${c.entryListRace}.json` : null);
  const [scenario, setScenario] = useState<Scenario>(DEFAULT_SCENARIO);
  const [table, setTable] = useState<"drivers" | "teams">("drivers");
  const live = useDeferredValue(scenario);
  const model = mdl.data;
  const race = raceQ.data;

  const result = useMemo(() => {
    if (!c || !model || !race || c.remaining.length === 0) return null;
    return simulateChampionship(
      {
        entries: race.entries,
        params: paramsFor(model, race),
        features: model.features,
        drivers: c.drivers,
        teams: c.teams,
        rounds: c.remaining.length,
        pointsSystem: c.pointsSystem,
      },
      { ...live, seed: c.year },
    );
  }, [c, model, race, live]);

  const err = champ.error || mdl.error || raceQ.error;
  if (err || !c || !model || !race)
    return (
      <Page>
        <LoadState
          error={err}
          onRetry={() => (champ.refetch(), mdl.refetch(), raceQ.refetch())}
          rows={6}
        />
      </Page>
    );

  const leader = c.drivers[0];
  const second = c.drivers[1];
  const left = c.remaining.length * c.pointsSystem[0];
  const secured = leader && second && leader.points - second.points > left;
  const top = result?.drivers.slice(0, 10) ?? [];
  const byPoints = result
    ? [...result.drivers]
        .sort((a, b) => b.expectedPoints - a.expectedPoints)
        .slice(0, 10)
    : [];
  const maxPts = Math.max(1, ...byPoints.map((d) => d.range[1]));
  const changed =
    scenario.chaos !== 1 ||
    !!scenario.reliability ||
    !!scenario.retired?.length;

  return (
    <Page accent={livery(leader?.team).primary}>
      <Reveal>
        <p className="text-[14px] text-muted-foreground">
          {c.year} season after round {c.afterRound}
        </p>
        <Title className="mt-3 text-[clamp(44px,7vw,112px)]">
          {secured
            ? "The title is settled.\nThe rest is not."
            : "Who takes the title?"}
        </Title>
        <p className="mt-6 max-w-[62ch] text-[17px] text-muted-foreground">
          {c.remaining.length === 0
            ? "The season is complete."
            : `The last ${c.remaining.length} ${c.remaining.length === 1 ? "race is" : "races are"} played out 10,000 times with today's field. Change the conditions, or retire a driver for the rest of the season, and the table recalculates.`}
        </p>
      </Reveal>

      <div className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <StatChip
          value={leader ? `${leader.code} ${leader.points}` : "–"}
          label="championship leader"
        />
        <StatChip
          value={leader && second ? `+${leader.points - second.points}` : "–"}
          label={`gap to ${second?.code ?? "second"}`}
        />
        <StatChip value={left} label="points still to win" />
        <StatChip
          value={c.remaining.length}
          label={
            c.remaining
              .map((r) => r.name.replace(" Grand Prix", ""))
              .join(", ") || "no races left"
          }
        />
      </div>

      {result && (
        <>
          <div className="mt-10">
            <Conditions
              scenario={scenario}
              onChange={setScenario}
              entries={race.entries}
            />
            {changed && (
              <button
                type="button"
                onClick={() => setScenario(DEFAULT_SCENARIO)}
                className="mt-3 text-[13px] text-muted-foreground underline hover:text-foreground"
              >
                Reset to the model as trained
              </button>
            )}
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[2fr_3fr]">
            <Panel
              title="Title odds"
              action={
                <Segmented
                  id="champ-table"
                  label="Championship"
                  value={table}
                  onChange={setTable}
                  options={[
                    { value: "drivers", label: "Drivers" },
                    { value: "teams", label: "Constructors" },
                  ]}
                />
              }
            >
              <ol className="space-y-4">
                {(table === "drivers"
                  ? result.drivers.slice(0, 6)
                  : result.teams.slice(0, 6)
                ).map((r) => {
                  const team = "team" in r ? r.team : r.name;
                  return (
                    <li key={"driverId" in r ? r.driverId : r.constructorId}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <span className="flex items-center gap-2 text-[15px]">
                          <Stripe team={team} className="h-4" />
                          <span className="font-semibold">{r.name}</span>
                          <span className="stat text-[13px] text-dim">
                            {r.points} pts
                          </span>
                        </span>
                        <span className="stat text-[18px]">
                          {pct(r.title, r.title > 0 && r.title < 0.1 ? 1 : 0)}
                        </span>
                      </div>
                      <Meter value={r.title} color={livery(team).primary} />
                    </li>
                  );
                })}
              </ol>
              {secured && table === "drivers" && (
                <p className="mt-5 flex items-center gap-2 text-[13px] text-muted-foreground">
                  <StatusPill tone="good">Secured</StatusPill>
                  {leader.name} cannot be caught on points.
                </p>
              )}
            </Panel>

            <Panel
              title="Where everyone finishes"
              hint="The chance of each final championship position, for the ten drivers most likely to be at the front."
            >
              <PositionGrid
                drivers={[...top].sort(
                  (a, b) => b.expectedPoints - a.expectedPoints,
                )}
                places={10}
              />
            </Panel>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[3fr_2fr]">
            <Panel
              title="Projected final points"
              hint="Solid: points already scored. The band runs from a poor finish to the season (1 in 10) to a strong one (9 in 10)."
            >
              <ol className="space-y-3">
                {byPoints.map((d) => {
                  const col = livery(d.team).primary;
                  return (
                    <li
                      key={d.driverId}
                      className="grid grid-cols-[3rem_1fr_7.5rem] items-center gap-3 text-[13px]"
                    >
                      <span className="stat">{d.code}</span>
                      <span className="relative h-2 rounded-full bg-white/[0.06]">
                        <span
                          className="absolute inset-y-0 left-0 rounded-full"
                          style={{
                            width: `${(d.points / maxPts) * 100}%`,
                            background: col,
                          }}
                        />
                        <span
                          className="absolute inset-y-0 rounded-full transition-[left,width] duration-500 ease-[var(--ease-out)]"
                          style={{
                            left: `${(d.range[0] / maxPts) * 100}%`,
                            width: `${Math.max(0.6, ((d.range[1] - d.range[0]) / maxPts) * 100)}%`,
                            background: col,
                            opacity: 0.45,
                          }}
                        />
                        <span
                          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--background)] bg-foreground transition-[left] duration-500 ease-[var(--ease-out)]"
                          style={{
                            left: `${(d.expectedPoints / maxPts) * 100}%`,
                          }}
                        />
                      </span>
                      <span className="stat text-right text-muted-foreground">
                        <span className="text-foreground">
                          {Math.round(d.expectedPoints)}
                        </span>{" "}
                        ({d.range[0]}–{d.range[1]})
                      </span>
                    </li>
                  );
                })}
              </ol>
            </Panel>

            <Panel
              title={secured ? "The fight for second" : "The run-in"}
              hint={
                secured
                  ? "Chance of finishing the season as runner-up."
                  : "Remaining rounds and how often the drivers' title is mathematically decided by the end of each."
              }
            >
              {secured ? (
                <>
                  <ol className="space-y-4">
                    {[...result.drivers]
                      .sort(
                        (x, y) => (y.positions[1] ?? 0) - (x.positions[1] ?? 0),
                      )
                      .slice(0, 5)
                      .map((d) => (
                        <li key={d.driverId}>
                          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
                            <span className="flex items-center gap-2">
                              <Stripe team={d.team} className="h-4" />
                              <span className="font-semibold">{d.name}</span>
                              <span className="stat text-[12px] text-dim">
                                {d.points} pts
                              </span>
                            </span>
                            <span className="stat">
                              {pct(d.positions[1] ?? 0)}
                            </span>
                          </div>
                          <Meter
                            value={d.positions[1] ?? 0}
                            color={livery(d.team).primary}
                          />
                        </li>
                      ))}
                  </ol>
                  <p className="mt-5 text-[13px] text-muted-foreground">
                    Still to run:{" "}
                    {c.remaining
                      .map(
                        (r) =>
                          `${r.name.replace(" Grand Prix", "")} (${fmtDate(r.date)})`,
                      )
                      .join(", ")}
                    .
                  </p>
                </>
              ) : (
                <ol className="space-y-4">
                  {c.remaining.map((r, i) => {
                    const cum = result.decidedAfter
                      .slice(0, i + 1)
                      .reduce((a, b) => a + b, 0);
                    return (
                      <li key={r.round}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
                          <span>
                            <span className="stat mr-2 text-dim">
                              R{r.round}
                            </span>
                            <span className="font-semibold">
                              {r.name.replace(" Grand Prix", "")}
                            </span>
                            <span className="ml-2 text-[12px] text-dim">
                              {fmtDate(r.date)}
                            </span>
                          </span>
                          <span className="stat">{pct(cum)}</span>
                        </div>
                        <Meter value={cum} />
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="mt-5 text-[12px] text-dim">
                Every remaining race uses the next race's entry list and form.
                Sprint races are not included.
              </p>
            </Panel>
          </div>
        </>
      )}
    </Page>
  );
}
