import { MotionGlobalConfig, useReducedMotion } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// three.js and the model are only downloaded when the helmet is shown.
const Stage = lazy(() => import("./HelmetStage"));

/** The driver's helmet in our own design, in their team colours and number. Drag to turn it. */
export function Helmet({
  primary,
  secondary,
  number,
  code,
  className,
}: {
  primary: string;
  secondary: string;
  number: number | null;
  code: string | null;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("aspect-square w-full", className)} role="img" aria-label={`Helmet in team colours${number != null ? `, number ${number}` : ""}. Drag to turn it.`}>
      <Suspense fallback={null}>
        <Stage primary={primary} secondary={secondary} number={number} code={code} active={visible} drift={!reduce && !MotionGlobalConfig.skipAnimations} />
      </Suspense>
    </div>
  );
}
