import { Effect } from "effect";
import { isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { connections, type Screen } from "#modules/notes/test-support/screenState.ts";
import { screenView } from "#test-support/screenState.ts";

export const settleQuery = Effect.fnUntraced(function* (engine: Screen) {
	if (engine.client.listHeld()) {
		yield* act(engine.client.listWaiting());
		return;
	}
	const view = screenView(engine);
	yield* screenDriver({
		act: reactAct,
		activity: connections(engine).activity(isClientIdle),
		root: view.container,
		tell: () => undefined,
	}).settle();
});
