import { expect } from "vitest";
import { mcp } from "#test/mcp.ts";
import { connectedAs } from "#test/traits.ts";

for (const [title, name, role, tools] of [
	["alice's client, connected as a user, discovers only whoami", "alice", "user", ["whoami"]],
	[
		"ada's client, connected as an admin, discovers whoami, adminOnly, refuse, ledger, audit and reconcile",
		"ada",
		"admin",
		["whoami", "adminOnly", "refuse", "ledger", "audit", "reconcile"],
	],
] as const) {
	mcp.it(title, [connectedAs(name, role)], function* ({ listTools }) {
		expect(yield* listTools(name)).toStrictEqual(tools);
	});
}

mcp.it(
	"whoami answers alice's client with alice, though ada's client connected and called it first",
	[connectedAs("ada", "admin"), connectedAs("alice", "user")],
	function* ({ call }) {
		yield* call("ada", "whoami");

		expect(yield* call("alice", "whoami")).toStrictEqual({ answered: "alice" });
	},
);

mcp.it("adminOnly names ada as the caller and receives her nested arguments unchanged", [connectedAs("ada", "admin")], function* ({ call }) {
	const request = { count: 2, flags: [true, false], message: 'Hello, "ada"\nWelcome' };

	expect(yield* call("ada", "adminOnly", { request })).toStrictEqual({ answered: { caller: "ada", received: request } });
});

mcp.it("alice's client calling the hidden adminOnly by name is refused as not found", [connectedAs("alice", "user")], function* ({ call }) {
	expect(yield* call("alice", "adminOnly")).toStrictEqual({ refused: "tool not found", tool: "adminOnly" });
});

mcp.it(
	"refuse's typed failure reaches ada's client as an error result saying Application refused",
	[connectedAs("ada", "admin")],
	function* ({ call }) {
		expect(yield* call("ada", "refuse")).toStrictEqual({ failed: "Application refused" });
	},
);

mcp.it(
	"once ada steps down to user, her connected client discovers only whoami",
	[connectedAs("ada", "admin")],
	function* ({ listTools, stepsDown }) {
		expect(yield* listTools("ada")).toStrictEqual(["whoami", "adminOnly", "refuse", "ledger", "audit", "reconcile"]);

		yield* stepsDown("ada");

		expect(yield* listTools("ada")).toStrictEqual(["whoami"]);
	},
);

mcp.it(
	"once ada steps down to user, her connected client's adminOnly call is refused as not found",
	[connectedAs("ada", "admin")],
	function* ({ call, stepsDown }) {
		expect(yield* call("ada", "adminOnly")).toStrictEqual({ answered: { caller: "ada", received: { count: 0, flags: [], message: "" } } });

		yield* stepsDown("ada");

		expect(yield* call("ada", "adminOnly")).toStrictEqual({ refused: "tool not found", tool: "adminOnly" });
	},
);

mcp.it(
	"once ada removes alice's account, alice's connected client is refused as unauthorized",
	[connectedAs("alice", "user"), connectedAs("ada", "admin")],
	function* ({ listTools, removesAccount }) {
		expect(yield* listTools("alice")).toStrictEqual(["whoami"]);

		yield* removesAccount("ada", "alice");

		expect(yield* listTools("alice")).toBe("unauthorized");
	},
);

mcp.it(
	"invalid tool arguments fail the client call instead of reading as a refusal",
	[connectedAs("ada", "admin")],
	function* ({ callsWithInvalidArguments }) {
		const failure = yield* callsWithInvalidArguments("ada");

		expect(failure).toStrictEqual({
			clientFailure:
				'MCP tool reported an error: Invalid parameters for tool \'adminOnly\': Expected "Infinity" | "-Infinity" | "NaN"\n  at ["request"]["count"]',
		});
	},
);
