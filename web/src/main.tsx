import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { MotionGlobalConfig } from "framer-motion";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { routeTree } from "./routeTree.gen";
import "./styles.css";

// ?still renders every animation at its end state (screenshots, visual checks).
const still = new URLSearchParams(window.location.search).has("still");
if (still) MotionGlobalConfig.skipAnimations = true;

// Smooth, weighted scrolling with the wheel; touch scrolling stays native.
const lenis =
  still || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? null
    : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
if (lenis) {
  const raf = (t: number) => {
    lenis.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

const queryClient = new QueryClient();

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
});

// A new page starts at the top instead of gliding there.
router.subscribe("onResolved", ({ pathChanged }) => {
  if (pathChanged) lenis?.scrollTo(0, { immediate: true });
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
