import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import type { AppDescription } from "#AppDescription.ts";

// What every app describes, for a story about something else.
export const plainApp = { auth: defineAuth({ options: {} }), database: {}, jobs: { runIn: "worker" } } as const satisfies AppDescription;
