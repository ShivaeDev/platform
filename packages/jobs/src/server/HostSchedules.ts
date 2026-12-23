import { Context } from "effect";
import type { ScheduleDefinition } from "#server/definition.ts";

// Schedules that the application host runs by itself, so an admin page lists them beside the app's own queues.
export const HostSchedules = Context.Reference<readonly ScheduleDefinition[]>("@shivaedev/jobs/HostSchedules", { defaultValue: () => [] });
