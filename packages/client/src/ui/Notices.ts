import { Context, Effect, Layer, Record, Scope } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Toaster } from "effect/ui/kit";
import { takeNewerPage } from "@shivaedev/contract/newerPage.ts";

interface NoticeButton {
	readonly label: string;
	readonly pending: boolean;
	readonly run: Effect.Effect<void>;
}

interface NoticeLink {
	readonly href: string;
	readonly label: string;
}

type Pressed = NoticeButton | NoticeLink | "newerPage";

interface Posted {
	readonly button?: Omit<NoticeButton, "pending"> | NoticeLink | "newerPage" | undefined;
	readonly id: string;
	readonly kind: "failure" | "news" | "newVersion" | "success";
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
	readonly button?: Pressed | undefined;
}
type OpenNotices = Readonly<Record<string, OpenNotice>>;

// The notices that stand in the corner. A toast holds plain data, so what its button does waits here under the toast's id.
export const openNotices = Atom.make<OpenNotices>({}).pipe(Atom.keepAlive);
export const successes = Atom.make(0).pipe(Atom.keepAlive);

export class Notices extends Context.Service<
	Notices,
	{
		readonly failed: (id: string, why: string) => Effect.Effect<void>;
		readonly isOpen: (id: string) => boolean;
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
			function offersAgain(id: string) {
				const button = buttonOf(id);
				return typeof button === "object" && "run" in button ? open(id, { button: { ...button, pending: false } }) : Effect.void;
			}
			function open(id: string, notice: OpenNotice) {
				return Effect.sync(() => registry.set(openNotices, { ...registry.get(openNotices), [id]: { ...registry.get(openNotices)[id], ...notice } }));
			}
			function close(id: string) {
				return Effect.andThen(
					Effect.sync(() => registry.set(openNotices, Record.remove(registry.get(openNotices), id))),
					toaster.close(id),
				);
			}
			return {
				close,
				failed: (id, why) =>
					Effect.andThen(
						Effect.suspend(() => offersAgain(id)),
						toaster.update({ description: why, id, priority: "high", timeout: STAYS_UNTIL_CLOSED, type: "failure" }),
					),
				isOpen: (id) => id in registry.get(openNotices),
				post: Effect.fnUntraced(function* (posted) {
					const { button, id, kind, message } = posted;
					if (kind === "success") {
						registry.update(successes, (count) => count + 1);
					}
					yield* open(id, { button: typeof button === "object" && "run" in button ? { ...button, pending: false } : button });
					yield* toaster.add({
						id,
						priority: kind === "failure" ? "high" : "low",
						timeout: timeoutOf(posted),
						title: message,
						type: kind,
					});
				}),
				press: (id) =>
					Effect.suspend(() => {
						const button = buttonOf(id);
						if (button === "newerPage") {
							return Effect.sync(() => registry.set(takeNewerPage, undefined));
						}
						if (button !== undefined && "href" in button) {
							return close(id);
						}
						if (button === undefined || button.pending) {
							return Effect.void;
						}
						// A screen reader hears the same words again only when they come back, and they come back with "high" when this fails too.
						const calm = toaster.update({ id, priority: "low", timeout: STAYS_UNTIL_CLOSED });
						const waits = Effect.andThen(open(id, { button: { ...button, pending: true } }), calm);
						return Effect.andThen(waits, Effect.forkIn(button.run, scope));
					}),
			};
		}),
	);
}
