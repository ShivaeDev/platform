import { Context, type Effect } from "effect";

export interface AccountHandOver {
	readonly handOver: (userId: string) => Effect.Effect<unknown, unknown>;
}

export const AccountHandOvers = Context.Reference<readonly AccountHandOver[]>("@shivaedev/identity/AccountHandOvers", { defaultValue: () => [] });
