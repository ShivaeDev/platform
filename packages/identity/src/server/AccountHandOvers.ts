import { Context, type Effect } from "effect";

export const AccountHandOvers = Context.Reference<readonly ((userId: string) => Effect.Effect<unknown, unknown>)[]>(
	"@shivaedev/identity/AccountHandOvers",
	{
		defaultValue: () => [],
	},
);
