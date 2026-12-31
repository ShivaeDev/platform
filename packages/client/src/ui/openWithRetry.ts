import { Deferred, Effect, Exit, Layer, Schema, Scope } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { messageRoot } from "#ui/messageRoot.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Started: {} });

class StartAgain extends Command.Service<StartAgain>()("StartAgain", { success: Message }) {}

const CouldNotOpen = Html.component({ message: Message, model: Schema.Struct({ retrying: Schema.Boolean }), name: "CouldNotOpen" }).make({
	init: () => ({ retrying: false }),
	update: { Pressed: ($) => $.set({ retrying: true }).run(StartAgain.make()), Started: ($) => $.model },
	view: (h, { retrying }) =>
		h.p.attr("role", "alert").children(
			"The app could not open. If this happens again, restart your phone. ",
			h.button
				.attrs({ "aria-disabled": retrying ? "true" : undefined, type: "button" })
				.on("click", Message.Pressed())
				.children("Try again"),
		),
});

const asksForRetry = Effect.gen(function* () {
	const pressed = yield* Deferred.make<void>();
	const startAgain = StartAgain.toLayer(() => Effect.as(Deferred.succeed(pressed, undefined), Message.Started()));
	yield* BrowserHost.mountEffect(Component.provide(CouldNotOpen, startAgain), {}, messageRoot());
	yield* Deferred.await(pressed);
});

// Runs an app whose start can fail, such as an installed one, for as long as the page stands. After each failure the person can start it again.
export function openWithRetry<E>(app: Layer.Layer<never, E>): Effect.Effect<never> {
	return Effect.gen(function* () {
		const page = yield* Effect.scope;
		let failure: Scope.Closeable | undefined;
		while (true) {
			const attempt = yield* Scope.fork(page);
			const started = yield* Effect.exit(Layer.buildWithScope(app, attempt));
			if (failure !== undefined) {
				yield* Scope.close(failure, Exit.void);
			}
			if (Exit.isSuccess(started)) {
				return yield* Effect.never;
			}
			yield* Scope.close(attempt, started);
			yield* Effect.logError("The app did not start", started.cause);
			failure = yield* Scope.fork(page);
			yield* Scope.provide(asksForRetry, failure);
		}
	}).pipe(Effect.scoped);
}
