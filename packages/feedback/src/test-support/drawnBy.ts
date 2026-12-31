import { inject } from "vitest";

declare module "vitest" {
	interface ProvidedContext {
		readonly drawnBy: "effect-ui" | "react";
	}
}

// The same stories run once for each view library until the React one goes.
export const drawnBy = inject("drawnBy");
