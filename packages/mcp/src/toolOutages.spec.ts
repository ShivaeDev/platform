import { expect } from "vitest";
import { mcp } from "#test/mcp.ts";
import { STORY_WORDING } from "#test/startHost.ts";
import { SECRET } from "#test/tools.ts";
import { connectedAs } from "#test/traits.ts";

mcp.it(
	"a ledger tool whose database refuses the connection answers ada's client with the application's unavailable wording and no connection string",
	[connectedAs("ada", "admin")],
	function* ({ call }) {
		const answer = yield* call("ada", "ledger");

		expect(answer).toStrictEqual({ failed: expect.stringContaining(STORY_WORDING.unavailable) });
		expect(JSON.stringify(answer)).not.toContain(SECRET);
	},
);

mcp.it(
	"an audit tool failing unexpectedly answers ada's client with the application's message and no connection string",
	[connectedAs("ada", "admin")],
	function* ({ call }) {
		const answer = yield* call("ada", "audit");

		expect(answer).toStrictEqual({ failed: expect.stringContaining(STORY_WORDING.message) });
		expect(JSON.stringify(answer)).not.toContain(SECRET);
	},
);

mcp.it(
	"a reconcile tool that dies on an undecodable row answers ada's client with the application's message and no connection string",
	[connectedAs("ada", "admin")],
	function* ({ call }) {
		const answer = yield* call("ada", "reconcile");

		expect(answer).toStrictEqual({ failed: expect.stringContaining(STORY_WORDING.message) });
		expect(JSON.stringify(answer)).not.toContain(SECRET);
	},
);
