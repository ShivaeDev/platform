import { Effect, Fiber, Schema, Stream } from "effect";
import { Command, Router } from "effect/ui";
import { Behind } from "#ui/Behind.ts";

function pathOf(url: string) {
	return url.split(/[?#]/u, 1)[0];
}

// Back in the history, or to `href` for whoever has no page of the app behind them, or only sign-in, which would send them here again.
export class GoBack extends Command.Service<GoBack>()("GoBack", { args: { href: Schema.String } }) {
	static readonly for = (isForVisitors: (address: string) => boolean) =>
		this.toLayer(
			Effect.gen(function* () {
				const router = yield* Router.Router;
				const behind = yield* Behind;
				return ({ href }) => {
					const from = router.location().url;
					const back: Effect.Effect<Router.Outcome> = Effect.gen(function* () {
						const address = behind.address();
						const returns = address !== undefined && isForVisitors(address) && !isForVisitors(from);
						if (router.location().index === 0 || returns) {
							return yield* router.navigate(href);
						}
						// A browser goes back a moment after it was told to.
						const arrived = yield* Effect.forkChild(Stream.runHead(Stream.drop(router.changes, 1)), { startImmediately: true });
						const outcome = yield* router.back;
						if (outcome === "blocked") {
							return outcome;
						}
						yield* Fiber.join(arrived);
						return pathOf(router.location().url) === pathOf(from) ? yield* back : outcome;
					});
					return back;
				};
			}),
		);
}
