import { RegistryContext, useAtomSuspense } from "@effect/atom-react";
import { Duration, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect, useState } from "react";
import { type ConnectedClient, useConnection } from "#client/useConnectionStatus.ts";

function debounce<A>(value: A, millis: number, runtime: ConnectedClient["runtime"]) {
	const input = Atom.make({ changed: false, millis, value });
	const result = runtime
		.atom(
			(get) => {
				const next = get(input);
				return next.changed ? Effect.as(Effect.sleep(next.millis), next.value) : Effect.succeed(next.value);
			},
			{ initialValue: value },
		)
		.pipe(Atom.setIdleTTL(0));
	return { input, result };
}

export function useDebouncedValue<A>(value: A, duration: Duration.Input): A {
	const registry = useContext(RegistryContext);
	const { runtime } = useConnection();
	const millis = Duration.toMillis(duration);
	const [{ input, result }] = useState(() => debounce(value, millis, runtime));
	useEffect(() => {
		const previous = registry.get(input);
		if (!Object.is(previous.value, value) || previous.millis !== millis) {
			registry.set(input, { changed: true, millis, value });
		}
	}, [registry, input, value, millis]);
	return useAtomSuspense(result).value;
}
