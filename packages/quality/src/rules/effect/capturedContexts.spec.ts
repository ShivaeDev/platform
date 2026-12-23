import { contextCapture } from "#rules/effect/contextCapture.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const BRIDGE = 'import { Effect } from "effect";\nEffect.runPromiseWith(context)(effect);\n';

const SHOP = {
	"src/adapters/run.ts": BRIDGE,
	"src/run.ts": `import { Context, Effect, Layer } from "effect";
import * as Fx from "effect/Effect";
import { runPromiseWith as run } from "effect/Effect";

const captured = Context.empty();
const { runForkWith: fork } = Fx;
const client = { runPromiseWith: (value: string) => value };

Effect.provide(effect, captured); // reported: Declare service requirements once and yield dependencies and the caller from the environment.
Effect.provideContext(effect, context); // reported
run(context)(effect); // reported
fork(context)(effect); // reported

Effect.provide(effect, Layer.empty);
client.runPromiseWith("input");
`,
	"src/test-support/run.ts": BRIDGE,
};

ruleStory.it(
	"effect/context-capture reports core code that provides a captured context, and accepts Layers, unrelated methods and bridges in adapters/ and test-support/",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(contextCapture);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
