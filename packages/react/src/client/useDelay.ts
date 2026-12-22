import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Duration, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useCallback, useContext, useMemo } from "react";
import { useConnection } from "#client/useConnectionStatus.ts";

export function useDelay(duration: Duration.Input) {
	const { runtime } = useConnection();
	const registry = useContext(RegistryContext);
	const millis = Duration.toMillis(duration);
	const timer = useMemo(
		() => runtime.fn((complete: () => void) => Effect.andThen(Effect.sleep(millis), Effect.sync(complete))).pipe(Atom.setIdleTTL(0)),
		[runtime, millis],
	);
	const start = useCallback((complete: () => void) => registry.set(timer, complete), [registry, timer]);
	const result = useAtomValue(timer);
	const cancel = useCallback(() => registry.set(timer, Atom.Interrupt), [registry, timer]);
	return { cancel, pending: result.waiting, start };
}
