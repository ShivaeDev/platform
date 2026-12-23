import { expect } from "vitest";
import { attempt } from "#test/attempt.ts";
import { proxyHost } from "#test/proxyHost.ts";

proxyHost.it("connects from the local address the story asks for, or says that the machine lacks it", [], function* ({ asks, startsProxy }) {
	expect(yield* attempt(startsProxy({ localAddress: "192.0.2.123" }))).toBe(
		"failed with Cannot acquire forwarding proxy with local address 192.0.2.123",
	);

	yield* startsProxy({ localAddress: "::1" });

	expect(yield* asks()).toBe("HTTP 200 to a caller at ::1");
});

proxyHost.it("answers with a bad gateway when the host stops", [], function* ({ asks, startsProxy, stopsHost }) {
	yield* startsProxy();
	yield* stopsHost();

	expect(yield* asks()).toBe("HTTP 502");
});
