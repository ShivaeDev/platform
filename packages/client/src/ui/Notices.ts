import { Context, Effect, Layer, Record, Scope } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Toaster } from "effect/ui/kit";
import { takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import type { NoticeKind } from "#ui/noticeView.ts";

interface NoticeButton {
	readonly label: string;
	readonly pending: boolean;
	readonly run: Effect.Effect<void>;
}

type Pressed = NoticeButton | "newerPage";

interface Posted {
	readonly about?: "newVersion" | undefined;
	readonly button?: Omit<NoticeButton, "pending"> | "newerPage" | undefined;
	readonly id: string;
	readonly kind: NoticeKind;
	readonly message: string;
	readonly stays?: boolean | undefined;
}

const STAYS = 6000;
const STAYS_UNTIL_CLOSED = 0;
const STAYS_WITH_A_BUTTON = 15_000;

function timeoutOf({ button, kind, stays }: Posted) {
	if (stays === true || kind === "failure" || button === "newerPage") {
		return STAYS_UNTIL_CLOSED;
	}
	return button === undefined ? STAYS : STAYS_WITH_A_BUTTON;
}

interface OpenNotice {
	readonly about?: "newVersion" | undefined;
	readonly button?: Pressed | undefined;
}
type OpenNotices = Readonly<Record<string, OpenNotice>>;

// The notices that stand in the corner. A toast holds plain data, so what its button does waits here under the toast's id.
export const openNotices = Atom.make<OpenNotices>({}).pipe(Atom.keepAlive);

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
			yield* Effect.addFinalizer(() => Effect.sync(() => registry.set(openNotices, {})));
			function buttonOf(id: string) {
				return registry.get(openNotices)[id]?.button;
			}
			function open(id: string, notice: OpenNotice) {
				return Effect.sync(() => registry.set(openNotices, { ...registry.get(openNotices), [id]: { ...registry.get(openNotices)[id], ...notice } }));
			}
			return {
				answer: (id, words) =>
					Effect.andThen(
						Effect.suspend(() => {
							const button = buttonOf(id);
							return button === undefined || button === "newerPage" ? Effect.void : open(id, { button: { ...button, pending: false } });
						}),
						toaster.update({ description: words, id, timeout: STAYS_WITH_A_BUTTON }),
					),
				close: (id) =>
					Effect.andThen(
						Effect.sync(() => registry.set(openNotices, Record.remove(registry.get(openNotices), id))),
						toaster.close(id),
					),
				post: (posted) => {
					const { about, button, id, kind, message } = posted;
					return Effect.andThen(
						open(id, { about, button: typeof button === "object" ? { ...button, pending: false } : button }),
						toaster.add({
							id,
							priority: kind === "failure" ? "high" : "low",
							timeout: timeoutOf(posted),
							title: message,
							type: kind,
						}),
					);
				},
				press: (id) =>
					Effect.suspend(() => {
						const button = buttonOf(id);
						if (button === "newerPage") {
							return Effect.sync(() => registry.set(takeNewerPage, undefined));
						}
						if (button === undefined || button.pending) {
							return Effect.void;
						}
						const waits = Effect.andThen(open(id, { button: { ...button, pending: true } }), toaster.update({ id, timeout: STAYS_UNTIL_CLOSED }));
						return Effect.andThen(waits, Effect.forkIn(button.run, scope));
					}),
			};
		}),
	);
}
