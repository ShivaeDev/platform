import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { commands, connected } from "#test/commands/story.ts";

for (const source of ["native", "visibilitychange", "online", "pageshow"] as const) {
	commands.it(
		`${source} detects a silent socket and delivers the held command after reconnect`,
		[connected()],
		function* ({ add, answer, pass, resume, silence, untilWaiting }) {
			yield* silence();
			resume(source);
			yield* add(3);
			yield* untilWaiting();

			yield* pass(3500);

			expect(yield* answer()).toBe("counter: 3");
		},
	);
}

for (const [label, custom, shared] of [
	["default", false, false],
	["supplied", true, false],
	["shared supplied", true, true],
] as const) {
	commands.it(
		`${label} protocol keeps screen stories pending for a reconnecting command until it succeeds`,
		[connected(custom, shared)],
		function* ({ add, answer, drop, pass, restore, settlement, status, untilWaiting }) {
			yield* drop();
			yield* add(2);
			yield* untilWaiting();

			yield* outcomes([
				["connection", status, "waiting-for-connection"],
				["screen settlement", settlement, "pending"],
			]);

			yield* restore();
			yield* pass(1000);

			yield* outcomes([
				["command answer", answer, "counter: 2"],
				["screen settlement", settlement, "settled"],
			]);
		},
	);
}

commands.it(
	"screen stories are released when an unsent command times out and never sends it later",
	[connected()],
	function* ({ add, answer, drop, pass, restore, settlement, untilConnected, untilWaiting, value }) {
		yield* drop();
		yield* add(2);
		yield* untilWaiting();

		yield* pass(10_000);

		yield* outcomes([
			["command answer", answer, "RpcClientError: SocketOpenError Timeout"],
			["screen settlement", settlement, "settled"],
		]);

		yield* restore();
		yield* pass(1000);
		yield* untilConnected();

		expect(yield* value()).toBe("counter: 0");
	},
);

commands.it(
	"a command already executed before disconnect fails and is never replayed",
	[connected()],
	function* ({ add, answer, drop, executed, holdResponse, pass, restore, untilConnected, value }) {
		holdResponse();
		yield* add(4);
		expect(yield* executed()).toBe("counter: 4");

		yield* drop();

		expect(yield* answer()).toBe("RpcClientError: SocketReadError");

		yield* restore();
		yield* pass(1000);
		yield* untilConnected();

		expect(yield* value()).toBe("counter: 4");
	},
);

commands.it(
	"an interrupted held command releases screen stories and never reaches the server",
	[connected()],
	function* ({ add, cancel, drop, pageCommands, pass, restore, settlement, status, untilConnected, untilWaiting, value }) {
		yield* drop();
		yield* add(5);
		yield* untilWaiting();
		yield* outcomes([
			["connection", status, "waiting-for-connection"],
			["page", pageCommands, "a command runs"],
		]);

		yield* cancel();

		yield* outcomes([
			["connection", status, "live"],
			["page", pageCommands, "no command runs"],
			["screen settlement", settlement, "settled"],
		]);

		yield* restore();
		yield* pass(1000);
		yield* untilConnected();

		expect(yield* value()).toBe("counter: 0");
	},
);

commands.it("a healthy resume Pong releases the command without replacing the socket", [connected()], function* ({ add, answer, opened, resume }) {
	expect(yield* opened()).toBe("1 socket handshakes");

	resume("native");
	yield* add(1);

	yield* outcomes([
		["command response", () => answer(), "counter: 1"],
		["socket handshakes", () => opened(), "1 socket handshakes"],
	]);
});

commands.it(
	"a burst of resume events keeps the first probe deadline and delivers the held command",
	[connected()],
	function* ({ add, answer, pass, resume, silence, untilWaiting }) {
		yield* silence();
		resume("online");
		yield* add(3);
		yield* untilWaiting();
		yield* pass(1000);

		resume("pageshow");
		resume("visibilitychange");
		yield* pass(2200);

		expect(yield* answer()).toBe("counter: 3");
	},
);

commands.it(
	"a socket the server keeps refusing tries again after half a second, then twice as long each time up to five seconds",
	[connected()],
	function* ({ opened, reconnectWaitsPass, refuseConnections }) {
		const waits = ["500 millis", "1 second", "2 seconds", "4 seconds", "5 seconds", "5 seconds"] as const;
		yield* refuseConnections();

		yield* reconnectWaitsPass(...waits);

		expect(yield* opened()).toBe(`${waits.length + 1} socket handshakes`);
	},
);
