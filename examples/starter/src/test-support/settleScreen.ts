import { Effect } from "effect";
import { act } from "react";
import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type ScreenSurface, screenView } from "#test-support/screenState.ts";

export function settleScreen(engine: ScreenSurface, tell: (line: string) => void, settled?: (state: ClientActivityState) => boolean) {
	return Effect.suspend(() =>
		screenDriver({
			act,
			...(engine.activity === undefined ? {} : { activity: engine.activity(settled) }),
			pending: () => engine.pending?.() ?? false,
			root: screenView(engine).container,
			tell,
			transport: engine.transport,
		}).settle(),
	);
}
