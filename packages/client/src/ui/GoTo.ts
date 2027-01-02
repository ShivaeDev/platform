import { Effect, Option, Schema, Semaphore, Stream } from "effect";
import { Command, Router } from "effect/ui";
import { commandRuns } from "@shivaedev/contract/runningCommands.ts";
import { Behind } from "#ui/Behind.ts";
import { pathOf } from "#ui/pathOf.ts";

// To the address in place of this one, or after it. Where a page changes only its own search, such as while somebody types in it, that is
// in place, so "back" leads out of the page and the focus stays. A page says where it stands with `from`: one that somebody has left for
// another meanwhile, by a link in a panel that closes or by "back", takes them nowhere. `byAnchor` is for a page without our router: the link reaches
// the one of the app if it has one, and the browser follows it otherwise. Its address may come from a stranger.
export class GoTo extends Command.Service<GoTo>()("GoTo", {
	args: { from: Schema.optional(Schema.String), href: Schema.String, instead: Schema.optional(Schema.Boolean) },
}) {
	static readonly byAnchor = this.toLayer(({ href }) =>
		Effect.sync(() => {
			const link = document.body.appendChild(Object.assign(document.createElement("a"), { hidden: true, href }));
			if (link.protocol !== "javascript:") {
				link.click();
			}
			link.remove();
		}),
	);
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const router = yield* Router.Router;
			const behind = yield* Behind;
			// A browser goes back a moment later, and a letter typed until then would change the page that is left.
			const inTurn = yield* Semaphore.make(1);
			let own: string | undefined;
			function back(from: number) {
				const there = router.changes.pipe(
					Stream.filter(({ index }) => index !== from),
					Stream.take(1),
					Stream.runDrain,
					Effect.timeoutOption("1 second"),
				);
				return Effect.andThen(router.back, there);
			}
			return ({ from, href, instead }) =>
				Effect.suspend(() => {
					const { index, route } = router.location();
					const now = router.routes.print(route);
					if (from !== undefined && now !== from && now !== own) {
						return Effect.void;
					}
					const replace = instead ?? pathOf(href) === pathOf(now);
					own = Option.match(router.routes.parse(href), { onNone: () => undefined, onSome: router.routes.print });
					if (own === now && !href.includes("#")) {
						return Effect.void;
					}
					return replace && own !== undefined && behind.address() === own ? back(index) : Effect.asVoid(router.navigate(href, { replace }));
				}).pipe(inTurn.withPermits(1), (goes) =>
					Effect.acquireUseRelease(
						Effect.sync(commandRuns),
						() => goes,
						(ends) => Effect.sync(ends),
					),
				);
		}),
	);
}
