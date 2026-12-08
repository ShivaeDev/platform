import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { FRESH_CLOSE, RESUMABLE_CLOSE } from "#gatewayProtocol.ts";
import { discord, highestJitter, lowestJitter, sessionStartsUnreadable, sessionStartsUsedUp } from "#test/story.ts";

const IDENTIFY = 2;

discord.it("heartbeats carry the last dispatch sequence", [], function* ({ connect, dispatch, heartbeatIntervalPasses, nextEvent }) {
	yield* connect();
	yield* dispatch("MESSAGE_CREATE", { content: "latest" });
	yield* nextEvent();

	const heartbeat = yield* heartbeatIntervalPasses();

	expect(heartbeat).toStrictEqual({ d: 2, op: 1 });
});

discord.it(
	"a missing heartbeat acknowledgement reconnects and resumes",
	[],
	function* ({ connect, heartbeatDeadlinePasses, heartbeatIntervalPasses, reconnectIntervalPasses, stopAcknowledging }) {
		yield* connect();
		yield* stopAcknowledging();
		yield* heartbeatIntervalPasses();

		yield* heartbeatDeadlinePasses();
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("RESUMED");
	},
);

discord.it(
	"a malformed gateway frame closes for a resume and resumes the session",
	[],
	function* ({ closeCodesSent, connect, malformedFrame, reconnectIntervalPasses }) {
		yield* connect();

		yield* malformedFrame();
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("RESUMED");
		expect(yield* closeCodesSent()).toStrictEqual([RESUMABLE_CLOSE]);
	},
);

discord.it("an unusable READY fails through the typed protocol error", [], function* ({ connect, dispatch, protocolFailure }) {
	yield* connect();

	yield* dispatch("READY", { unusable: true });

	expect(yield* protocolFailure()).toBe("invalid gateway frame");
});

discord.it(
	"a server reconnect request closes for a resume, logs the close code and resumes the session",
	[],
	function* ({ closeCodesSent, connect, loggedCloseCodes, reconnectIntervalPasses, requestReconnect }) {
		yield* connect();

		yield* requestReconnect();
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("RESUMED");
		yield* outcomes([
			["close codes sent", () => closeCodesSent(), [RESUMABLE_CLOSE]],
			["close codes logged", () => loggedCloseCodes(), [RESUMABLE_CLOSE]],
		]);
	},
);

discord.it("the gateway identifies with the configured bot and delivers READY", [], function* ({ connect, outboundFrames }) {
	const ready = yield* connect();

	expect(ready.type).toBe("READY");
	expect(yield* outboundFrames()).toStrictEqual([
		{ d: { intents: 513, properties: { browser: "platform", device: "platform", os: "linux" }, token: "story-discord-token" }, op: 2 },
	]);
});

discord.it(
	"a dropped socket resumes from the last dispatch and delivers missed events",
	[],
	function* ({ connect, dispatch, dropSocket, nextEvent, outboundFrames, reconnectIntervalPasses, socketDestinations }) {
		yield* connect();
		yield* dispatch("MESSAGE_CREATE", { content: "before" });
		expect((yield* nextEvent()).data).toStrictEqual({ content: "before" });

		yield* dropSocket();
		yield* dispatch("MESSAGE_CREATE", { content: "while disconnected" });
		const replay = yield* reconnectIntervalPasses();

		expect(replay).toStrictEqual({ data: { content: "while disconnected" }, sequence: 3, type: "MESSAGE_CREATE" });
		yield* outcomes([
			["resumed dispatch", () => nextEvent(), { type: "RESUMED" }],
			["resume frame", () => outboundFrames(), [{ op: 2 }, { d: { seq: 2, "session_id": "session-1", token: "story-discord-token" }, op: 6 }]],
			[
				"socket destinations",
				() => socketDestinations(),
				["wss://gateway.discord.test/?v=10&encoding=json", "wss://resume.discord.test/?v=10&encoding=json"],
			],
		]);
	},
);

discord.it(
	"an invalid session closes normally and identifies again instead of resuming",
	[],
	function* ({ closeCodesSent, connect, invalidateSession, outboundFrames, reconnectIntervalPasses }) {
		yield* connect();

		yield* invalidateSession();
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("READY");
		yield* outcomes([
			["frames sent", () => Effect.map(outboundFrames(), (frames) => frames.map(({ op }) => op)), [IDENTIFY, IDENTIFY]],
			["close codes sent", () => closeCodesSent(), [FRESH_CLOSE]],
		]);
	},
);

for (const code of [4004, 4010, 4011, 4012, 4013, 4014]) {
	discord.it(`fatal gateway close ${code} fails with its typed close code`, [], function* ({ connect, dropSocket, gatewayFailure }) {
		yield* connect();

		yield* dropSocket(code);

		expect(yield* gatewayFailure()).toBe(code);
	});
}

for (const code of [4007, 4009]) {
	discord.it(`gateway close ${code} starts a fresh session`, [], function* ({ connect, dropSocket, outboundFrames, reconnectIntervalPasses }) {
		yield* connect();

		yield* dropSocket(code);
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("READY");
		expect((yield* outboundFrames()).map(({ op }) => op)).toStrictEqual([2, 2]);
	});
}

discord.it(
	"a resumable invalid session retains its session id",
	[],
	function* ({ connect, invalidateSession, outboundFrames, reconnectIntervalPasses }) {
		yield* connect();

		yield* invalidateSession(true);
		const event = yield* reconnectIntervalPasses();

		expect(event.type).toBe("RESUMED");
		expect((yield* outboundFrames()).at(-1)).toStrictEqual({ d: { seq: 1, "session_id": "session-1", token: "story-discord-token" }, op: 6 });
	},
);

discord.it("interrupting the gateway closes its socket", [], function* ({ closedSockets, connect, stop }) {
	yield* connect();
	expect(yield* closedSockets()).toBe("open");

	yield* stop();

	expect(yield* closedSockets()).toBe("closed");
});

discord.it("each gateway connection is traced under the running gateway", [], function* ({ connect, spanPaths }) {
	yield* connect();

	expect(yield* spanPaths()).toStrictEqual([
		"DiscordGateway.run",
		"DiscordGateway.run > DiscordRest.request",
		"DiscordGateway.run > DiscordRest.request > DiscordRestLimits.wait",
		"DiscordGateway.run > DiscordRest.request > GET",
		"DiscordGateway.run > DiscordRest.request > DiscordRestLimits.observe",
		"DiscordGateway.run > Discord.gatewayConnection",
	]);
});

discord.it(
	"reconnects Discord refuses wait twice as long each time and start over once Discord resumes",
	[],
	function* ({ connect, dropSocket, nextEvent, reconnectWaitsPass, unreachable }) {
		yield* connect();
		yield* unreachable(3);

		yield* dropSocket();
		yield* reconnectWaitsPass("1 second", "2 seconds", "4 seconds", "8 seconds");
		expect((yield* nextEvent()).type).toBe("RESUMED");
		yield* dropSocket();
		yield* reconnectWaitsPass("1 second");

		expect((yield* nextEvent()).type).toBe("RESUMED");
	},
);

discord.it(
	"a Discord that keeps refusing is retried a minute apart once the waits reach the cap",
	[],
	function* ({ connect, dropSocket, nextEvent, reconnectWaitsPass, unreachable }) {
		yield* connect();
		yield* unreachable(7);

		yield* dropSocket();
		yield* reconnectWaitsPass("1 second", "2 seconds", "4 seconds", "8 seconds", "16 seconds", "32 seconds", "1 minute", "1 minute");

		expect((yield* nextEvent()).type).toBe("RESUMED");
	},
);

discord.it(
	"reconnect waits at the cap stay jittered",
	[highestJitter],
	function* ({ connect, dropSocket, nextEvent, reconnectWaitsPass, unreachable }) {
		yield* connect();
		yield* unreachable(6);

		yield* dropSocket();
		yield* reconnectWaitsPass("1200 millis", "2400 millis", "4800 millis", "9600 millis", "19200 millis", "38400 millis", "72 seconds");

		expect((yield* nextEvent()).type).toBe("RESUMED");
	},
);

discord.it(
	"reconnect waits are jittered around their base delay",
	[lowestJitter],
	function* ({ connect, dropSocket, nextEvent, reconnectWaitsPass }) {
		yield* connect();

		yield* dropSocket();
		yield* reconnectWaitsPass("800 millis");

		expect((yield* nextEvent()).type).toBe("RESUMED");
	},
);

discord.it(
	"a bot with no session starts left identifies only after Discord's limit resets",
	[sessionStartsUsedUp],
	function* ({ outboundFrames, sessionStartResetPasses, sessionStartWaitBegins, socketDestinations, startConnecting }) {
		yield* startConnecting();

		yield* sessionStartWaitBegins();
		expect({ frames: yield* outboundFrames(), sockets: yield* socketDestinations() }).toStrictEqual({ frames: [], sockets: [] });
		const ready = yield* sessionStartResetPasses();

		expect(ready.type).toBe("READY");
	},
);

discord.it(
	"a bot that cannot read its session start limit warns and identifies anyway",
	[sessionStartsUnreadable],
	function* ({ loggedWarnings, sessionStartRetriesPass, startConnecting }) {
		yield* startConnecting();

		const ready = yield* sessionStartRetriesPass();

		expect({ type: ready.type, warnings: yield* loggedWarnings() }).toStrictEqual({
			type: "READY",
			warnings: [{ cause: "RemoteHttpError", message: "Discord's session start limit could not be read; identifying anyway" }],
		});
	},
);
