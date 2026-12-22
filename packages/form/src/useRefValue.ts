import type * as AtomRef from "effect/reactivity/AtomRef";
import { useCallback, useSyncExternalStore } from "react";

// A stored draft can fill the form between a field's first render and its subscription, so the field reads its value again once it listens.
export function useRefValue<TValue>(ref: AtomRef.ReadonlyRef<TValue>): TValue {
	const subscribe = useCallback((listener: () => void) => ref.subscribe(listener), [ref]);
	function read() {
		return ref.value;
	}
	return useSyncExternalStore(subscribe, read, read);
}
