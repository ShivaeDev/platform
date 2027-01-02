import { Cause, Context, Effect } from "effect";
import { reportBrowserError } from "#adapters/browserErrors.ts";

// Who hears why a command failed. By default the server of platform hears of crashes only.
export const FailureReport = Context.Reference<(cause: Cause.Cause<unknown>) => Effect.Effect<void>>("@shivaedev/client/FailureReport", {
	defaultValue: () => (cause) => (Cause.hasDies(cause) ? Effect.sync(() => reportBrowserError("error", Cause.squash(cause))) : Effect.void),
});
