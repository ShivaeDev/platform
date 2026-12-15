import { Effect } from "effect";
import { leaveApp, listen } from "#client/adapters/phoneCalls.ts";
import { closeDialog } from "#client/closeDialog.ts";

export const backGesture = Effect.gen(function* () {
	const fork = Effect.runForkWith(yield* Effect.context());
	yield* listen(({ app, history }) =>
		app.addListener("backButton", ({ canGoBack }) => {
			if (closeDialog()) {
				return;
			}
			if (canGoBack || history.canGoBack()) {
				window.history.back();
			} else {
				fork(leaveApp);
			}
		}),
	);
});
