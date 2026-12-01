import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Hits,
  LoadState,
  Meter,
  Page,
  Panel,
  Reveal,
  Segmented,
  StatChip,
  StatusPill,
  Stripe,
  type Tone,
  Title,
} from "@/components/kit";
import {
  fmtDate,
  pct,
  useData,
  type IndexFile,
  type SeasonFile,
} from "@/lib/data";
import { livery } from "@/lib/teams";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/seasons/$year")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.year} season — Lights Out` },
      {
        name: "description",
        content: `Standings, calendar and how the model called every podium of the ${params.year} Formula 1 season.`,
      },
    ],
  }),
  component: Season,
});

function Season() {
  const { year } = Route.useParams();
  const navigate = useNavigate();
  const q = useData<SeasonFile>(`seasons/${year}.json`);
  const { data: index } = useData<IndexFile>("index.json");
  const years = index ? index.seasons.map((s) => s.year) : [Number(year)];
  const s = q.data;
  const open = (round: number) =>
    navigate({ to: "/predict", search: { year: Number(year), round } });
  const done = s?.races.filter((r) => r.status === "completed").length ?? 0;
  const lead = s?.standings[0];
  const maxPts = Math.max(1, lead?.points ?? 1);
  return (
    <Page accent={lead ? livery(lead.team).primary : undefined}>
      <Reveal>
        <Title
          key={year}
          className="text-[clamp(44px,7vw,112px)]"
        >{`${year} season`}</Title>
      </Reveal>
      <div className="mt-6">
        <Segmented
          id="season-year"
          label="Season"
          value={Number(year)}
          onChange={(y) =>
            navigate({ to: "/seasons/$year", params: { year: String(y) } })
          }
          options={years.map((y) => ({ value: y, label: String(y) }))}
        />
      </div>
      {!s ? (
        <div className="mt-10">
          <LoadState error={q.error} onRetry={() => q.refetch()} rows={8} />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            <StatChip value={`${done} / ${s.races.length}`} label="races run" />
            <StatChip
              value={lead ? `${lead.code} ${lead.points}` : "–"}
              label={
                done === s.races.length ? "champion" : "championship leader"
              }
            />
            <StatChip
              value={pct(s.podiumHitRate, 1)}
              label="podium places the model called"
            />
            <StatChip
              value={pct(s.gridPodiumHitRate, 1)}
              label="called by the starting grid"
            />
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-[2fr_3fr]">
            <Panel title="Standings">
              <ol className="space-y-3">
                {s.standings.map((r) => (
                  <li key={r.driverId}>
                    <Link
                      to="/drivers/$id"
                      params={{ id: String(r.driverId) }}
                      className="group block"
                    >
                      <span className="mb-1.5 flex items-baseline gap-2 text-[14px]">
                        <span className="stat w-6 text-muted-foreground">
                          {r.position}
                        </span>
                        <Stripe team={r.team} className="h-3.5 self-center" />
                        <span className="font-semibold group-hover:underline">
                          {r.name}
                        </span>
                        <span className="hidden truncate text-[12px] text-dim sm:inline">
                          {r.team}
                        </span>
                        <span className="stat ml-auto">{r.points}</span>
                        <span className="stat w-14 text-right text-[12px] text-dim">
                          {r.wins
                            ? `${r.wins} win${r.wins > 1 ? "s" : ""}`
                            : ""}
                        </span>
                      </span>
                      <Meter
                        value={r.points / maxPts}
                        color={livery(r.team).primary}
                        className="h-1.5"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </Panel>
            <Panel title="Calendar" hint="Pick a race to open its prediction.">
              <div className="overflow-x-auto">
                <table className="data-table min-w-[600px]">
                  <thead>
                    <tr>
                      <th>Rd</th>
                      <th>Race</th>
                      <th>Winner</th>
                      <th>Model's pick</th>
                      <th>Called</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.races.map((r) => {
                      const has = r.status !== "scheduled";
                      const scored = r.podiumHits != null;
                      const tone: Tone = !scored
                        ? "neutral"
                        : r.podiumHits === 3
                          ? "good"
                          : r.podiumHits === 2
                            ? "warn"
                            : "bad";
                      const status = !scored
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
                          <td className="stat text-muted-foreground">
                            {r.round}
                          </td>
                          <td>
                            <span className="font-semibold">
                              {r.name.replace(" Grand Prix", "")}
                            </span>
                            <span className="block text-[12px] text-dim">
                              {fmtDate(r.date)}
                            </span>
                          </td>
                          <td className="stat">
                            {r.podium?.[0] ? (
                              <span className="flex items-center gap-2">
                                <Stripe
                                  team={r.podium[0].team}
                                  className="h-3.5"
                                />
                                {r.podium[0].code}
                              </span>
                            ) : (
                              "–"
                            )}
                          </td>
                          <td className="stat">
                            {r.predictedPodium?.[0] ?? "–"}
                          </td>
                          <td>{scored ? <Hits n={r.podiumHits!} /> : "–"}</td>
                          <td>
                            <StatusPill tone={tone}>{status}</StatusPill>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </>
      )}
    </Page>
  );
}
