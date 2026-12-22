import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Effect } from "effect";
import { useContext, useEffect } from "react";
import { type ActiveClient, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { firstRoutesPending } from "#firstRoutesPending.ts";

export function useFirstSettled(client: ActiveClient): boolean {
	const activity = clientActivity(client);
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
