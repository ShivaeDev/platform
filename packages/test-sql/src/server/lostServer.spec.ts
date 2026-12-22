import { expect } from "vitest";
import { proxy } from "#test/proxy.ts";

proxy.it("the proxy reaches the server that the URL names in its host and port parameters, and cuts it off", [], function* ({ query, refuse }) {
	expect(yield* query()).toStrictEqual([[42]]);

	yield* refuse();

	expect(yield* query()).toBe("connection failed");
});
