"use client";

import { MotionConfig } from "motion/react";
import { useSyncExternalStore } from "react";

/** Disables transform/layout animations for visitors who prefer reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const noop = () => () => {};
/** false during SSR and hydration, true afterwards — for values the server cannot know. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}
