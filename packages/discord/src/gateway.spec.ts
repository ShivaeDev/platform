import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { FRESH_CLOSE, RESUMABLE_CLOSE } from "#gatewayProtocol.ts";
import { discord, sessionStartsUnreadable, sessionStartsUsedUp, slowAnswers } from "#test/story.ts";

discord.it(
	"a bot whose socket drops resumes its session and receives the events that it missed",
	[],
	function* ({ connect, dispatch, dropSocket, nextEvent, outboundFrames, reconnectIntervalPasses, requests, socketDestinations }) {
		expect(yield* connect()).toMatchObject({ type: "READY" });
		yield* dispatch("MESSAGE_CREATE", { content: "before" });
		expect(yield* nextEvent()).toMatchObject({ data: { content: "before" } });

		yield* dropSocket();
		yield* dispatch("MESSAGE_CREATE", { content: "while disconnected" });

		yield* outcomes([
			["the missed event", () => reconnectIntervalPasses(), { data: { content: "while disconnected" }, sequence: 3, type: "MESSAGE_CREATE" }],
			["then", () => nextEvent(), { type: "RESUMED" }],
			[
				"frames sent",
				() => outboundFrames(),
				[
					{ d: { intents: 513, properties: { browser: "platform", device: "platform", os: "linux" }, token: "story-discord-token" }, op: 2 },
					{ d: { seq: 2, "session_id": "session-1", token: "story-discord-token" }, op: 6 },
				],
			],
			[
				"sockets opened",
				() => socketDestinations(),
				["wss://gateway.discord.test/?v=10&encoding=json", "wss://resume.discord.test/?v=10&encoding=json"],
			],
			["reads of the session start limit", () => requests(), [{ path: "/gateway/bot" }]],
		]);
	},
);

discord.it(
	"a bot whose heartbeat gets no acknowledgement reconnects and resumes",
	[],
	function* ({ connect, heartbeatDeadlinePasses, heartbeatIntervalPasses, reconnectIntervalPasses, stopAcknowledging }) {
		yield* connect();
		yield* heartbeatIntervalPasses();
		yield* stopAcknowledging();
		expect(yield* heartbeatIntervalPasses()).toStrictEqual({ d: 1, op: 1 });

		yield* heartbeatDeadlinePasses();

		expect(yield* reconnectIntervalPasses()).toMatchObject({ type: "RESUMED" });
	},
);

discord.it(
	"a bot that works two minutes on a message keeps its connection and finishes the work",
	[slowAnswers],
	function* ({ answerArrives, connect, dispatch, heartbeatIntervalPasses, loggedCloseCodes }) {
		yield* connect();
		yield* dispatch("MESSAGE_CREATE", { content: "summarize this channel" });

		yield* heartbeatIntervalPasses();
		yield* heartbeatIntervalPasses();

		yield* outcomes([
			["the finished work", () => answerArrives(), { data: { content: "summarize this channel" } }],
			["reconnects", () => loggedCloseCodes(), []],
		]);
	},
);

discord.it(
	"a bot resumes after a reconnect request, a malformed frame and a resumable invalid session",
	[],
	function* ({ closeCodesSent, connect, invalidateSession, loggedCloseCodes, malformedFrame, reconnectIntervalPasses, requestReconnect }) {
		yield* connect();

		yield* requestReconnect();
		expect(yield* reconnectIntervalPasses()).toMatchObject({ type: "RESUMED" });
		yield* malformedFrame();
		expect(yield* reconnectIntervalPasses()).toMatchObject({ type: "RESUMED" });
		yield* invalidateSession(true);

		yield* outcomes([
			["after the invalid session", () => reconnectIntervalPasses(), { type: "RESUMED" }],
			["close codes sent", () => closeCodesSent(), [RESUMABLE_CLOSE, RESUMABLE_CLOSE, RESUMABLE_CLOSE]],
			["close codes logged", () => loggedCloseCodes(), [RESUMABLE_CLOSE, RESUMABLE_CLOSE, RESUMABLE_CLOSE]],
		]);
	},
);

discord.it(
	"a bot starts a fresh session once Discord ends the old one",
	[],
	function* ({ closeCodesSent, connect, dropSocket, invalidateSession, outboundFrames, reconnectIntervalPasses, socketDestinations }) {
		yield* connect();

		yield* invalidateSession();
		expect(yield* reconnectIntervalPasses()).toMatchObject({ type: "READY" });
		yield* dropSocket(4007);
		expect(yield* reconnectIntervalPasses()).toMatchObject({ type: "READY" });
		yield* dropSocket(4009);

		yield* outcomes([
			["after a session timeout", () => reconnectIntervalPasses(), { type: "READY" }],
			["frames sent", () => outboundFrames(), [{ op: 2 }, { op: 2 }, { op: 2 }, { op: 2 }]],
			["sockets opened", () => socketDestinations(), Array.from({ length: 4 }, () => "wss://gateway.discord.test/?v=10&encoding=json")],
			["close codes sent", () => closeCodesSent(), [FRESH_CLOSE]],
		]);
	},
);

discord.it("a bot that Discord closes for good stops with the code", [], function* ({ connect, dropSocket, gatewayFails }) {
	yield* connect();

	yield* dropSocket(4014);

	expect(yield* gatewayFails()).toMatchObject({ code: 4014, tag: "DiscordGatewayClosed" });
});

discord.it("a bot that cannot use Discord's READY stops with a protocol failure", [], function* ({ connect, dispatch, gatewayFails }) {
	yield* connect();

	yield* dispatch("READY", { unusable: true });

	expect(yield* gatewayFails()).toMatchObject({ tag: "DiscordGatewayProtocolError" });
});

discord.it("a bot that stops closes its socket", [], function* ({ connect, socketState, stop }) {
	yield* connect();
	expect(yield* socketState()).toBe("open");

	yield* stop();

	expect(yield* socketState()).toBe("closed");
});

discord.it(
	"reconnects that Discord refuses wait twice as long each time and start over once Discord resumes",
	[],
	function* ({ connect, dropSocket, nextEvent, reconnectWaitsPass, unreachable }) {
		yield* connect();
		yield* unreachable(3);

		yield* dropSocket();
		yield* reconnectWaitsPass("1 second", "2 seconds", "4 seconds", "8 seconds");
		expect(yield* nextEvent()).toMatchObject({ type: "RESUMED" });
		yield* dropSocket();
		yield* reconnectWaitsPass("1 second");

		expect(yield* nextEvent()).toMatchObject({ type: "RESUMED" });
	},
);

discord.it(
	"a bot with no session starts left identifies only after Discord's limit resets",
	[sessionStartsUsedUp],
	function* ({ sessionStartResetPasses, sessionStartWaitBegins, socketDestinations, startConnecting }) {
		yield* startConnecting();
		yield* sessionStartWaitBegins();
		expect(yield* socketDestinations()).toStrictEqual([]);

		const ready = yield* sessionStartResetPasses();

		expect(ready.type).toBe("READY");
	},
);

discord.it(
	"a bot that cannot read its session start limit warns and identifies anyway",
	[sessionStartsUnreadable],
	function* ({ loggedText, sessionStartRetriesPass, startConnecting }) {
		yield* startConnecting();

		const ready = yield* sessionStartRetriesPass();

		expect(ready.type).toBe("READY");
		expect(yield* loggedText()).toMatch(/session start limit could not be read; identifying anyway.*RemoteHttpError/u);
	},
);
// Measured: the files of #3351.
