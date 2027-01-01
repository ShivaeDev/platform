import { send } from "@shivaedev/client/ui/send.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

// Each row starts without a choice, and only its command says whose it is.
export function rates(row: string, isRated: boolean) {
	return {
		onDone: says(row),
		runs: (to: "l" | null) => send(api.household.rename, { id: row, name: to ?? "none" }),
		value: isRated ? ("l" as const) : null,
	};
}
