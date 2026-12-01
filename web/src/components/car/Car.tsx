import { MotionGlobalConfig, useReducedMotion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { carModel } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { CarSilhouette } from "./CarSilhouette";
import type { CarMarkings, CarView } from "./CarStage";

// three.js and the model are only downloaded when a car is actually shown.
const Stage = lazy(() => import("./CarStage"));

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** The 3D car, painted in `accent`. Falls back to the drawn silhouette without WebGL. */
export function Car({
  accent = "#a9acb3",
  view = "three-quarter",
  className,
  label,
  entrance,
  markings,
  team,
}: {
  accent?: string;
  view?: CarView;
  className?: string;
  label?: string;
  /** Drive in from the side when first shown. */
  entrance?: boolean;
  markings?: CarMarkings;
  /** Show the team's own car (real livery) when we have its model. */
  team?: string | null;
}) {
  const src = carModel(team);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [gl] = useState(hasWebGL);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Render frames only while the car is on screen.
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const fallback = (
    <div className="flex h-full items-center">
      <CarSilhouette accent={accent} className="w-full" />
    </div>
  );
  return (
    <div ref={ref} className={cn("aspect-[16/9] w-full", className)} role="img" aria-label={label ?? "Formula car, drag to turn it"}>
      {gl ? (
        <Suspense fallback={fallback}>
          <Stage accent={accent} view={view} active={visible} drift={!reduce && !MotionGlobalConfig.skipAnimations} entrance={entrance} markings={markings} src={src} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  );
}
