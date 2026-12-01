import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LineChart } from "@/components/charts";
import {
  Hits,
  LoadState,
  Meter,
  Page,
  Panel,
  Reveal,
  Segmented,
  Sparkline,
  StatusPill,
  type Tone,
  Title,
} from "@/components/kit";
import {
  fmtDate,
  pct,
  useData,
  type FullModel,
  type IndexFile,
  type Metrics,
  type SeasonFile,
} from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/model")({
  head: () => ({
    meta: [
      { title: "Model performance — Lights Out" },
      {
        name: "description",
        content:
          "How well Lights Out calls Formula 1 podiums: every race since 2014 predicted out of sample, scored against the starting grid.",
      },
    ],
  }),
  component: ModelPage,
});

type MetricKey =
  "podium_hit_rate" | "top_pick_podium_rate" | "full_podium_rate";
const METRICS: { value: MetricKey; label: string }[] = [
  { value: "podium_hit_rate", label: "Podium places called" },
  { value: "top_pick_podium_rate", label: "Top pick on podium" },
  { value: "full_podium_rate", label: "All three called" },
];

/** One headline number with its season trend and how it compares with a reference. */
function Kpi({
  label,
  value,
  spark,
  reference,
  delta,
  deltaLabel,
  higherIsBetter,
  hint,
}: {
  label: string;
  value: string;
  spark: number[];
  reference?: number[];
  delta: number | null;
  deltaLabel: string;
  higherIsBetter: boolean;
  hint: string;
}) {
  const better = delta == null ? null : higherIsBetter ? delta > 0 : delta < 0;
  const level = delta != null && Math.abs(delta) < 0.01;
  const tone: Tone =
    delta == null || level ? "neutral" : better ? "good" : "warn";
  return (
    <div className="glass flex flex-col rounded-3xl p-5 md:p-6">
      <p className="text-[14px] text-muted-foreground">{label}</p>
      <p className="display stat mt-3 text-[clamp(36px,3.6vw,56px)]">{value}</p>
      <Sparkline values={spark} reference={reference} className="mt-4" />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <StatusPill tone={tone}>{deltaLabel}</StatusPill>
      </div>
      <p className="mt-3 text-[12px] leading-snug text-dim">{hint}</p>
    </div>
  );
}

function Calibration({
  points,
}: {
  points: { predicted: number; observed: number; count: number }[];
}) {
  const S = 320;
  const m = 36;
  const x = (v: number) => m + v * (S - m * 1.5);
  const y = (v: number) => S - m - v * (S - m * 1.5);
  const [h, setH] = useState<number | null>(null);
  return (
    <div className="relative mx-auto max-w-sm">
      <svg
        viewBox={`0 0 ${S} ${S}`}
        className="w-full"
        role="img"
        aria-label="Calibration: predicted against observed podium rate"
      >
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line
              x1={x(0)}
              x2={x(1)}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--border)"
            />
            <text
              x={m - 6}
              y={y(t) + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--muted-foreground)"
            >
              {pct(t)}
            </text>
            <text
              x={x(t)}
              y={S - m + 16}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted-foreground)"
            >
              {pct(t)}
            </text>
          </g>
        ))}
        <line
          x1={x(0)}
          y1={y(0)}
          x2={x(1)}
          y2={y(1)}
          stroke="var(--dim)"
          strokeDasharray="4 4"
        />
        <polyline
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="2"
          points={points
            .map((p) => `${x(p.predicted)},${y(p.observed)}`)
            .join(" ")}
        />
        {points.map((p, i) => (
          <g
            key={i}
            onMouseEnter={() => setH(i)}
            onMouseLeave={() => setH(null)}
          >
            <circle
              cx={x(p.predicted)}
              cy={y(p.observed)}
              r="12"
              fill="transparent"
            />
            <circle
              cx={x(p.predicted)}
              cy={y(p.observed)}
              r={h === i ? 6 : 4}
              fill="var(--foreground)"
              stroke="var(--background)"
              strokeWidth="2"
            />
          </g>
        ))}
        <text
          x={S / 2}
          y={S - 4}
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted-foreground)"
        >
          Predicted podium chance
        </text>
      </svg>
      {h != null && (
        <div className="pointer-events-none absolute right-0 top-0 rounded-xl border border-white/15 bg-[#141416]/95 px-3 py-2 text-[13px] tnum">
          Predicted {pct(points[h].predicted, 1)}
          <br />
          Happened {pct(points[h].observed, 1)}
          <br />
          {points[h].count.toLocaleString("en-GB")} driver starts
        </div>
      )}
    </div>
  );
}

/** One health check: what is checked, a bar for how well, and a worded status. */
function Check({
  name,
  detail,
  value,
  tone,
  status,
}: {
  name: string;
  detail: string;
  value: number;
  tone: Tone;
  status: string;
}) {
  return (
    <div className="border-t border-border py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px] font-semibold">{name}</p>
        <StatusPill tone={tone}>{status}</StatusPill>
      </div>
      <Meter
        value={value}
        className="mt-3"
        color={
          tone === "warn"
            ? "var(--warn)"
            : tone === "bad"
              ? "var(--signal)"
              : "var(--foreground)"
        }
      />
      <p className="mt-2 text-[13px] text-muted-foreground">{detail}</p>
    </div>
  );
}

type HitFilter = "all" | "3" | "2" | "low";

function History({ years }: { years: number[] }) {
  const navigate = useNavigate();
  const [year, setYear] = useState(years[years.length - 1]);
  const [filter, setFilter] = useState<HitFilter>("all");
  const q = useData<SeasonFile>(`seasons/${year}.json`);
  const s = q.data;
  const rows = (s?.races ?? []).filter((r) => {
    if (filter === "all") return true;
    if (r.podiumHits == null) return false;
    return filter === "3"
      ? r.podiumHits === 3
      : filter === "2"
        ? r.podiumHits === 2
        : r.podiumHits <= 1;
  });
  const open = (round: number) =>
    navigate({ to: "/predict", search: { year, round } });
  return (
    <Panel
      title="Every race, predicted before it happened"
      hint="Crossed-out drivers were predicted but did not make the podium. Pick a race to open its full prediction."
      action={
        <Segmented
          id="hits"
          label="Filter by podium places called"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All races" },
            { value: "3", label: "3 of 3" },
            { value: "2", label: "2 of 3" },
            { value: "low", label: "1 or none" },
          ]}
        />
      }
    >
      <Segmented
        id="year"
        label="Season"
        value={year}
        onChange={setYear}
        options={years.map((y) => ({ value: y, label: String(y) }))}
      />
      {s && (
        <p className="mt-4 text-[14px] text-muted-foreground">
          {year}: model{" "}
          <span className="stat text-foreground">
            {pct(s.podiumHitRate, 1)}
          </span>
          , starting grid{" "}
          <span className="stat text-foreground">
            {pct(s.gridPodiumHitRate, 1)}
          </span>{" "}
          of podium places.
        </p>
      )}
      <div className="mt-4 overflow-x-auto">
        {!s ? (
          <LoadState error={q.error} onRetry={() => q.refetch()} rows={6} />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No race in {year} matches this filter. Try “All races”.
          </p>
        ) : (
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                <th>Rd</th>
                <th>Race</th>
                <th>Predicted podium</th>
                <th>Actual podium</th>
                <th>Called</th>
                <th className="text-right">Score</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const done = r.podiumHits != null;
                const actual = r.podium?.map((p) => p.code) ?? [];
                const has = r.status !== "scheduled";
                const tone: Tone = !done
                  ? "neutral"
                  : r.podiumHits === 3
                    ? "good"
                    : r.podiumHits === 2
                      ? "warn"
                      : "bad";
                const status = !done
                  ? has
                    ? "Next up"
                    : "Upcoming"
                  : r.podiumHits === 3
                    ? "Called it"
                    : r.podiumHits === 2
                      ? "One off"
                      : "Missed";
                return (
                  <tr
                    key={r.round}
                    className={cn(has && "cursor-pointer")}
                    onClick={has ? () => open(r.round) : undefined}
                    onKeyDown={
                      has
                        ? (e) => e.key === "Enter" && open(r.round)
                        : undefined
                    }
                    tabIndex={has ? 0 : undefined}
                    role={has ? "link" : undefined}
                  >
                    <td className="stat text-muted-foreground">{r.round}</td>
                    <td>
                      <span className="font-semibold">
                        {r.name.replace(" Grand Prix", "")}
                      </span>
                      <span className="block text-[12px] text-dim">
                        {fmtDate(r.date)}
                      </span>
                    </td>
                    <td className="stat">
                      {r.predictedPodium?.length
                        ? r.predictedPodium.map((c, i) => (
                            <span
                              key={c}
                              className={cn(
                                "mr-2",
                                done &&
                                  !actual.includes(c) &&
                                  "text-dim line-through",
                              )}
                            >
                              {i + 1}.{c}
                            </span>
                          ))
                        : "–"}
                    </td>
                    <td className="stat">
                      {actual.length
                        ? actual.map((c, i) => (
                            <span key={c} className="mr-2">
                              {i + 1}.{c}
                            </span>
                          ))
                        : "–"}
                    </td>
                    <td>{done ? <Hits n={r.podiumHits!} /> : "–"}</td>
                    <td className="stat text-right">
                      {done ? `${r.podiumHits}/3` : "–"}
                    </td>
                    <td>
                      <StatusPill tone={tone}>{status}</StatusPill>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Panel>
  );
}

function ModelPage() {
  const q = useData<FullModel>("model.json");
  const { data: index } = useData<IndexFile>("index.json");
  const [metric, setMetric] = useState<MetricKey>("podium_hit_rate");
  const [allFeatures, setAllFeatures] = useState(false);
  const m = q.data;
  if (!m)
    return (
      <Page>
        <LoadState error={q.error} onRetry={() => q.refetch()} rows={6} />
      </Page>
    );
  const sim = m.models[m.selectedModel] ?? m.models.race_simulator;
  const grid = m.baseline;
  const logit = m.models.logistic_regression;
  const years = Object.keys(sim.per_season).sort();
  const season = (src: Record<string, Metrics>, k: keyof Metrics) =>
    years.map((y) => (src[y]?.[k] as number | undefined) ?? 0);
  const pp = (d: number) =>
    `${d >= 0 ? "+" : "−"}${Math.abs(d * 100).toFixed(1)} pts`;

  const hitDelta = sim.overall.podium_hit_rate - grid.overall.podium_hit_rate;
  const fullDelta =
    (sim.overall.full_podium_rate ?? 0) - (grid.overall.full_podium_rate ?? 0);
  const topDelta =
    sim.overall.top_pick_podium_rate - grid.overall.top_pick_podium_rate;
  const brierDelta =
    logit?.overall.brier != null && sim.overall.brier != null
      ? sim.overall.brier - logit.overall.brier
      : null;
  const llDelta =
    logit?.overall.log_loss != null && sim.overall.log_loss != null
      ? sim.overall.log_loss - logit.overall.log_loss
      : null;

  const fi = [...m.featureImportance].sort(
    (a, b) => b.importance - a.importance,
  );
  const fmax = fi[0]?.importance || 1;
  const shown = allFeatures ? fi : fi.slice(0, 10);
  const describe = new Map(m.features.map((f) => [f.name, f.description]));

  const cal = sim.calibration;
  const total = cal.reduce((a, p) => a + p.count, 0) || 1;
  const ece =
    cal.reduce((a, p) => a + p.count * Math.abs(p.predicted - p.observed), 0) /
    total;
  const days = Math.max(
    0,
    Math.round(
      (Date.now() - new Date(m.trainedThrough + "T12:00:00Z").getTime()) /
        864e5,
    ),
  );

  return (
    <Page>
      <Reveal>
        <p className="text-[14px] text-muted-foreground">
          Results up to {fmtDate(m.trainedThrough)}
        </p>
        <Title className="mt-3 max-w-5xl text-[clamp(44px,7vw,112px)]">
          How often is it right?
        </Title>
        <p className="mt-6 max-w-[62ch] text-[17px] text-muted-foreground">
          We checked the predictions against {sim.overall.races} real races. For
          comparison, “the grid” means simply guessing that the first three on
          the starting grid finish on the podium. That simple guess is hard to
          beat, and our picks are level with it. What you get on top is a
          percentage chance for every driver, and those percentages hold up.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Podium places called"
          value={pct(sim.overall.podium_hit_rate, 1)}
          spark={season(sim.per_season, "podium_hit_rate")}
          reference={season(grid.per_season, "podium_hit_rate")}
          delta={hitDelta}
          deltaLabel={`${pp(hitDelta)} vs grid`}
          higherIsBetter
          hint="Share of the three podium places the top three picks filled. Dashed line: the starting grid."
        />
        <Kpi
          label="All three called"
          value={pct(sim.overall.full_podium_rate, 1)}
          spark={season(sim.per_season, "full_podium_rate")}
          reference={season(grid.per_season, "full_podium_rate")}
          delta={fullDelta}
          deltaLabel={`${pp(fullDelta)} vs grid`}
          higherIsBetter
          hint="Races where all three podium finishers were among the three picks."
        />
        <Kpi
          label="Top pick on the podium"
          value={pct(sim.overall.top_pick_podium_rate, 1)}
          spark={season(sim.per_season, "top_pick_podium_rate")}
          reference={season(grid.per_season, "top_pick_podium_rate")}
          delta={topDelta}
          deltaLabel={`${pp(topDelta)} vs grid`}
          higherIsBetter
          hint="How often the driver we rated most likely did finish in the top three."
        />
        <div className="glass flex flex-col justify-between rounded-3xl p-5 md:p-6">
          <div>
            <p className="text-[14px] text-muted-foreground">Races tested</p>
            <p className="display stat mt-3 text-[clamp(36px,3.6vw,56px)]">
              {sim.overall.races}
            </p>
          </div>
          <p className="mt-4 text-[13px] leading-snug text-muted-foreground">
            Every Grand Prix from {m.backtestSeasons[0]} to today, each
            predicted using only what was known before it started.
          </p>
        </div>
      </div>

      <Panel
        className="mt-3"
        title="Season by season, against the starting grid"
        action={
          <Segmented
            id="metric"
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={METRICS}
          />
        }
      >
        <LineChart
          labels={years}
          ariaLabel={`${METRICS.find((x) => x.value === metric)!.label} per season, model against the starting grid`}
          left={
            metric === "full_podium_rate"
              ? {
                  min: 0,
                  max: 0.6,
                  ticks: [0, 0.2, 0.4, 0.6],
                  format: (v) => pct(v),
                }
              : {
                  min: 0.4,
                  max: 1,
                  ticks: [0.4, 0.6, 0.8, 1],
                  format: (v) => pct(v),
                }
          }
          series={[
            {
              name: sim.label,
              color: "var(--foreground)",
              values: season(sim.per_season, metric),
            },
            {
              name: grid.label,
              color: "var(--dim)",
              values: season(grid.per_season, metric),
              dashed: true,
            },
          ]}
          tooltip={(i) => (
            <>
              <b>{years[i]}</b>, {sim.per_season[years[i]].races} races
              <br />
              Model {pct(sim.per_season[years[i]][metric], 1)}
              <br />
              Grid {pct(grid.per_season[years[i]]?.[metric], 1)}
            </>
          )}
        />
      </Panel>

      <div className="mt-3">
        <History years={m.backtestSeasons} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[3fr_2fr]">
        <Panel
          title="What matters most"
          hint="The longer the bar, the more that piece of information shapes the prediction. Hover one to see what it means."
          action={
            <button
              type="button"
              onClick={() => setAllFeatures((v) => !v)}
              className="glass rounded-full px-4 py-2 text-[13px] hover:bg-white/10"
            >
              {allFeatures ? "Show top 10" : `Show all ${fi.length}`}
            </button>
          }
        >
          <ol className="space-y-3">
            {shown.map((f) => (
              <li key={f.feature} title={describe.get(f.feature)}>
                <div className="mb-1.5 flex justify-between gap-4 text-[14px]">
                  <span>{f.label}</span>
                  <span className="stat text-muted-foreground">
                    {f.importance.toFixed(3)}
                  </span>
                </div>
                <Meter value={Math.max(0, f.importance) / fmax} />
              </li>
            ))}
          </ol>
        </Panel>

        <div className="grid gap-3">
          <Panel title="Can you trust it?">
            <Check
              name="No peeking at the result"
              detail={`All ${m.features.length} pieces of information are known before the start: qualifying, the grid and earlier races only.`}
              value={1}
              tone="good"
              status="Passing"
            />
            <Check
              name="Tested on races it had not seen"
              detail={`All ${sim.overall.races} races were predicted using only seasons that came before them.`}
              value={1}
              tone="good"
              status="Passing"
            />
            <Check
              name="Up-to-date results"
              detail={`Results through ${fmtDate(m.trainedThrough)}${index ? `, bundle built ${fmtDate(index.generatedAt.slice(0, 10))}` : ""}.`}
              value={Math.max(0.05, 1 - days / 28)}
              tone={days <= 10 ? "good" : "warn"}
              status={days <= 10 ? "Up to date" : `${days} days old`}
            />
            <Check
              name="Honest percentages"
              detail={`When we say 30%, it happens about 30% of the time. On average the stated chance is off by ${(ece * 100).toFixed(1)} points.`}
              value={Math.max(0.05, 1 - ece / 0.1)}
              tone={ece < 0.02 ? "good" : ece < 0.05 ? "warn" : "bad"}
              status={
                ece < 0.02 ? "Accurate" : ece < 0.05 ? "Slightly off" : "Off"
              }
            />
          </Panel>
        </div>
      </div>

      <details className="group mt-3">
        <summary className="glass flex cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-5 py-4 md:px-7 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="display block text-[22px]">
              For the technically curious
            </span>
            <span className="mt-1 block text-[13px] text-muted-foreground">
              Scoring rules, calibration and the other models we tried.
            </span>
          </span>
          <span className="glass rounded-full px-4 py-2 text-[13px] group-open:hidden">
            Show
          </span>
          <span className="glass hidden rounded-full px-4 py-2 text-[13px] group-open:inline">
            Hide
          </span>
        </summary>
        <p className="mt-3 px-1 text-[13px] text-muted-foreground">
          The app uses a {sim.label.toLowerCase()}: it gives every driver a
          strength, then simulates 10,000 races and counts the finishes.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Kpi
            label="Brier score"
            value={sim.overall.brier?.toFixed(4) ?? "–"}
            spark={season(sim.per_season, "brier")}
            delta={brierDelta}
            deltaLabel={
              brierDelta == null
                ? "No reference"
                : `${brierDelta >= 0 ? "+" : "−"}${Math.abs(brierDelta).toFixed(4)} vs logistic`
            }
            higherIsBetter={false}
            hint="Average squared error of the podium probabilities. Lower is better; 0 is perfect."
          />
          <Kpi
            label="Log loss"
            value={sim.overall.log_loss?.toFixed(4) ?? "–"}
            spark={season(sim.per_season, "log_loss")}
            delta={llDelta}
            deltaLabel={
              llDelta == null
                ? "No reference"
                : `${llDelta >= 0 ? "+" : "−"}${Math.abs(llDelta).toFixed(4)} vs logistic`
            }
            higherIsBetter={false}
            hint="Punishes confident wrong calls. Lower is better. The grid gives no probabilities, so it has no score here."
          />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-[2fr_3fr]">
          <Panel
            title="Does 30% mean 30%?"
            hint="Each dot is a group of predictions. On the dashed diagonal, the stated chance matched what happened."
          >
            <Calibration points={cal} />
          </Panel>
          <Panel
            title="Four models, one benchmark"
            hint="The race simulator is the one the app uses. The others are trained on the same inputs for comparison."
          >
            <div className="overflow-x-auto">
              <table className="data-table min-w-[620px]">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th className="text-right">Places called</th>
                    <th className="text-right">Top pick</th>
                    <th className="text-right">All three</th>
                    <th className="text-right">ROC-AUC</th>
                    <th className="text-right">Log loss</th>
                  </tr>
                </thead>
                <tbody className="stat">
                  {Object.entries(m.models).map(([k, v]) => (
                    <tr key={k}>
                      <td className="font-sans">
                        <span className="flex items-center gap-2">
                          {v.label}
                          {k === m.selectedModel && (
                            <StatusPill tone="good">In use</StatusPill>
                          )}
                        </span>
                      </td>
                      <td className="text-right">
                        {pct(v.overall.podium_hit_rate, 1)}
                      </td>
                      <td className="text-right">
                        {pct(v.overall.top_pick_podium_rate, 1)}
                      </td>
                      <td className="text-right">
                        {pct(v.overall.full_podium_rate, 1)}
                      </td>
                      <td className="text-right">
                        {v.overall.roc_auc?.toFixed(3)}
                      </td>
                      <td className="text-right">
                        {v.overall.log_loss?.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                  <tr className="text-muted-foreground">
                    <td className="font-sans">{grid.label}</td>
                    <td className="text-right">
                      {pct(grid.overall.podium_hit_rate, 1)}
                    </td>
                    <td className="text-right">
                      {pct(grid.overall.top_pick_podium_rate, 1)}
                    </td>
                    <td className="text-right">
                      {pct(grid.overall.full_podium_rate, 1)}
                    </td>
                    <td className="text-right">–</td>
                    <td className="text-right">–</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </details>
    </Page>
  );
}
