import { expect } from "vitest";
import { definedModulesHost, servedByWorkerHost, withoutColumnKey } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"a provider token is sealed with the key in COLUMN_ENCRYPTION_KEY and opened again",
	[],
	function* ({ readProviderToken, storeProviderToken }) {
		const id = yield* storeProviderToken("withings-refresh-a");

		expect(yield* readProviderToken(Number(id))).toBe("withings-refresh-a");
	},
);

const MISSING = "dies with ColumnKeyError: COLUMN_ENCRYPTION_KEY is not set; encrypted fields need it to hold 32 random bytes in base64";

definedModulesHost.it("a host whose models have an encrypted field does not start without its key", [withoutColumnKey], function* ({ startup }) {
	expect(yield* startup()).toBe(MISSING);
});

definedModulesHost.it(
	"a worker whose models have an encrypted field does not start without its key",
	[withoutColumnKey, servedByWorkerHost],
	function* ({ startup }) {
		expect(yield* startup()).toBe(MISSING);
	},
);
