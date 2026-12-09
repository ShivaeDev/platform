import { Effect } from "effect";
import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type ScreenSurface, screenView } from "#test-support/screenState.ts";

export function settleScreen(engine: ScreenSurface, tell: (line: string) => void, settled?: (state: ClientActivityState) => boolean) {
	return Effect.suspend(() =>
		screenDriver({
			act: reactAct,
			...(engine.activity === undefined ? {} : { activity: engine.activity(settled) }),
			pending: () => engine.pending?.() ?? false,
			root: screenView(engine).container,
			tell,
			transport: engine.transport,
		}).settle(),
	);
}
