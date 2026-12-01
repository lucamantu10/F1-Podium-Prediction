import { motion, useReducedMotion } from "framer-motion";
import { CIRCUIT_BOX, useCircuitShape } from "@/lib/circuits";
import type { Circuit } from "@/lib/simulator";
import { cn } from "@/lib/utils";

/** The real outline of a circuit, traced once like a pen following the racing line. */
export function CircuitMap({ circuit, className }: { circuit: Circuit; className?: string }) {
  const shape = useCircuitShape(circuit);
  const reduce = useReducedMotion();
  if (!shape) return null;
  const start = shape.d.match(/^M([\d.]+) ([\d.]+)/);
  return (
    <figure className={cn("relative", className)}>
      <svg viewBox={CIRCUIT_BOX} className="w-full" role="img" aria-label={`Layout of ${shape.name}`}>
        <path d={shape.d} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinejoin="round" />
        <motion.path
          key={shape.id}
          d={shape.d}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: 2.2, ease: [0.77, 0, 0.175, 1] }, opacity: { duration: 0.3 } }}
        />
        {start && <circle cx={start[1]} cy={start[2]} r="6" fill="var(--signal)" stroke="var(--background)" strokeWidth="2" />}
      </svg>
      <figcaption className="mt-1 flex justify-between gap-4 text-[12px] text-dim">
        <span>{shape.name}</span>
        <span className="stat">{(shape.length / 1000).toFixed(3)} km</span>
      </figcaption>
    </figure>
  );
}
