import { expect } from "vitest";
import { proxyHost } from "#test/proxyHost.ts";

proxyHost.it("answers with a bad gateway when the host stops", [], function* ({ asks, startsProxy, stopsHost }) {
	yield* startsProxy();
	yield* stopsHost();

	expect(yield* asks()).toBe("HTTP 502");
});
