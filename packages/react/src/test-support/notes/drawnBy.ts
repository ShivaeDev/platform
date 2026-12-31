import { inject } from "vitest";

declare module "vitest" {
	interface ProvidedContext {
		readonly drawnBy: "effect-ui" | "react";
	}
}

// The same stories run once for each view library until the React one goes.
export const drawnBy = inject("drawnBy");

// How long a notice with a button stays: React's app chooses a minute, and with Effect UI the time is platform's.
export const NOTICE_SECONDS = drawnBy === "react" ? 60 : 15;
