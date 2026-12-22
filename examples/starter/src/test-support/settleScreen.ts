import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type ScreenSurface, screenView } from "#test-support/screenState.ts";

export function settleScreen(engine: ScreenSurface, tell: (line: string) => void) {
	return Effect.suspend(() =>
		screenDriver({
			act: reactAct,
			...(engine.activity === undefined ? {} : { activity: engine.activity }),
			pending: () => engine.pending?.() ?? false,
			root: screenView(engine).container,
			tell,
			transport: engine.transport,
		}).settle(),
	);
}
