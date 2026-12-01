import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  LoadState,
  Page,
  Portrait,
  Reveal,
  Segmented,
  Stripe,
  Title,
} from "@/components/kit";
import { useData, type DriverSummary } from "@/lib/data";
import { livery } from "@/lib/teams";

export const Route = createFileRoute("/drivers/")({
  head: () => ({
    meta: [
      { title: "Drivers — Lights Out" },
      {
        name: "description",
        content:
          "Every Formula 1 driver since 2014 with starts, wins and podiums.",
      },
    ],
  }),
  component: Drivers,
});

type Sort = "wins" | "podiums" | "starts" | "name";

function DriverCard({ d }: { d: DriverSummary }) {
  const l = livery(d.team);
  return (
    <Link
      to="/drivers/$id"
      params={{ id: String(d.driverId) }}
      className="glass lift group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl p-5"
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: l.primary }}
      />
      <span
        aria-hidden
        className="display stat pointer-events-none absolute -right-2 -top-4 select-none text-[120px] opacity-25 transition-opacity duration-300 group-hover:opacity-50"
        style={{ color: l.primary }}
      >
        {d.number ?? ""}
      </span>
      <div className="relative">
        <p className="stat text-[13px] text-muted-foreground">{d.code}</p>
        <h2 className="display mt-1 text-[26px] leading-none">{d.name}</h2>
        <p className="mt-2 text-[13px] text-muted-foreground">{d.team}</p>
      </div>
      <dl className="relative grid grid-cols-3 gap-2">
        {(
          [
            ["Wins", d.wins],
            ["Podiums", d.podiums],
            ["Starts", d.starts],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dd className="stat text-[20px] leading-none">{v}</dd>
            <dt className="mt-1.5 text-[12px] text-muted-foreground">{k}</dt>
          </div>
        ))}
      </dl>
    </Link>
  );
}

function Drivers() {
  const q = useData<DriverSummary[]>("drivers/index.json");
  const [s, setS] = useState("");
  const [show, setShow] = useState<"active" | "all">("active");
  const [sort, setSort] = useState<Sort>("wins");
  const list = useMemo(() => {
    const t = s.trim().toLowerCase();
    return (q.data ?? [])
      .filter(
        (d) =>
          (show === "all" || d.active || t) &&
          (!t ||
            d.name.toLowerCase().includes(t) ||
            d.code?.toLowerCase().includes(t) ||
            d.team?.toLowerCase().includes(t)),
      )
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : b[sort] - a[sort] || b.podiums - a.podiums,
      );
  }, [q.data, s, show, sort]);
  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Reveal>
          <Title className="text-[clamp(44px,7vw,112px)]">Drivers</Title>
        </Reveal>
        <Link
          to="/compare"
          className="glass lift rounded-full px-5 py-2.5 text-[14px]"
        >
          Compare two drivers
        </Link>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <label className="min-w-64 flex-1 md:max-w-sm">
          <span className="sr-only">Search drivers</span>
          <input
            value={s}
            onChange={(e) => setS(e.target.value)}
            placeholder="Search by name, code or team"
            className="glass h-11 w-full rounded-full px-5 text-[15px] placeholder:text-dim"
          />
        </label>
        <Segmented
          id="drivers-show"
          label="Which drivers"
          value={show}
          onChange={setShow}
          options={[
            { value: "active", label: "On the grid now" },
            { value: "all", label: "All since 2014" },
          ]}
        />
        <Segmented
          id="drivers-sort"
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={[
            { value: "wins", label: "Wins" },
            { value: "podiums", label: "Podiums" },
            { value: "starts", label: "Starts" },
            { value: "name", label: "Name" },
          ]}
        />
      </div>
      <div className="mt-8">
        {!q.data ? (
          <LoadState error={q.error} onRetry={() => q.refetch()} rows={8} />
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">
            No driver matches “{s}”. Try a surname or a three-letter code.
          </p>
        ) : show === "active" && !s.trim() ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((d) => (
              <DriverCard key={d.driverId} d={d} />
            ))}
          </div>
        ) : (
          <ul className="glass divide-y divide-border overflow-hidden rounded-3xl">
            {list.map((d) => (
              <li key={d.driverId}>
                <Link
                  to="/drivers/$id"
                  params={{ id: String(d.driverId) }}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3 transition-colors hover:bg-white/[0.05] md:grid-cols-[auto_2fr_2fr_repeat(3,5rem)]"
                >
                  <Portrait number={d.number} team={d.team} />
                  <span>
                    <span className="block font-semibold">{d.name}</span>
                    <span className="text-[13px] text-muted-foreground md:hidden">
                      {d.team}
                    </span>
                  </span>
                  <span className="hidden items-center gap-2 text-[14px] text-muted-foreground md:flex">
                    <Stripe team={d.team} />
                    {d.team}
                    {!d.active && `, last raced ${d.lastSeason}`}
                  </span>
                  {(
                    [
                      ["Starts", d.starts],
                      ["Wins", d.wins],
                      ["Podiums", d.podiums],
                    ] as const
                  ).map(([k, v], j) => (
                    <span
                      key={k}
                      className={`stat text-right ${j < 2 ? "hidden md:block" : ""}`}
                    >
                      <span className="block font-sans text-[11px] text-dim">
                        {k}
                      </span>
                      {v}
                    </span>
                  ))}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}
