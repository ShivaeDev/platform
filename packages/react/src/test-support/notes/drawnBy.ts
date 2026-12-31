import { inject } from "vitest";

declare module "vitest" {
	interface ProvidedContext {
		readonly drawnBy: "effect-ui" | "react";
	}
}

// The same stories run once for each view library until the React one goes.
export const drawnBy = inject("drawnBy");

export const NOTICE_SECONDS = drawnBy === "react" ? 60 : 15;

// A form of Effect UI says by itself which text may stay empty.
export function labelOf(label: string) {
	return drawnBy === "effect-ui" && label === "Text" ? "Text (optional)" : label;
}
