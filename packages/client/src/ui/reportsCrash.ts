import { Cause } from "effect";
import { reportBrowserError } from "#adapters/browserErrors.ts";

export function reportsCrash(cause: Cause.Cause<unknown>) {
	if (Cause.hasDies(cause)) {
		reportBrowserError("error", Cause.squash(cause));
	}
}
