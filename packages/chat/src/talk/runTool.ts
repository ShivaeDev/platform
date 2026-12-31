import { Cause, Effect, Option, Schema } from "effect";
import type { Tool } from "effect/ai";
import type { Tells } from "#inBrowser.ts";
import { asJson } from "#talk/asJson.ts";

export interface Answer {
	readonly content: string;
	readonly isFailure: boolean;
}

export interface Asked {
	readonly id: string;
	readonly name: string;
	readonly params: string;
}

export type Handler<R> = (params: unknown, tells: Tells<unknown>) => Effect.Effect<unknown, { readonly message: string }, R>;

const readJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

const wentWrong = Effect.fnUntraced(function* (cause: Cause.Cause<{ readonly message: string }>) {
	const failure = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (failure === undefined) {
		yield* Effect.logError("A tool of the page did not work", cause);
	}
	return { content: failure?.message ?? "This did not work.", isFailure: true };
});

// Runs one call of the agent on the page. What went wrong goes to the agent too, because it can ask again in another way.
export function runTool<R>(tool: Tool.Any, handler: Handler<R>, { params }: Asked, tells: Tells<unknown>): Effect.Effect<Answer, never, R> {
	return Effect.gen(function* () {
		const json = yield* readJson(params === "" ? "{}" : params);
		const read = yield* Schema.decodeUnknownEffect(asJson(tool.parametersSchema))(json);
		const value = yield* handler(read, tells);
		const answer = yield* Schema.encodeEffect(asJson(tool.successSchema))(value);
		return { content: typeof answer === "string" ? answer : JSON.stringify(answer), isFailure: false };
	}).pipe(Effect.catchCause((cause) => (Cause.hasInterruptsOnly(cause) ? Effect.interrupt : wentWrong(cause))));
}
