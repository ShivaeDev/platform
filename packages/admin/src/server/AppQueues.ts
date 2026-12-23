import { Context } from "effect";
import type { JobsEntry } from "#jobs/entry.ts";

// Every queue and schedule that the app's registrations declare, which the host gives to the Jobs page.
export class AppQueues extends Context.Service<AppQueues, readonly JobsEntry[]>()("@shivaedev/admin/AppQueues") {}
