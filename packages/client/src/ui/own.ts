import { Result } from "effect";
import { reportBrowserError } from "#adapters/browserErrors.ts";

let latest = "";

function report(crash: unknown) {
	if (String(crash) !== latest) {
		latest = String(crash);
		reportBrowserError("error", crash);
	}
}

// Asks a function of the app what an answer says or does. The host hears of one that crashes, once for the many times that a view asks. It must
// not take the pressed control along, or hide that the server saved or refused something.
export function own<T>(asks: () => T): T | undefined {
	return Result.getOrUndefined(Result.mapError(Result.try(asks), report));
}
