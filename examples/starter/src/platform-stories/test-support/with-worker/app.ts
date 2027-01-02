import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { app as starter } from "#server/app.ts";

// The app after it has grown, as deploy's guide "Give the jobs a worker of their own" changes it.
export const app = { ...starter, jobs: { ...starter.jobs, runIn: "worker" } } as const satisfies AppDescription;
