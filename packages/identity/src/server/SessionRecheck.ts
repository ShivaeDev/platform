import { Context, Effect } from "effect";

// The guard of a call provides it, and a live query's changes stream runs it before each update it sends. It answers with what the session says now.
// It never fails: once access is gone it waits for the guard, which ends the call with the declared refusal.
export const SessionRecheck = Context.Reference<Effect.Effect<Context.Context<never>>>("@shivaedev/identity/SessionRecheck", {
	defaultValue: () => Effect.succeed(Context.empty()),
});
