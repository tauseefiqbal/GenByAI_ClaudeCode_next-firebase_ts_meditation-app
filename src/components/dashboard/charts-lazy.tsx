"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/display";

/** Recharts is large, so it loads after the rest of the page. */
const loading = () => <Skeleton className="h-96 rounded-3xl" />;
export const MinutesChart = dynamic(() => import("./charts").then((m) => m.MinutesChart), {
  ssr: false,
  loading,
});
export const StreakChart = dynamic(() => import("./charts").then((m) => m.StreakChart), {
  ssr: false,
  loading,
});
export const RankedBars = dynamic(() => import("./charts").then((m) => m.RankedBars), {
  ssr: false,
  loading,
});
