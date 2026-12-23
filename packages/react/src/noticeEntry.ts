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
	descriptor: Pick<NoticeDescriptor, "message" | "expiresIn">,
	remove: (id: number) => void,
	action: NoticeAction | undefined,
	kind: NoticeKind,
): NoticeEntry {
	let active = true;
	function dismiss() {
		if (active) {
			remove(id);
			release();
		}
	}
	function run() {
		if (active && action && !registry.get(action.atom).waiting) {
			registry.set(action.atom, undefined);
		}
	}
	const expiry =
		descriptor.expiresIn === undefined
			? undefined
			: clock.atom(Effect.andThen(Effect.sleep(descriptor.expiresIn), Effect.sync(dismiss))).pipe(Atom.setIdleTTL(0));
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
		action: action === undefined ? undefined : { label: action.label, run },
		dismiss,
		id,
		kind,
		message: descriptor.message,
		release,
		status: action?.atom ?? idle,
	};
}
