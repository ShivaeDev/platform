import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type NoticeAction, type NoticeClock, type NoticeEntry, type NoticeKind, noticeEntry } from "#noticeEntry.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

export function noticeStore(registry: AtomRegistry.AtomRegistry, clock: NoticeClock) {
	const entries = Atom.make<readonly NoticeEntry[]>([]);
	let nextId = 0;
	let unmountEntries: (() => void) | undefined;
	function remove(id: number) {
		registry.set(
			entries,
			registry.get(entries).filter((entry) => entry.id !== id),
		);
	}
	const store = {
		active: false,
		// An open store keeps its entries mounted, so a registry without their node was disposed, which already tore down every
		// notice's resources, and reading it would throw: an app may dispose it in the same task its root unmounts the host.
		close: () => {
			store.active = false;
			const unmount = unmountEntries;
			unmountEntries = undefined;
			if (unmount === undefined || !registry.getNodes().has(entries)) {
				return;
			}
			for (const entry of registry.get(entries)) {
				entry.release();
			}
			registry.set(entries, []);
			unmount();
		},
		entries,
		open: () => {
			store.active = true;
			unmountEntries ??= registry.mount(entries);
		},
		publish: (descriptor: Pick<NoticeDescriptor, "about" | "expiresIn" | "message">, kind: NoticeKind, action?: NoticeAction) => {
			if (!store.active) {
				return undefined;
			}
			const entry = noticeEntry(registry, clock, nextId, descriptor, remove, action, kind);
			nextId += 1;
			registry.set(entries, [...registry.get(entries), entry]);
			return entry.dismiss;
		},
		registry,
	};
	return store;
}
export function publishNotice<R, E>(
	store: ReturnType<typeof noticeStore> | undefined,
	runtime: Atom.AtomRuntime<R, E>,
	descriptor: NoticeDescriptor<R> | undefined,
	kind: NoticeKind,
) {
	if (!(store?.active && descriptor)) {
		return undefined;
	}
	const action = descriptor.action;
	return store.publish(
		descriptor,
		kind,
		action === undefined
			? undefined
			: { atom: runtime.fn(() => Effect.withSpan(action.run, "ui.action", { root: true })).pipe(Atom.setIdleTTL(0)), label: action.label },
	);
}
