import { Context, Effect } from "effect";

// Hears why a command failed, before the screen that sent it does. The app's session listens for a server that no longer knows who is there.
export const CommandRefused = Context.Reference<(error: unknown) => Effect.Effect<void>>("@shivaedev/contract/CommandRefused", {
	defaultValue: () => () => Effect.void,
});
