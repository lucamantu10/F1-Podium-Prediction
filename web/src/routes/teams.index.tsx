import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LoadState, Page, Reveal, Segmented, Title } from "@/components/kit";
import { useData, type TeamSummary } from "@/lib/data";
import { livery } from "@/lib/teams";

export const Route = createFileRoute("/teams/")({
  head: () => ({
    meta: [
      { title: "Teams — Lights Out" },
      {
        name: "description",
        content:
          "Every Formula 1 team since 2014: wins, podiums, drivers and season-by-season results.",
      },
    ],
  }),
  component: Teams,
});

function TeamCard({ t }: { t: TeamSummary }) {
  const l = livery(t.name);
  return (
    <Link
      to="/teams/$id"
      params={{ id: String(t.constructorId) }}
      className="glass lift group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-3xl p-6"
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: l.primary, boxShadow: `0 0 28px ${l.primary}` }}
      />
      <span
        aria-hidden
        className="absolute -right-16 -top-16 size-56 rounded-full opacity-20 blur-3xl transition-opacity duration-300 group-hover:opacity-40"
        style={{ background: l.primary }}
      />
      <div className="relative">
        <h2 className="display text-[30px]">{t.name}</h2>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {t.active
            ? t.drivers.map((d) => d.name).join(", ")
            : `Raced ${t.firstSeason}–${t.lastSeason}`}
        </p>
      </div>
      <dl className="relative mt-8 grid grid-cols-3 gap-2">
        {(
          [
            ["Wins", t.wins],
            ["Podiums", t.podiums],
            ["Races", t.starts],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dd className="stat text-[24px] leading-none">{v}</dd>
            <dt className="mt-1.5 text-[12px] text-muted-foreground">{k}</dt>
          </div>
        ))}
      </dl>
    </Link>
  );
}

function Teams() {
  const q = useData<TeamSummary[]>("teams/index.json");
  const [show, setShow] = useState<"active" | "all">("active");
  const list = (q.data ?? []).filter((t) => show === "all" || t.active);
  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Reveal>
          <Title className="text-[clamp(44px,7vw,112px)]">Teams</Title>
          <p className="mt-4 text-[15px] text-muted-foreground">
            Figures count races since 2014.
          </p>
        </Reveal>
        <Segmented
          id="teams-show"
          label="Which teams"
          value={show}
          onChange={setShow}
          options={[
            { value: "active", label: "On the grid now" },
            { value: "all", label: "All since 2014" },
          ]}
        />
      </div>
      <div className="mt-10">
        {!q.data ? (
          <LoadState error={q.error} onRetry={() => q.refetch()} rows={6} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((t) => (
              <TeamCard key={t.constructorId} t={t} />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
