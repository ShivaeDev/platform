import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import type { NoticeDescriptor } from "#noticeTypes.ts";

export interface NoticeAction {
	readonly atom: Atom.AtomResultFn<void, unknown, unknown>;
	readonly label: ReactNode;
}
export type NoticeClock = Pick<Atom.AtomRuntime<never, unknown>, "atom">;
// A success reports what a command did, a rejection why the server refused it, a failure that the framework could not complete it.
export type NoticeKind = "failure" | "rejection" | "success";
export interface NoticeEntry {
	readonly about: string | undefined;
	readonly action?: { readonly label: ReactNode; readonly run: () => void } | undefined;
	readonly dismiss: () => void;
	readonly id: number;
	readonly kind: NoticeKind;
	readonly message: ReactNode;
	readonly release: () => void;
	readonly status: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
}
const idle = Atom.make(AsyncResult.initial<unknown, unknown>());
export function noticeEntry(
	registry: AtomRegistry.AtomRegistry,
	clock: NoticeClock,
	id: number,
	descriptor: Pick<NoticeDescriptor, "about" | "expiresIn" | "message">,
	remove: (id: number) => void,
	action: NoticeAction | undefined,
	kind: NoticeKind,
	pointedAt: () => boolean,
): NoticeEntry {
	let active = true;
	function answering() {
		return action !== undefined && registry.get(action.atom).waiting;
	}
	// A person started the action, so its answer ends it, not its notice, whose time starts again with that answer.
	function dismiss() {
		if (!active) {
			return;
		}
		active = false;
		remove(id);
		if (action === undefined || !answering()) {
			release();
			return;
		}
		const stop = registry.subscribe(action.atom, ({ waiting }) => {
			if (!waiting) {
				stop();
				unmount();
			}
		});
	}
	function run() {
		if (active && action && !answering()) {
			registry.set(action.atom, undefined);
		}
	}
	const { expiresIn } = descriptor;
	const expiry =
		expiresIn === undefined
			? undefined
			: clock
					.atom((get) =>
						action && get(action.atom).waiting
							? Effect.never
							: Effect.sleep(expiresIn).pipe(Effect.repeat({ while: pointedAt }), Effect.andThen(Effect.sync(dismiss))),
					)
					.pipe(Atom.setIdleTTL(0));
	const resource = Atom.make((get) => {
		if (action) {
			get.mount(action.atom);
		}
		if (expiry) {
			get.mount(expiry);
		}
		return true;
	}).pipe(Atom.setIdleTTL(0));
	const unmount = registry.mount(resource);
	function release() {
		active = false;
		if (action) {
			registry.set(action.atom, Atom.Interrupt);
		}
		unmount();
	}
	return {
		about: descriptor.about,
		action: action === undefined ? undefined : { label: action.label, run },
		dismiss,
		id,
		kind,
		message: descriptor.message,
		release,
		status: action?.atom ?? idle,
	};
}
