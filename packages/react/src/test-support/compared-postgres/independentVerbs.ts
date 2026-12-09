import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { openScreen } from "#test/compared-postgres/openScreen.ts";
import type { Engine } from "#test/compared-postgres/story.ts";

export function independentVerbs(engine: Engine) {
	return {
		allowRead: () =>
			Effect.sync(() => {
				engine.host.control.allowed = true;
			}),
		independentShows: (title: string) =>
			Effect.promise(() =>
				reactAct(async () => {
					const screen = engine.other.screen;
					if (screen === undefined) {
						throw new Error("Open the independent screen first");
					}
					await Effect.runPromise(
						until(
							AtomRegistry.toStreamResult(screen.registry, engine.client.api.api.independent.query()),
							(rows) => rows.some((note) => note.title === title),
							{ name: "independent subscription result" },
						),
					);
				}),
			),
		openIndependent: () =>
			Effect.gen(function* () {
				const screen = yield* openScreen(engine.client, "independent");
				engine.other.screen = screen;
				yield* Effect.promise(() =>
					reactAct(async () => void (await Effect.runPromise(AtomRegistry.getResult(screen.registry, engine.client.api.api.independent.query())))),
				);
			}),
	};
}
