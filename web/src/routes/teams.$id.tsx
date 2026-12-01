import { createFileRoute, Link } from "@tanstack/react-router";
import { Car } from "@/components/car/Car";
import { ColumnChart } from "@/components/charts";
import {
  CountUp,
  LoadState,
  Page,
  Panel,
  Reveal,
  Title,
} from "@/components/kit";
import { useData, type TeamFile } from "@/lib/data";
import { livery } from "@/lib/teams";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/teams/$id")({
  head: () => ({
    meta: [
      { title: "Team profile — Lights Out" },
      {
        name: "description",
        content:
          "Season-by-season results, drivers and recent races for a Formula 1 team.",
      },
    ],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { id } = Route.useParams();
  const q = useData<TeamFile>(`teams/${id}.json`);
  const t = q.data;
  if (!t)
    return (
      <Page>
        <LoadState error={q.error} onRetry={() => q.refetch()} rows={6} />
      </Page>
    );
  const l = livery(t.name);
  const seasons = t.seasons;
  const latest = seasons[seasons.length - 1];
  const recent = t.recentRaces.slice(-12);
  return (
    <Page accent={l.primary}>
      <title>{`${t.name} — Lights Out`}</title>
      <section className="grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Reveal>
          <p className="text-[14px] text-muted-foreground">
            {t.nationality} team
            {latest?.championshipPosition
              ? `, P${latest.championshipPosition} in the ${latest.year} constructors' championship`
              : ""}
          </p>
          <Title className="mt-3 text-[clamp(48px,7.5vw,124px)]">
            {t.name}
          </Title>
          {t.currentDrivers.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {t.currentDrivers.map((d) => (
                <Link
                  key={d.driverId}
                  to="/drivers/$id"
                  params={{ id: String(d.driverId) }}
                  className="glass lift rounded-full px-5 py-2.5 text-[14px]"
                >
                  <span className="stat mr-2 text-muted-foreground">
                    {d.code}
                  </span>
                  {d.name}
                </Link>
              ))}
            </div>
          )}
        </Reveal>
        <Car
          accent={l.primary}
          team={t.name}
          markings={{ team: t.name }}
          label={`${t.name} car, drag to turn it`}
        />
      </section>

      <section className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {(
          [
            ["Races", t.totals.starts],
            ["Wins", t.totals.wins],
            ["Podiums", t.totals.podiums],
            ["Poles", t.totals.poles],
            ["One-two finishes", t.totals.oneTwos],
            ["Points", Math.round(t.totals.points)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="glass rounded-3xl p-5">
            <p className="display stat text-[clamp(32px,3.4vw,52px)]">
              <CountUp value={v} />
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">{k}</p>
          </div>
        ))}
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-[3fr_2fr]">
        <Panel
          title="Points per season"
          hint="Championship position above each column."
        >
          <ColumnChart
            labels={seasons.map((s) => `'${String(s.year).slice(2)}`)}
            values={seasons.map((s) => s.points)}
            color={() => l.primary}
            top={(i) =>
              seasons[i].championshipPosition
                ? `P${seasons[i].championshipPosition}`
                : null
            }
            ariaLabel={`${t.name} points per season`}
            tooltip={(i) => {
              const s = seasons[i];
              return (
                <>
                  <b>{s.year}</b>, {s.name}
                  <br />
                  {s.points} pts, {s.wins} wins, {s.podiums} podiums
                  <br />
                  {s.poles} poles, {s.dnfs} retirements
                </>
              );
            }}
          />
        </Panel>
        <Panel
          title="Recent races"
          hint="Best finish of the two cars. Brighter is better."
        >
          <ol className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4">
            {recent.map((r) => {
              const b = r.bestFinish;
              return (
                <li key={`${r.year}-${r.round}`}>
                  <Link
                    to="/predict"
                    search={{ year: r.year, round: r.round }}
                    title={`${r.race} ${r.year}: ${r.finishes.map((f) => `${f.code} ${f.finishPosition ? `P${f.finishPosition}` : "out"}`).join(", ")}`}
                    className={cn(
                      "lift flex aspect-square flex-col items-center justify-center rounded-2xl border border-border",
                      b != null && b <= 3
                        ? "text-[#0a0a0b]"
                        : "text-foreground",
                    )}
                    style={{
                      background:
                        b == null
                          ? "transparent"
                          : b <= 3
                            ? l.primary
                            : `rgba(255,255,255,${Math.max(0.03, 0.16 - b * 0.008)})`,
                    }}
                  >
                    <span className="stat text-[18px] font-semibold">
                      {b ? `P${b}` : "–"}
                    </span>
                    <span className="mt-0.5 text-[10px] opacity-70">
                      {r.race.replace(" Grand Prix", "").slice(0, 9)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>

      <Panel className="mt-3" title="Every season">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>
                <th>Season</th>
                <th>Entered as</th>
                <th className="text-right">Position</th>
                <th className="text-right">Points</th>
                <th className="text-right">Wins</th>
                <th className="text-right">Podiums</th>
                <th className="text-right">Poles</th>
                <th>Drivers</th>
              </tr>
            </thead>
            <tbody>
              {[...seasons].reverse().map((s) => (
                <tr key={s.year}>
                  <td className="stat">
                    <Link
                      to="/seasons/$year"
                      params={{ year: String(s.year) }}
                      className="hover:underline"
                    >
                      {s.year}
                    </Link>
                  </td>
                  <td>{s.name}</td>
                  <td className="stat text-right">
                    {s.championshipPosition
                      ? `P${s.championshipPosition}`
                      : "–"}
                  </td>
                  <td className="stat text-right">{s.points}</td>
                  <td className="stat text-right">{s.wins}</td>
                  <td className="stat text-right">{s.podiums}</td>
                  <td className="stat text-right">{s.poles}</td>
                  <td>
                    {[...s.drivers]
                      .sort((a, b) => b.points - a.points)
                      .map((d) => (
                        <Link
                          key={d.driverId}
                          to="/drivers/$id"
                          params={{ id: String(d.driverId) }}
                          className="stat mr-3 whitespace-nowrap hover:underline"
                        >
                          {d.code} <span className="text-dim">{d.points}</span>
                        </Link>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="mt-10">
        <Link
          to="/teams"
          className="text-[14px] text-muted-foreground underline hover:text-foreground"
        >
          All teams
        </Link>
      </p>
    </Page>
  );
}
