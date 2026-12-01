import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { LineChart } from "@/components/charts";
import {
  LoadState,
  Page,
  Panel,
  Reveal,
  Select,
  Title,
} from "@/components/kit";
import {
  pct,
  useData,
  type DriverFile,
  type DriverSummary,
  type FullModel,
  type IndexFile,
} from "@/lib/data";
import { predictRace, type RaceFile } from "@/lib/simulator";
import { livery } from "@/lib/teams";
import { cn } from "@/lib/utils";

type Search = { a?: number; b?: number };

export const Route = createFileRoute("/compare")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    a: s.a ? Number(s.a) : undefined,
    b: s.b ? Number(s.b) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Compare two drivers — Lights Out" },
      {
        name: "description",
        content:
          "Head to head: career figures, current form and next-race chances for any two Formula 1 drivers.",
      },
    ],
  }),
  component: Compare,
});

type Row = {
  label: string;
  a: number | null;
  b: number | null;
  format?: (v: number) => string;
  lowerIsBetter?: boolean;
};

/** Two bars growing out from a shared centre line; the better side is brighter. */
function Duel({ rows, colors }: { rows: Row[]; colors: [string, string] }) {
  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const max = Math.max(Math.abs(r.a ?? 0), Math.abs(r.b ?? 0), 1e-9);
        const f = r.format ?? ((v: number) => v.toLocaleString("en-GB"));
        const aWins =
          r.a != null &&
          r.b != null &&
          r.a !== r.b &&
          (r.lowerIsBetter ? r.a < r.b : r.a > r.b);
        const bWins = r.a != null && r.b != null && r.a !== r.b && !aWins;
        return (
          <div
            key={r.label}
            className="grid grid-cols-[4.5rem_1fr_1fr_4.5rem] items-center gap-x-2 sm:grid-cols-[5.5rem_1fr_9rem_1fr_5.5rem]"
          >
            <span
              className={cn(
                "stat text-[15px]",
                aWins ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {r.a == null ? "–" : f(r.a)}
            </span>
            <span className="flex h-2 justify-end overflow-hidden rounded-l-full bg-white/[0.06]">
              <span
                className="h-full rounded-l-full transition-[width] duration-500 ease-[var(--ease-out)]"
                style={{
                  width: `${(Math.abs(r.a ?? 0) / max) * 100}%`,
                  background: colors[0],
                  opacity: aWins || !bWins ? 1 : 0.45,
                }}
              />
            </span>
            <span className="order-first col-span-4 text-center text-[13px] text-muted-foreground sm:order-none sm:col-span-1">
              {r.label}
            </span>
            <span className="flex h-2 overflow-hidden rounded-r-full bg-white/[0.06]">
              <span
                className="h-full rounded-r-full transition-[width] duration-500 ease-[var(--ease-out)]"
                style={{
                  width: `${(Math.abs(r.b ?? 0) / max) * 100}%`,
                  background: colors[1],
                  opacity: bWins || !aWins ? 1 : 0.45,
                }}
              />
            </span>
            <span
              className={cn(
                "stat text-right text-[15px]",
                bWins ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {r.b == null ? "–" : f(r.b)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Compare() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/compare" });
  const list = useData<DriverSummary[]>("drivers/index.json");
  const drivers = useMemo(
    () =>
      [...(list.data ?? [])].sort(
        (x, y) =>
          Number(y.active) - Number(x.active) || x.name.localeCompare(y.name),
      ),
    [list.data],
  );
  // Default pairing: the two most successful drivers on the current grid.
  const active = drivers
    .filter((d) => d.active)
    .sort((x, y) => y.wins - x.wins);
  const aId = search.a ?? active[0]?.driverId;
  const bId = search.b ?? active.find((d) => d.driverId !== aId)?.driverId;
  const qa = useData<DriverFile>(aId ? `drivers/${aId}.json` : null);
  const qb = useData<DriverFile>(bId ? `drivers/${bId}.json` : null);
  const { data: index } = useData<IndexFile>("index.json");
  const { data: model } = useData<FullModel>("model.json");
  const nextRef = index?.nextRace ?? index?.latestRace;
  const { data: race } = useData<RaceFile>(
    nextRef ? `races/${nextRef.year}-${nextRef.round}.json` : null,
  );
  const a = qa.data;
  const b = qb.data;

  const odds = useMemo(() => {
    if (!model || !race || !a || !b) return null;
    const res = predictRace(model, race).drivers;
    const fa = res.find((d) => d.entry.driverId === a.driverId);
    const fb = res.find((d) => d.entry.driverId === b.driverId);
    return fa && fb ? { fa, fb } : null;
  }, [model, race, a, b]);

  const set = (k: "a" | "b", v: string) =>
    navigate({ search: { a: aId, b: bId, [k]: Number(v) }, replace: true });
  const options = drivers.map((d) => (
    <option key={d.driverId} value={d.driverId}>
      {d.name}
      {d.active ? "" : ` (${d.lastSeason})`}
    </option>
  ));

  if (list.error || qa.error || qb.error || !a || !b)
    return (
      <Page>
        <LoadState
          error={list.error || qa.error || qb.error}
          onRetry={() => (list.refetch(), qa.refetch(), qb.refetch())}
          rows={6}
        />
      </Page>
    );

  const ca = livery(a.currentTeam).primary;
  // Teammates share a livery, so the second driver falls back to white.
  const cb =
    livery(b.currentTeam).primary === ca
      ? "#f4f4f5"
      : livery(b.currentTeam).primary;
  const rate = (n: number, d: number) => (d ? n / d : null);
  const career: Row[] = [
    { label: "Starts", a: a.career.starts, b: b.career.starts },
    { label: "Wins", a: a.career.wins, b: b.career.wins },
    { label: "Podiums", a: a.career.podiums, b: b.career.podiums },
    { label: "Poles", a: a.career.poles, b: b.career.poles },
    {
      label: "Points",
      a: Math.round(a.career.points),
      b: Math.round(b.career.points),
    },
    {
      label: "Win rate",
      a: rate(a.career.wins, a.career.starts),
      b: rate(b.career.wins, b.career.starts),
      format: (v) => pct(v, 1),
    },
    {
      label: "Podium rate",
      a: rate(a.career.podiums, a.career.starts),
      b: rate(b.career.podiums, b.career.starts),
      format: (v) => pct(v, 1),
    },
    {
      label: "Average finish",
      a: a.career.avgFinish,
      b: b.career.avgFinish,
      format: (v) => `P${v.toFixed(1)}`,
      lowerIsBetter: true,
    },
    {
      label: "Average grid",
      a: a.career.avgGrid,
      b: b.career.avgGrid,
      format: (v) => `P${v.toFixed(1)}`,
      lowerIsBetter: true,
    },
  ];
  const form: Row[] = [
    {
      label: "Avg finish, last 5",
      a: a.form.drv_avg_finish_5,
      b: b.form.drv_avg_finish_5,
      format: (v) => `P${v.toFixed(1)}`,
      lowerIsBetter: true,
    },
    {
      label: "Podium rate, last 10",
      a: a.form.drv_podium_rate_10,
      b: b.form.drv_podium_rate_10,
      format: (v) => pct(v),
    },
    {
      label: "Retirements, last 10",
      a: a.form.drv_dnf_rate_10,
      b: b.form.drv_dnf_rate_10,
      format: (v) => pct(v),
      lowerIsBetter: true,
    },
    ...(odds
      ? [
          {
            label: "Podium chance, next race",
            a: odds.fa.podium,
            b: odds.fb.podium,
            format: (v: number) => pct(v),
          },
          {
            label: "Win chance, next race",
            a: odds.fa.win,
            b: odds.fb.win,
            format: (v: number) => pct(v, 1),
          },
        ]
      : []),
  ];
  const years = [
    ...new Set([...a.seasons, ...b.seasons].map((s) => s.year)),
  ].sort();
  const pts = (d: DriverFile) =>
    years.map((y) => d.seasons.find((s) => s.year === y)?.points ?? null);
  const maxPts = Math.max(
    100,
    ...a.seasons.map((s) => s.points),
    ...b.seasons.map((s) => s.points),
  );
  const top = Math.ceil(maxPts / 100) * 100;

  return (
    <Page accent={ca}>
      <Reveal>
        <Title className="text-[clamp(44px,7vw,112px)]">Head to head</Title>
      </Reveal>
      <div className="mt-8 grid items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div>
          <Select
            label="First driver"
            value={a.driverId}
            onChange={(v) => set("a", v)}
          >
            {options}
          </Select>
          <Link
            to="/drivers/$id"
            params={{ id: String(a.driverId) }}
            className="mt-4 block"
          >
            <span
              className="display block text-[clamp(28px,4vw,56px)]"
              style={{ textDecorationColor: ca }}
            >
              {a.name}
            </span>
            <span className="mt-2 flex items-center gap-2 text-[14px] text-muted-foreground">
              <span
                aria-hidden
                className="h-1 w-8 rounded-full"
                style={{ background: ca }}
              />
              {a.currentTeam}
            </span>
          </Link>
        </div>
        <button
          type="button"
          onClick={() =>
            navigate({ search: { a: bId, b: aId }, replace: true })
          }
          className="glass lift h-11 rounded-full px-5 text-[14px] md:mb-2"
        >
          Swap sides
        </button>
        <div className="md:text-right">
          <div className="md:flex md:justify-end">
            <Select
              label="Second driver"
              value={b.driverId}
              onChange={(v) => set("b", v)}
            >
              {options}
            </Select>
          </div>
          <Link
            to="/drivers/$id"
            params={{ id: String(b.driverId) }}
            className="mt-4 block"
          >
            <span className="display block text-[clamp(28px,4vw,56px)]">
              {b.name}
            </span>
            <span className="mt-2 flex items-center gap-2 text-[14px] text-muted-foreground md:justify-end">
              {b.currentTeam}
              <span
                aria-hidden
                className="h-1 w-8 rounded-full"
                style={{ background: cb }}
              />
            </span>
          </Link>
        </div>
      </div>

      {a.driverId === b.driverId ? (
        <p className="glass mt-10 rounded-3xl p-8 text-center text-muted-foreground">
          Pick two different drivers to compare them.
        </p>
      ) : (
        <>
          <div className="mt-10 grid gap-3 lg:grid-cols-2">
            <Panel
              title="Career"
              hint="Whole career. The brighter bar is ahead; for finishing and grid positions, lower is better."
            >
              <Duel rows={career} colors={[ca, cb]} />
            </Panel>
            <Panel
              title="Right now"
              hint={
                odds && nextRef
                  ? `Recent form, and the model's view of the ${nextRef.name}.`
                  : "Recent form going into the next race."
              }
            >
              <Duel rows={form} colors={[ca, cb]} />
              {!odds && (
                <p className="mt-6 text-[13px] text-dim">
                  Next-race chances appear when both drivers are on the entry
                  list.
                </p>
              )}
            </Panel>
          </div>
          <Panel className="mt-3" title="Points per season">
            <LineChart
              labels={years.map(String)}
              ariaLabel={`Points per season, ${a.name} against ${b.name}`}
              left={{ min: 0, max: top, ticks: [0, top / 2, top] }}
              series={[
                { name: a.name, color: ca, values: pts(a) },
                { name: b.name, color: cb, values: pts(b) },
              ]}
              tooltip={(i) => (
                <>
                  <b>{years[i]}</b>
                  <br />
                  {a.code} {pts(a)[i] ?? "–"}
                  <br />
                  {b.code} {pts(b)[i] ?? "–"}
                </>
              )}
            />
          </Panel>
        </>
      )}
    </Page>
  );
}
