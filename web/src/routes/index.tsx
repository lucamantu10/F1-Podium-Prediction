import { createFileRoute, Link } from "@tanstack/react-router";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useRef } from "react";
import { Car } from "@/components/car/Car";
import {
  Backdrop,
  Footer,
  LinkPill,
  PillNav,
  Reveal,
  StatChip,
} from "@/components/kit";
import { fmtDate, pct, useData, type IndexFile } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lights Out — who makes the podium?" },
      {
        name: "description",
        content:
          "Formula 1 podium predictions from 10,000 simulated races, tested on every Grand Prix since 2014.",
      },
    ],
  }),
  component: Home,
});

const ease = [0.23, 1, 0.32, 1] as const;

const STEPS = [
  {
    title: "We read the weekend",
    text: "Where each driver qualified, how they and their team have been doing lately, and where they stand in the championship.",
  },
  {
    title: "We run the race 10,000 times",
    text: "Every run has its own luck: good starts, bad strategy, retirements. Strong cars still win most of them.",
  },
  {
    title: "You see the chances",
    text: "How often each driver ends up on the podium. Then change the weather or the grid and watch the odds move.",
  },
];

const PLACES = [
  {
    to: "/predict",
    title: "Predict a race",
    text: "The next Grand Prix, or any race since 2014.",
  },
  {
    to: "/championship",
    title: "Play out the season",
    text: "Who finishes where when the remaining races are run.",
  },
  {
    to: "/drivers",
    title: "Drivers",
    text: "Career, form and a car in their colours.",
  },
  {
    to: "/teams",
    title: "Teams",
    text: "Season by season, with their recent results.",
  },
] as const;

function Home() {
  const { data: index } = useData<IndexFile>("index.json");
  // The hero car is the championship leader's.
  const { data: champ } = useData<{ drivers: { team: string | null }[] }>("championship.json");
  const leaderTeam = champ?.drivers[0]?.team ?? null;
  const next = index?.nextRace ?? index?.latestRace;
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  // Scrolling away: the title lifts and the car grows slightly, as if the camera moves in.
  const carScale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, reduce ? 1 : 1.15],
  );
  const titleY = useTransform(
    scrollYProgress,
    [0, 1],
    ["0%", reduce ? "0%" : "-40%"],
  );
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <div className="night-stage grain relative min-h-screen overflow-hidden">
      <Backdrop hero />
      <PillNav />
      <section
        ref={ref}
        className="relative flex min-h-[100svh] flex-col px-4 pb-8 pt-28 md:px-8 md:pt-32"
      >
        <motion.div
          style={{ y: titleY, opacity: fade }}
          className="relative z-10 mx-auto w-full max-w-[1440px]"
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-[15px] text-muted-foreground"
          >
            {next ? (
              <>
                Next race: <span className="text-foreground">{next.name}</span>,{" "}
                {fmtDate(next.date)}
              </>
            ) : (
              "Loading the calendar…"
            )}
          </motion.p>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease }}
            className="display mt-4 text-[clamp(54px,9.2vw,168px)]"
          >
            Who makes
            <br />
            the podium?
          </motion.h1>
        </motion.div>

        {/* The car drives in from the right and stops in the middle of the screen. */}
        <motion.div
          style={{ scale: carScale }}
          className="relative -mx-4 mt-4 h-[44svh] min-h-64 md:-mx-8 lg:absolute lg:inset-x-0 lg:bottom-[13%] lg:top-[30%] lg:mx-0 lg:mt-0 lg:h-auto"
        >
          <div
            aria-hidden
            className="absolute inset-x-[18%] bottom-[8%] h-[30%] rounded-[50%] bg-white/[0.07] blur-3xl"
          />
          <span
            aria-hidden
            className="light-streak"
            style={{ top: "62%", animationDelay: "0.4s" }}
          />
          <span
            aria-hidden
            className="light-streak red"
            style={{
              top: "74%",
              animationDelay: "3.2s",
              animationDuration: "9s",
            }}
          />
          {champ && <Car view="hero" entrance team={leaderTeam} label={`${leaderTeam ?? "Formula"} car, drag to turn it`} className="relative aspect-auto h-full" />}
        </motion.div>

        <div className="relative z-10 mx-auto mt-auto grid w-full max-w-[1440px] items-end gap-5 pt-6 lg:grid-cols-[auto_1fr]">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease }}
            className="flex flex-wrap items-center gap-3"
          >
            <LinkPill to="/predict" className="h-14 px-9 text-[16px]">
              See the prediction
            </LinkPill>
            <a
              href="#how"
              className="glass inline-flex h-14 items-center rounded-full px-7 text-[15px] transition-colors hover:bg-white/10"
            >
              How it works
            </a>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.62, ease }}
            className="grid grid-cols-3 gap-2 lg:ml-auto lg:w-[560px] lg:gap-3"
          >
            <StatChip
              value={index ? pct(index.headline.podiumHitRate) : "–"}
              label="of podium places called right"
            />
            <StatChip
              value={index ? index.headline.racesBacktested : "–"}
              label="past races it was tested on"
            />
            <StatChip value="10,000" label="simulated races per prediction" />
          </motion.div>
        </div>
      </section>

      <section
        id="how"
        className="relative mx-auto max-w-[1440px] scroll-mt-28 px-4 py-20 md:px-8 md:py-28"
      >
        <Reveal>
          <h2 className="display max-w-4xl text-[clamp(36px,5vw,72px)]">
            A prediction you can play with
          </h2>
        </Reveal>
        <ol className="mt-10 grid gap-3 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} i={i}>
              <li className="glass h-full list-none rounded-3xl p-6 md:p-8">
                <span className="stat text-[14px] text-[var(--signal)]">
                  {i + 1}
                </span>
                <h3 className="display mt-4 text-[26px]">{s.title}</h3>
                <p className="mt-3 text-[15px] text-muted-foreground">
                  {s.text}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLACES.map((p) => (
            <Link key={p.to} to={p.to} className="glass lift rounded-3xl p-6">
              <h3 className="text-[17px] font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-[14px] text-muted-foreground">
                {p.text}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  );
}
