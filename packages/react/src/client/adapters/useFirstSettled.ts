import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Effect } from "effect";
import { useContext, useEffect } from "react";
import { clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { useConnection } from "#client/useConnection.ts";
import { firstRoutesPending } from "#firstRoutesPending.ts";

export function useFirstSettled(): boolean {
	const activity = clientActivity(useConnection("useFirstSettled"));
	const registry = useContext(RegistryContext);
	useEffect(() => {
		let routed = registry.get(firstRoutesPending) === 0;
		function reveal() {
			if (routed) {
				Effect.runSync(activity.rendered);
			}
		}
		reveal();
		// StrictMode undoes and repeats the effects of a router above this screen, which lets its first route go for that moment only.
		const stop = registry.subscribe(firstRoutesPending, (pending) => {
			routed = pending === 0;
			queueMicrotask(reveal);
		});
		return () => {
			routed = false;
			stop();
		};
	}, [activity, registry]);
	return useAtomValue(activity.firstSettled);
}
