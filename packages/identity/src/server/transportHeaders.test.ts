import { expect } from "vitest";
import { transport } from "#test/rpc/transport.ts";

transport.it("outside any HTTP request, an RPC message's own headers are the transport headers", [], function* ({ transportHeaders }) {
	const headers = { authorization: "Bearer rpc", origin: "https://rpc.example" };

	expect(yield* transportHeaders(headers)).toStrictEqual(headers);
});
