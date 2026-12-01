import { createFileRoute, Link } from "@tanstack/react-router";
import { Car } from "@/components/car/Car";
import { Helmet } from "@/components/car/Helmet";
import { ColumnChart, LineChart } from "@/components/charts";
import {
  CountUp,
  LoadState,
  Meter,
  Page,
  Panel,
  Reveal,
  Title,
} from "@/components/kit";
import { pct, useData, type DriverFile } from "@/lib/data";
import { livery } from "@/lib/teams";

export const Route = createFileRoute("/drivers/$id")({
  head: () => ({
    meta: [
      { title: "Driver profile — Lights Out" },
      {
        name: "description",
        content:
          "Career figures, season-by-season results, form and model predictions for a Formula 1 driver.",
      },
    ],
  }),
  component: DriverPage,
});

function age(dob: string | null) {
  if (!dob) return null;
  const b = new Date(dob);
  const n = new Date();
  return (
    n.getFullYear() -
    b.getFullYear() -
    (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
  );
}

function DriverPage() {
  const { id } = Route.useParams();
  const q = useData<DriverFile>(`drivers/${id}.json`);
  const d = q.data;
  if (!d)
    return (
      <Page>
        <LoadState error={q.error} onRetry={() => q.refetch()} rows={6} />
      </Page>
    );
  const l = livery(d.currentTeam);
  const c = d.career;
  const recent = d.recentRaces.slice(-24);
  const tm = d.teammate;
  const form = d.form;
  const years = age(d.dateOfBirth);
  const called = recent.filter((r) => r.predictedPodium != null);
  return (
    <Page accent={l.primary}>
      <title>{`${d.name} — Lights Out`}</title>
      <section className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <span
          aria-hidden
          className="display stat pointer-events-none absolute -left-3 -top-20 select-none text-[clamp(200px,30vw,440px)] opacity-[0.14]"
          style={{ color: l.primary }}
        >
          {d.number ?? ""}
        </span>
        <Reveal className="relative">
          <p className="text-[14px] text-muted-foreground">
            <Link
              to="/teams/$id"
              params={{ id: String(d.constructorId) }}
              className="text-foreground underline decoration-white/30 hover:decoration-white"
            >
              {d.currentTeam}
            </Link>
            , {d.nationality}
            {years != null && `, ${years} years old`}
          </p>
          <Title className="mt-3 text-[clamp(48px,7.5vw,124px)]">{`${d.forename}\n${d.surname}`}</Title>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/compare"
              search={{ a: d.driverId, b: tm?.driverId }}
              className="inline-flex h-12 items-center rounded-full bg-primary px-7 text-[15px] font-semibold text-primary-foreground transition hover:bg-white"
            >
              Compare with another driver
            </Link>
            {d.firstRace && (
              <p className="text-[13px] text-muted-foreground">
                First race: {d.firstRace.race}, {d.firstRace.year}
              </p>
            )}
          </div>
        </Reveal>
        <Car
          accent={l.primary}
          team={d.currentTeam}
          markings={{ number: d.number, code: d.code, team: d.currentTeam }}
          label={`${d.currentTeam ?? "Team"} car, drag to turn it`}
        />
      </section>

      <section className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {(
          [
            ["Starts", c.starts],
            ["Wins", c.wins],
            ["Podiums", c.podiums],
            ["Poles", c.poles],
            ["Points", c.points == null ? null : Math.round(c.points)],
            ["Best finish", c.bestFinish],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="glass rounded-3xl p-5">
            <p className="display stat text-[clamp(32px,3.4vw,52px)]">
              {v == null ? (
                "–"
              ) : (
                <>
                  {k === "Best finish" && "P"}
                  <CountUp value={v} />
                </>
              )}
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">{k}</p>
          </div>
        ))}
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel
          title="Season by season"
          hint="Points per season, championship position above each column."
        >
          <ColumnChart
            labels={d.seasons.map((s) => `'${String(s.year).slice(2)}`)}
            values={d.seasons.map((s) => s.points)}
            color={() => l.primary}
            top={(i) =>
              d.seasons[i].championshipPosition
                ? `P${d.seasons[i].championshipPosition}`
                : null
            }
            ariaLabel="Points per season"
            tooltip={(i) => {
              const s = d.seasons[i];
              return (
                <>
                  <b>{s.year}</b>, {s.team}
                  <br />
                  {s.points} pts, {s.wins} wins, {s.podiums} podiums
                  <br />
                  Championship P{s.championshipPosition ?? "–"}
                </>
              );
            }}
          />
        </Panel>
        <Panel
          title={`Last ${recent.length} races`}
          hint="Finishing position, P1 at the top. Gaps are retirements."
        >
          <LineChart
            height={240}
            labels={recent.map((r) => `${String(r.year).slice(2)}/${r.round}`)}
            ariaLabel="Recent finishing positions"
            left={{
              min: 1,
              max: 20,
              invert: true,
              ticks: [1, 5, 10, 15, 20],
              format: (v) => `P${v}`,
            }}
            series={[
              {
                name: "Finish position",
                color: l.primary,
                values: recent.map((r) => r.finishPosition),
              },
            ]}
            tooltip={(i) => {
              const r = recent[i];
              return (
                <>
                  <b>
                    {r.race.replace(" Grand Prix", "")} {r.year}
                  </b>
                  <br />
                  Grid {r.grid ?? "–"}, finish{" "}
                  {r.finishPosition
                    ? `P${r.finishPosition}`
                    : (r.status ?? "–")}
                  <br />
                  Podium chance {pct(r.predictedPodium)}
                </>
              );
            }}
          />
        </Panel>
      </div>

      {called.length > 0 && (
        <Panel
          className="mt-3"
          title="What the model expected"
          hint="Podium chance before each of those races. Outlined columns are the races that ended on the podium."
        >
          <div
            className="flex h-36 items-end gap-1"
            role="img"
            aria-label="Predicted podium chance per race"
          >
            {called.map((r) => {
              const hit = r.finishPosition != null && r.finishPosition <= 3;
              return (
                <Link
                  key={`${r.year}-${r.round}`}
                  to="/predict"
                  search={{ year: r.year, round: r.round }}
                  title={`${r.race} ${r.year}: ${pct(r.predictedPodium)} podium chance, finished ${r.finishPosition ? `P${r.finishPosition}` : (r.status ?? "–")}`}
                  className="group flex h-full flex-1 items-end"
                >
                  <span
                    className="w-full rounded-t-[4px] transition-opacity group-hover:opacity-100"
                    style={{
                      height: `${Math.max(2, (r.predictedPodium ?? 0) * 100)}%`,
                      background: l.primary,
                      opacity: hit ? 1 : 0.4,
                      outline: hit ? "1px solid var(--foreground)" : undefined,
                      outlineOffset: 2,
                    }}
                  />
                </Link>
              );
            })}
          </div>
        </Panel>
      )}

      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Helmet" hint="Our own design in the team colours, with the car number. Drag to turn it.">
          <Helmet primary={l.primary} secondary={l.secondary} number={d.number} code={d.code} className="-my-4" />
        </Panel>
        {tm && (
          <Panel
            title={`Against ${tm.name}`}
            hint={`${tm.year}, ${tm.races} races as teammates.`}
          >
            {(
              [
                ["Qualifying", tm.qualiAhead],
                ["Race", tm.raceAhead],
              ] as const
            ).map(([k, a]) => (
              <div key={k} className="mt-5 first:mt-0">
                <div className="stat mb-2 flex justify-between text-[14px]">
                  <span>
                    {d.code} {a}
                  </span>
                  <span className="font-sans text-muted-foreground">{k}</span>
                  <span>
                    {tm.races - a} {tm.name.split(" ").pop()}
                  </span>
                </div>
                <Meter
                  value={a / Math.max(1, tm.races)}
                  color={l.primary}
                  className="h-3 bg-white/25"
                />
              </div>
            ))}
            <Link
              to="/compare"
              search={{ a: d.driverId, b: tm.driverId }}
              className="mt-6 inline-block text-[13px] text-muted-foreground underline hover:text-foreground"
            >
              Full comparison
            </Link>
          </Panel>
        )}
        <Panel title="Current form">
          <dl>
            {[
              [
                "Average finish, last 5",
                form.drv_avg_finish_5 != null
                  ? form.drv_avg_finish_5.toFixed(1)
                  : "–",
              ],
              ["Podium rate, last 10", pct(form.drv_podium_rate_10)],
              ["Retirement rate, last 10", pct(form.drv_dnf_rate_10)],
              [
                "Places gained per race, last 10",
                form.drv_positions_gained_10 != null
                  ? form.drv_positions_gained_10.toFixed(1)
                  : "–",
              ],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-baseline justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0"
              >
                <dt className="text-[14px] text-muted-foreground">{k}</dt>
                <dd className="stat text-[24px]">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel
          title="Best circuits"
          className={tm ? undefined : "lg:col-span-2"}
        >
          <table className="data-table">
            <thead>
              <tr>
                <th className="!pl-0">Race</th>
                <th className="text-right">Starts</th>
                <th className="text-right">Wins</th>
                <th className="text-right">Podiums</th>
                <th className="text-right">Best</th>
              </tr>
            </thead>
            <tbody className="stat">
              {d.circuits.slice(0, 7).map((r) => (
                <tr key={r.race}>
                  <td className="!pl-0 font-sans">
                    {r.race.replace(" Grand Prix", "")}
                  </td>
                  <td className="text-right">{r.starts}</td>
                  <td className="text-right">{r.wins}</td>
                  <td className="text-right">{r.podiums}</td>
                  <td className="text-right">{r.best ? `P${r.best}` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <p className="mt-10">
        <Link
          to="/drivers"
          className="text-[14px] text-muted-foreground underline hover:text-foreground"
        >
          All drivers
        </Link>
      </p>
    </Page>
  );
}
