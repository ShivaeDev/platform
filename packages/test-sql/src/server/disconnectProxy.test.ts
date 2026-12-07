import { expect } from "vitest";
import { connected, proxy, proxyWithUrlParameters } from "#test/disconnectProxy.ts";

proxy.it("disconnecting cuts an established PostgreSQL connection", [connected], function* ({ disconnect, query }) {
	expect(yield* query()).toStrictEqual([[42]]);

	yield* disconnect();

	expect(yield* query()).toBe("connection failed");
});

proxy.it("refusing rejects a new PostgreSQL connection", [], function* ({ refuse, query }) {
	yield* refuse();

	expect(yield* query()).toBe("connection failed");
});

proxy.it("closing the proxy scope disconnects its client and closes its listener", [], function* ({ close, query }) {
	expect(yield* query()).toStrictEqual([[42]]);

	yield* close();

	expect(yield* query()).toBe("connection failed");
});

proxy.it(
	"stalling withholds a PostgreSQL answer until traffic resumes",
	[connected],
	function* ({ stall, resume, query, startQuery, queryBeforeDeadline, queryAnswer }) {
		expect(yield* query()).toStrictEqual([[42]]);

		yield* stall();
		yield* startQuery();

		expect(yield* queryBeforeDeadline()).toBe("waiting");

		yield* resume();

		expect(yield* queryAnswer()).toStrictEqual([[42]]);
	},
);

for (const parameters of [["host"], ["port"], ["host", "port"]] as const) {
	const parameterProxy = proxyWithUrlParameters(parameters);
	const description = parameters.join(" and ");

	parameterProxy.it(`refusing cuts PostgreSQL traffic with ${description} URL parameters`, [], function* ({ query, refuse }) {
		expect(yield* query()).toStrictEqual([[42]]);

		yield* refuse();

		expect(yield* query()).toBe("connection failed");
	});

	parameterProxy.it(`refusing rejects a new PostgreSQL connection with ${description} URL parameters`, [], function* ({ query, refuse }) {
		yield* refuse();

		expect(yield* query()).toBe("connection failed");
	});
}
