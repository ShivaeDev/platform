import { Context, Deferred, Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { inBrowser, type Tells } from "#inBrowser.ts";

const Steps = Schema.Struct({ steps: Schema.Int });

export class Refused extends Schema.TaggedError<Refused>()("Refused", { message: Schema.String }) {}

export const ServerTools = Toolkit.make(
	Tool.make("findNotes", {
		failure: Refused,
		failureMode: "return",
		parameters: Schema.Struct({ about: Schema.String }),
		success: Schema.Array(Schema.String),
	}),
	Tool.make("codeOf", { parameters: Schema.Struct({ door: Schema.String }), success: Schema.String }),
);

const PageTools = Toolkit.make(
	Tool.make("walk", { parameters: Steps, success: Steps }),
	Tool.make("publish", { parameters: Schema.Struct({ title: Schema.String }), success: Schema.Boolean }),
);

// A service of the app, which a tool of the page needs also when the person has left the page.
export class Pace extends Context.Service<Pace, number>()("@shivaedev/chat/test/Pace") {}

// Walks what it is asked. Backwards it refuses, 13 steps are a mistake in it, beyond 100 it never arrives, and from beyond 1000 it needs a while to come back.
const walk = Effect.fnUntraced(function* ({ steps }: typeof Steps.Type, tells: Tells<string>) {
	if (steps < 0) {
		return yield* Effect.fail({ message: "Nobody walks back" });
	}
	if (steps === 13) {
		return yield* Effect.die(new Error("Stumbled"));
	}
	if (steps > 100) {
		yield* tells("one step");
		return yield* Effect.never.pipe(Effect.onInterrupt(() => (steps > 1000 ? Effect.andThen(painted, painted) : Effect.void)));
	}
	return { steps: steps * (yield* Pace) };
});

const publish = Effect.fnUntraced(function* (_params: unknown, tells: Tells<Deferred.Deferred<boolean>>) {
	const answer = yield* Deferred.make<boolean>();
	yield* tells(answer);
	return yield* Deferred.await(answer);
});

export const pageTools = inBrowser(PageTools, { publish, walk });
