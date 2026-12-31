import { Context, Effect, Layer, Scope } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Toaster } from "effect/ui/kit";
import type { NoticeKind } from "#ui/noticeView.ts";

interface Button {
	readonly label: string;
	readonly pending: boolean;
	readonly run: Effect.Effect<void>;
}

interface Posted {
	readonly button?: Omit<Button, "pending"> | undefined;
	readonly id: string;
	readonly kind: NoticeKind;
	readonly message: string;
}

const STAYS = 6000;
const STAYS_UNTIL_CLOSED = 0;
const STAYS_WITH_A_BUTTON = 15_000;

function timeoutOf(kind: NoticeKind, hasButton: boolean) {
	if (kind === "failure") {
		return STAYS_UNTIL_CLOSED;
	}
	return hasButton ? STAYS_WITH_A_BUTTON : STAYS;
}

// A toast holds plain data, so what its button does waits here under the toast's id.
export const noticeButtons = Atom.make<Readonly<Record<string, Button | undefined>>>({}).pipe(Atom.keepAlive);

// What the corner of the page tells somebody for as long as they are signed in. It outlives the page that caused it.
export class Notices extends Context.Service<
	Notices,
	{
		readonly answer: (id: string, words: string) => Effect.Effect<void>;
		readonly close: (id: string) => Effect.Effect<void>;
		readonly post: (notice: Posted) => Effect.Effect<void>;
		readonly press: (id: string) => Effect.Effect<void>;
	}
>()("@shivaedev/client/Notices") {
	static readonly layer = Layer.effect(
		this,
		Effect.gen(function* () {
			const registry = yield* AtomRegistry.AtomRegistry;
			const scope = yield* Scope.Scope;
			const toaster = yield* Toaster;
			function setButton(id: string, button: Button | undefined) {
				return Effect.sync(() => registry.set(noticeButtons, { ...registry.get(noticeButtons), [id]: button }));
			}
			return {
				answer: (id, words) =>
					Effect.andThen(
						Effect.suspend(() => {
							const button = registry.get(noticeButtons)[id];
							return button === undefined ? Effect.void : setButton(id, { ...button, pending: false });
						}),
						toaster.update({ description: words, id, timeout: STAYS_WITH_A_BUTTON }),
					),
				close: (id) => Effect.andThen(setButton(id, undefined), toaster.close(id)),
				post: ({ button, id, kind, message }) =>
					Effect.andThen(
						setButton(id, button && { ...button, pending: false }),
						toaster.add({
							id,
							priority: kind === "failure" ? "high" : "low",
							timeout: timeoutOf(kind, button !== undefined),
							title: message,
							type: kind,
						}),
					),
				press: (id) =>
					Effect.suspend(() => {
						const button = registry.get(noticeButtons)[id];
						if (button === undefined || button.pending) {
							return Effect.void;
						}
						const waits = Effect.andThen(setButton(id, { ...button, pending: true }), toaster.update({ id, timeout: STAYS_UNTIL_CLOSED }));
						return Effect.andThen(waits, Effect.forkIn(button.run, scope));
					}),
			};
		}),
	);
}
