import { useClient } from "#client/useClient.ts";
import { Counter, Profile } from "#test/client-app/backend.ts";

declare module "#client/module.ts" {
	interface Register {
		readonly modules: readonly [ClientModule<never, never, { readonly tally: typeof Counter }>];
	}
}

export function useRegistered() {
	return useClient(Counter);
}

export function useUnregistered() {
	return useClient(Profile);
}
