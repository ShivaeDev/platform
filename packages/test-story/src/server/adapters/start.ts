import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Tracer from "effect/Tracer";
import { type LooseDefinition, type LooseStory, type LooseTrait, seed } from "#server/adapters/seed.ts";
import type { FailureContext, StoryReport } from "#server/adapters/storyFailure.ts";
import { toldVerbs } from "#server/adapters/toldVerbs.ts";
import { callSite } from "#server/callSite.ts";
import { hooked } from "#server/hooked.ts";
import { narrate, narrateCreation } from "#server/narration.ts";
import { untold } from "#server/runningVerb.ts";
import { runUntil } from "#server/runUntil.ts";
import { StoryTell } from "#server/StoryTell.ts";

export const start = Effect.fnUntraced(function* <A>(
	definition: LooseDefinition,
	given: readonly LooseTrait[],
	context: FailureContext,
	body: (told: { readonly story: LooseStory }, stepBegins: () => void) => Effect.Effect<A, unknown, unknown>,
) {
	const engine = yield* hooked(definition.create).pipe(
		Effect.updateContext(Context.omit(Tracer.ParentSpan)),
		Effect.tapCause(() => narrateCreation(definition.name, context)),
	);
	const { narration, captureFailure } = yield* narrate({ engine, inspect: definition.inspect, name: definition.name }, context);
	let capture: (stack: string | undefined) => Effect.Effect<StoryReport, never, unknown> = captureFailure;
	function onFailure(cause: Cause.Cause<unknown>) {
		return capture(Cause.prettyErrors(cause)[0]?.stack);
	}
	const bodyEffect = Effect.context<unknown>().pipe(
		Effect.flatMap((services) => {
			capture = (stack) => captureFailure(stack).pipe(Effect.provideContext(services));
			const story: LooseStory = {
				apply: (traits) => seed(definition, engine, narration, traits, Effect.void, onFailure, false).pipe(Effect.provideContext(services)),
				engine,
				get lines() {
					return narration.lines.map(({ text }) => text);
				},
				runUntil: (until, options) => {
					const site = callSite();
					narration.visit(site);
					return runUntil(
						{ engine, name: definition.name, run: definition.run, tell: (line) => narration.tellAt(line, site) },
						(each) => untold(hooked(() => until(each))),
						options,
					).pipe(Effect.provideContext(services));
				},
				tell: narration.tell,
			};
			return body(
				Object.defineProperties(
					{ story },
					{
						...toldVerbs(definition.verbs(engine, story), narration),
						story: { configurable: false, enumerable: true, value: story, writable: false },
					},
				),
				() => {
					narration.at = undefined;
				},
			);
		}),
	);
	return yield* seed(definition, engine, narration, given, bodyEffect, onFailure).pipe(
		Effect.provideService(StoryTell, (line) => narration.tellAt(line, narration.at)),
	);
});
