import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";
import {
	accepted,
	changed,
	changedFields,
	type Draft,
	type Entries,
	editedFields,
	merged,
	mergeObserved,
	type Origins,
	picked,
	untouched,
} from "#draftValues.ts";
import type { Persistence, StoredValues } from "#persistence.ts";
import { fromRef } from "#refs.ts";

export function draft<TValues extends Entries>(initial: TValues, persistence?: Persistence<TValues>) {
	const none: Entries = {};
	const state = AtomRef.make<Draft<TValues>>({ baseline: initial, current: initial, settled: none });
	// What each edited field held when it was last clean. The baseline cannot say it, because it follows the server while she edits.
	const origins = AtomRef.make<Origins<TValues>>({});
	const local = new Set<string>();
	const fromBefore = AtomRef.make(false);
	let opened = false;
	let previous = initial;
	let receiving = false;
	let refreshing = false;
	function withoutWriting(run: () => void) {
		receiving = true;
		run();
		receiving = false;
	}
	function growFrom(values: Origins<TValues>) {
		origins.set(picked(values, editedFields(state.value)));
	}
	function restore(restored: StoredValues<TValues> | undefined, late: boolean) {
		const held = state.value;
		const incoming = restored ? mergeObserved(restored.values, held.baseline, new Set(restored.edited)) : held.baseline;
		withoutWriting(() => state.update((value) => ({ ...value, current: mergeObserved(value.current, incoming, local) })));
		if (restored) {
			growFrom(mergeObserved<Origins<TValues>>(origins.value, restored.baseline, local));
		}
		// What she typed before the storage answered has replaced the stored draft, so the rest of that draft is stored again.
		if (restored && late && local.size > 0) {
			for (const name of restored.edited) {
				local.add(name);
			}
			store(state.value);
		}
		if (!opened) {
			opened = true;
			fromBefore.set(restored !== undefined && changed(state.value));
		}
		return local.size === 0;
	}
	const mounted = Atom.readable((get) => {
		if (persistence) {
			get.addFinalizer(persistence.observe(restore));
		}
	});
	function releaseCleanFields() {
		for (const name of local) {
			if (untouched(state.value, name)) {
				local.delete(name);
			}
		}
	}
	function store(value: Draft<TValues>, sameInput = refreshing) {
		persistence?.write({ ...value.baseline, ...origins.value }, value.current, editedFields(value), sameInput);
	}
	state.subscribe((value) => {
		growFrom({ ...previous, ...origins.value });
		if (!changed(value)) {
			fromBefore.set(false);
		}
		const before = previous;
		previous = value.current;
		if (!persistence || receiving) {
			return;
		}
		if (!refreshing) {
			for (const name of changedFields(before, value.current)) {
				local.add(name);
			}
		}
		releaseCleanFields();
		if (changed(value)) {
			store(value);
		} else {
			persistence.clear();
		}
	});
	const opensWithText = fromRef(fromBefore);
	const dirty = Atom.readable((get) => {
		get(mounted);
		get.addFinalizer(state.subscribe((value) => get.setSelf(changed(value))));
		return changed(state.value);
	});
	return {
		dirty,
		fromBefore: Atom.readable((get) => {
			get(mounted);
			return get(opensWithText);
		}),
		mounted,
		origins,
		receive: (incoming: TValues): void => {
			refreshing = true;
			state.update((held) => ({
				baseline: incoming,
				current: merged(held, incoming),
				settled: none,
			}));
			refreshing = false;
			releaseCleanFields();
		},
		revert: (): void => {
			state.update((held) => ({
				...held,
				current: held.baseline,
				settled: none,
			}));
		},
		submission: () => {
			const { baseline, current: submitted } = state.value;
			const sent = editedFields(state.value);
			const revision = persistence?.revision();
			return {
				accept: (incoming?: TValues): void => {
					withoutWriting(() => state.update((held) => accepted(held, baseline, submitted, incoming)));
					growFrom({ ...origins.value, ...picked(incoming ?? submitted, sent) });
					releaseCleanFields();
					if (changed(state.value)) {
						store(state.value, true);
					} else {
						const expected = revision?.();
						if (expected !== undefined) {
							persistence?.clear(expected);
						}
					}
				},
				values: submitted,
			};
		},
		values: state.prop("current"),
	};
}
