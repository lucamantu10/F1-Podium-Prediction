import { Link, useLocation } from "@tanstack/react-router";
import { animate, AnimatePresence, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CircuitPhoto } from "@/lib/circuits";
import { livery } from "@/lib/teams";
import { cn } from "@/lib/utils";

/* ---------- Logo: the start gantry, five red lights ---------- */
export function LogoMark({ lit = 5, className }: { lit?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 16" className={className} aria-hidden>
      <rect width="64" height="16" rx="8" fill="#141416" stroke="rgba(255,255,255,0.12)" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={8 + i * 12} cy="8" r="4" fill={i < lit ? "var(--signal)" : "#2b2b2f"} />
      ))}
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight" aria-label="Lights Out home">
      <LogoMark className="h-3.5 w-14" />
      <span className="hidden sm:inline">Lights Out</span>
    </Link>
  );
}

/* ---------- Buttons: white pill CTA, glass secondary ---------- */
type BtnProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> & {
  variant?: "primary" | "ghost";
};

export function Btn({ children, variant = "primary", className, ...rest }: BtnProps) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-semibold transition-colors disabled:opacity-40",
        variant === "primary" ? "bg-primary text-primary-foreground hover:bg-white" : "glass text-foreground hover:bg-white/10",
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function LinkPill({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-[15px] font-semibold text-primary-foreground transition hover:-translate-y-px hover:bg-white",
        className,
      )}
    >
      {children}
    </Link>
  );
}

/* ---------- Floating pill navigation ---------- */
export const NAV = [
  { to: "/predict", label: "Predict" },
  { to: "/championship", label: "Championship" },
  { to: "/drivers", label: "Drivers" },
  { to: "/teams", label: "Teams" },
  { to: "/seasons", label: "Seasons" },
  { to: "/model", label: "Accuracy" },
] as const;

export function PillNav() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40">
      {/* a soft fade so content scrolling underneath stays out of the way */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#060607]/90 via-[#060607]/50 to-transparent" />
      <div className="pointer-events-auto relative mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 pt-4 md:px-8 md:pt-6">
        <Wordmark />
        <nav aria-label="Main" className="glass hidden items-center gap-1 rounded-full p-1.5 lg:flex">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "relative rounded-full px-4 py-2 text-[14px] transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", duration: 0.45, bounce: 0.15 }} />}
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/predict" className="hidden h-10 items-center rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition hover:bg-white md:inline-flex">
            Next race
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="glass flex h-10 w-10 items-center justify-center rounded-full lg:hidden"
          >
            <span className="relative block h-3 w-4">
              <span className={cn("absolute left-0 h-px w-4 bg-foreground transition", open ? "top-1.5 rotate-45" : "top-0")} />
              <span className={cn("absolute left-0 h-px w-4 bg-foreground transition", open ? "top-1.5 -rotate-45" : "top-3")} />
            </span>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Main"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass-strong pointer-events-auto mx-4 mt-3 flex flex-col rounded-3xl p-2 lg:hidden"
          >
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 text-[16px] hover:bg-white/10">
                {n.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

/** Kept name for older imports. */
export const AppNav = PillNav;

export function Footer({ photo }: { photo?: CircuitPhoto | null }) {
  return (
    <footer className="relative z-[1] mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pb-10 pt-6 text-[13px] text-dim md:flex-row md:items-end md:justify-between md:px-8">
      <p className="max-w-2xl">
        Lights Out is an unofficial fan project and is not associated with the Formula One group of companies. Race data from the Ergast archive and the
        Jolpica API. Predictions are model estimates, not betting advice.
      </p>
      <p className="max-w-md md:text-right">
        3D: 2026 team cars by{" "}
        <a className="underline hover:text-foreground" href="https://sketchfab.com/Tyler_Dave" rel="noreferrer" target="_blank">
          Dave Love (Tyler_Dave)
        </a>
        , “F1 2026 concept” by{" "}
        <a className="underline hover:text-foreground" href="https://sketchfab.com/3d-models/f1-2026-concept-polygon-model-ea3bde709b1e4dc9b0ec8557d106ed42" rel="noreferrer" target="_blank">
          Qvist_Designs
        </a>{" "}
        and “F1 helmet” by{" "}
        <a className="underline hover:text-foreground" href="https://sketchfab.com/3d-models/f1-helmet-6f8b2128689f4dbfaed289eb5dd4b911" rel="noreferrer" target="_blank">
          SABLE
        </a>
        , all{" "}
        <a className="underline hover:text-foreground" href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer" target="_blank">
          CC BY 4.0
        </a>
        , compressed; the concept car and helmet repainted. Team names and liveries belong to their owners. Photo: “{photo?.title ?? "Yas Marina circuit by night"}” by{" "}
        <a className="underline hover:text-foreground" href={photo?.page ?? "https://commons.wikimedia.org/wiki/File:Yas_Marina_circuit_by_night.jpg"} rel="noreferrer" target="_blank">
          {photo?.author ?? "JiteshJagadish"}
        </a>
        ,{" "}
        <a className="underline hover:text-foreground" href={photo?.licenseUrl || "https://creativecommons.org/licenses/by/2.0"} rel="noreferrer" target="_blank">
          {photo?.license ?? "CC BY 2.0"}
        </a>
        , darkened. Flags: flag-icons (MIT). Circuit outlines:{" "}
        <a className="underline hover:text-foreground" href="https://github.com/bacinger/f1-circuits" rel="noreferrer" target="_blank">
          bacinger/f1-circuits
        </a>
        .
      </p>
    </footer>
  );
}

/** A thin red line along the top that fills as you scroll down the page. */
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-[var(--signal)] shadow-[0_0_10px_var(--signal)]" style={{ scaleX: x }} />;
}

/**
 * The fixed backdrop: a photo (the circuit's own on race pages) that drifts
 * slowly and settles as you scroll, with the country's flag as a soft wash of colour.
 */
export function Backdrop({ photo, flag, hero }: { photo?: string | null; flag?: string | null; hero?: boolean }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 2000], [0, reduce ? 0 : -90]);
  const scale = useTransform(scrollY, [0, 1200], [reduce ? 1 : 1.08, 1]);
  return (
    <div aria-hidden className={cn("track-backdrop", hero && "is-hero", photo && "has-photo")}>
      <motion.div
        key={photo ?? "default"}
        className="track-photo"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.23, 1, 0.32, 1] }}
        style={{ y, scale, ...(photo ? { backgroundImage: `url("${photo}")` } : {}) }}
      />
      {flag && (
        <motion.img
          key={flag}
          src={flag}
          alt=""
          className="track-flag"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.6, ease: [0.23, 1, 0.32, 1] }}
        />
      )}
    </div>
  );
}

export function Page({
  children,
  className,
  accent,
  photo,
  flag,
}: {
  children: ReactNode;
  className?: string;
  accent?: string;
  /** Circuit photo for race pages, with its credit. */
  photo?: CircuitPhoto | null;
  flag?: string | null;
}) {
  return (
    <div
      className={cn("grain relative min-h-screen text-foreground", accent ? "team-stage" : "night-stage")}
      style={accent ? ({ "--accent": accent } as React.CSSProperties) : undefined}
    >
      <ScrollProgress />
      <Backdrop photo={photo?.src} flag={flag} />
      <PillNav />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={cn("relative mx-auto max-w-[1440px] px-4 pb-24 pt-28 md:px-8 md:pt-36", className)}
      >
        {children}
      </motion.main>
      <Footer photo={photo} />
    </div>
  );
}

/* ---------- Glass stat chip ---------- */
export function StatChip({ value, label, className }: { value: ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("glass rounded-2xl px-4 py-3", className)}>
      <p className="stat text-[22px] leading-none text-foreground">{value}</p>
      <p className="mt-1.5 text-[13px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

/* ---------- Loading / errors ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-2xl", className)} aria-hidden />;
}

export function LoadState({ error, onRetry, rows = 4 }: { error?: unknown; onRetry?: () => void; rows?: number }) {
  if (error)
    return (
      <div role="alert" className="glass rounded-3xl p-8">
        <p className="text-xl font-semibold">The data didn't load.</p>
        <p className="mt-1 text-muted-foreground">{error instanceof Error ? error.message : "Network error"}</p>
        {onRetry && (
          <Btn className="mt-6" onClick={onRetry}>
            Try again
          </Btn>
        )}
      </div>
    );
  return (
    <div className="space-y-4" aria-busy>
      <Skeleton className="h-16 w-2/3" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

/* ---------- Motion helpers ---------- */
export function Reveal({
  children,
  i = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  i?: number;
  className?: string;
  as?: "div" | "section";
}) {
  const reduce = useReducedMotion();
  const C = as === "section" ? motion.section : motion.div;
  return (
    <C
      className={className}
      initial={reduce ? false : { opacity: 0, y: 48, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1, delay: i * 0.07, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </C>
  );
}

export function CountUp({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, value, reduce]);
  return (
    <span ref={ref} className="tnum">
      {(reduce ? value : v).toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

/* ---------- Driver identity ---------- */
export function Portrait({ number, team, size = 44 }: { number: number | null; team: string | null; size?: number }) {
  const l = livery(team);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0">
      <circle cx="24" cy="24" r="23" fill="#121214" stroke="rgba(255,255,255,0.1)" />
      <path d="M10 30 C10 17 18 10 27 10 C36 10 40 17 40 26 L40 32 C40 36 37 38 33 38 L15 38 C12 38 10 36 10 33 Z" fill={l.primary} />
      <path d="M17 22 L39 22 L39 28 L20 28 C18 28 17 26 17 25 Z" fill="#0a0a0b" opacity="0.85" />
      <text x="26" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0a0a0b" style={{ fontFamily: "Inter Tight" }}>
        {number ?? ""}
      </text>
    </svg>
  );
}

export function Stripe({ team, className }: { team: string | null; className?: string }) {
  return <span aria-hidden className={cn("inline-block w-1 shrink-0 rounded-full", className ?? "h-5")} style={{ background: livery(team).primary }} />;
}

export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="glass h-11 min-w-[8rem] rounded-full px-4 text-[15px] text-foreground [&>option]:bg-[#141416]"
      >
        {children}
      </select>
    </label>
  );
}

/* ---------- Dashboard pieces ---------- */
export function Panel({
  title,
  hint,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 56, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
      className={cn("glass min-w-0 rounded-3xl p-5 md:p-7", className)}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="display text-[24px] md:text-[28px]">{title}</h2>}
            {hint && <p className="mt-1.5 max-w-[60ch] text-[13px] text-muted-foreground">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </motion.section>
  );
}

/** A small set of exclusive choices; the white pill slides to the picked one. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  id,
  className,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  id: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-3xl bg-white/5 p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn("relative rounded-full px-3.5 py-1.5 text-[13px] transition-colors", on ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {on && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", duration: 0.4, bounce: 0.15 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const TONE = { good: "var(--good)", warn: "var(--warn)", bad: "var(--signal)", neutral: "var(--dim)" } as const;
export type Tone = keyof typeof TONE;

/** Status as a dot plus words, so it never relies on colour alone. */
export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-white/[0.04] px-2.5 py-1 text-[12px] text-foreground">
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: TONE[tone], boxShadow: tone === "neutral" ? undefined : `0 0 8px ${TONE[tone]}` }} />
      {children}
    </span>
  );
}

/** Podium places called out of three, as three lamps. */
export function Hits({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`${n} of 3 podium places called`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn("size-2.5 rounded-full", i < n ? "bg-foreground" : "border border-white/25")} />
      ))}
    </span>
  );
}

export function Sparkline({ values, reference, className }: { values: number[]; reference?: number[]; className?: string }) {
  const all = [...values, ...(reference ?? [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const W = 120;
  const H = 36;
  const pts = (v: number[]) => v.map((y, i) => `${(i / Math.max(1, v.length - 1)) * W},${H - 3 - ((y - lo) / (hi - lo || 1)) * (H - 6)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("h-9 w-full", className)} preserveAspectRatio="none" aria-hidden>
      {reference && <polyline points={pts(reference)} fill="none" stroke="var(--dim)" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
      <polyline points={pts(values)} fill="none" stroke="var(--foreground)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A horizontal bar for a 0–1 share. Resizes smoothly when the value changes. */
export function Meter({ value, color = "var(--foreground)", className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-white/[0.06]", className)}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={false}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      />
    </div>
  );
}

/** A display headline whose words rise from behind a mask, one after another. */
export function Title({ children, className, delay = 0 }: { children: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const lines = children.split("\n");
  let w = 0;
  return (
    <h1 className={cn("display", className)} aria-label={children.replace(/\n/g, " ")}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden className="block">
          {line.split(" ").map((word, wi, arr) => {
            const k = w++;
            return (
              <span key={wi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={reduce ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.95, delay: delay + k * 0.06, ease: [0.23, 1, 0.32, 1] }}
                >
                  {word}
                  {wi < arr.length - 1 ? "\u00a0" : ""}
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
