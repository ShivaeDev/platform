import { Context, Effect } from "effect";

// Takes the name of an installed app that asked for a newer page. The host of an app with an admin area counts it there.
export const PhoneCount = Context.Reference<(name: string) => Effect.Effect<void>>("@shivaedev/contract/PhoneCount", {
	defaultValue: () => () => Effect.void,
});
