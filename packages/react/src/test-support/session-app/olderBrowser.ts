import { Effect } from "effect";
import { vi } from "vitest";
import { sessionApps } from "#test/session-app/story.tsx";

// Safari got URL.canParse with version 17 and URL.parse with version 18.
export const olderBrowser = sessionApps.trait("screen", "the browser is Safari 16.4, which has neither URL.parse nor URL.canParse", function* () {
	class OlderUrl extends URL {}
	Object.defineProperties(OlderUrl, { canParse: { value: undefined }, parse: { value: undefined } });
	vi.stubGlobal("URL", OlderUrl);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
});
