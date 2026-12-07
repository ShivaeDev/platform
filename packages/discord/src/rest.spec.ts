import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	bucketExhausted,
	continuouslyLimited,
	discord,
	droppedMessage,
	invalidMessage,
	rateLimited,
	silentMessage,
	stalledMessageBody,
	unavailableOnce,
	unavailableTwice,
} from "#test/story.ts";

discord.it(
	"bot requests create and edit messages that subsequent history reads observe",
	[],
	function* ({ createMessage, editMessage, history, requests }) {
		const created = yield* createMessage("hello");

		yield* editMessage(created.id, "edited");

		yield* outcomes([
			["message history", () => history(), [{ channelId: "111", content: "edited", id: created.id }]],
			[
				"outbound requests",
				() => requests(),
				[
					{ authorization: "Bot story-discord-token", body: '{"content":"hello"}', method: "POST", path: "/channels/111/messages" },
					{ method: "PATCH", path: `/channels/111/messages/${created.id}` },
					{ method: "GET", path: "/channels/111/messages" },
				],
			],
		]);
	},
);

discord.it(
	"a Discord 429 waits for retry_after before delivering the message",
	[rateLimited],
	function* ({ history, rateLimitIntervalPasses, requests, startMessage, waitForRateLimit }) {
		yield* startMessage("after the limit");
		yield* waitForRateLimit();
		expect((yield* requests()).map(({ status }) => status)).toStrictEqual([429]);

		const created = yield* rateLimitIntervalPasses();

		expect(created.content).toBe("after the limit");
		expect(yield* history()).toStrictEqual([created]);
	},
);

discord.it(
	"an exhausted bucket delays the next request until reset-after",
	[bucketExhausted],
	function* ({ createMessage, rateLimitIntervalPasses, requests, startMessage, waitForRateLimit }) {
		yield* createMessage("earlier");
		yield* startMessage("after reset");
		yield* waitForRateLimit();
		expect((yield* requests()).map(({ body }) => body)).toStrictEqual(['{"content":"earlier"}']);

		const created = yield* rateLimitIntervalPasses();

		expect(created.content).toBe("after reset");
	},
);

discord.it("a successful empty delete response removes the message from history", [], function* ({ createMessage, history, removeMessage }) {
	const created = yield* createMessage("remove me");
	expect(yield* history()).toStrictEqual([created]);

	yield* removeMessage(created.id);

	expect(yield* history()).toStrictEqual([]);
});

discord.it(
	"exhausting the retries returns a typed rate limit and paces another channel globally",
	[continuouslyLimited],
	function* ({ finalRetryIntervalPasses, rateLimitIntervalPasses, requests, retryIntervalPasses, startMessage, waitForRateLimit }) {
		yield* startMessage("limited");
		yield* waitForRateLimit();
		yield* retryIntervalPasses();
		yield* retryIntervalPasses();

		const failure = yield* finalRetryIntervalPasses();

		expect(failure).toStrictEqual({ method: "POST", path: "/channels/111/messages", retryAfter: "1970-01-01T00:00:08.000Z", status: 429 });
		expect((yield* requests()).map(({ status }) => status)).toStrictEqual([429, 429, 429, 429]);

		yield* startMessage("another channel", "222");
		yield* waitForRateLimit();
		expect((yield* requests()).map(({ path }) => path)).toStrictEqual(Array.from({ length: 4 }, () => "/channels/111/messages"));

		const created = yield* rateLimitIntervalPasses();

		expect(created).toMatchObject({ channelId: "222", content: "another channel" });
	},
);

discord.it("one channel's exhausted bucket leaves another channel available", [bucketExhausted], function* ({ createMessage }) {
	yield* createMessage("earlier");

	const created = yield* createMessage("another channel", "222");

	expect(created).toMatchObject({ channelId: "222", content: "another channel" });
});

discord.it("a missing message retains the typed HTTP not-found failure", [], function* ({ editMissingMessage }) {
	const result = yield* editMissingMessage();

	expect(result).toBe("message not found");
});

discord.it(
	"a fresh REST Layer sends without inheriting another build's exhausted bucket",
	[bucketExhausted],
	function* ({ createMessage, createMessageWithIndependentClient }) {
		yield* createMessage("earlier");

		const created = yield* createMessageWithIndependentClient("independent pacing");

		expect(created).toMatchObject({ channelId: "111", content: "independent pacing" });
	},
);

discord.it(
	"interrupting a paced request leaves the bot available for another channel",
	[rateLimited],
	function* ({ cancelMessage, createMessage, startMessage, waitForRateLimit }) {
		yield* startMessage("cancel me");
		yield* waitForRateLimit();

		yield* cancelMessage();

		const created = yield* createMessage("after cancellation", "222");
		expect(created).toMatchObject({ channelId: "222", content: "after cancellation" });
	},
);

discord.it(
	"a message Discord never answers fails as a transport error after ten seconds and frees the bot for the next one",
	[silentMessage],
	function* ({ createMessage, requestTimeoutPasses, startMessage }) {
		yield* startMessage("stuck");
		expect(yield* requestTimeoutPasses()).toBe("DiscordTransportError");

		const next = yield* createMessage("after the silence");

		expect(next.content).toBe("after the silence");
	},
);

discord.it(
	"a message whose body Discord never sends fails as a transport error after ten seconds and frees the bot for the next one",
	[stalledMessageBody],
	function* ({ createMessage, releaseDiscord, requestTimeoutPasses, startMessage }) {
		yield* startMessage("stuck");
		expect(yield* requestTimeoutPasses()).toBe("DiscordTransportError");
		yield* releaseDiscord();

		const next = yield* createMessage("after the stall");

		expect(next.content).toBe("after the stall");
	},
);

discord.it(
	"interrupting a message that waits behind another on its channel frees its turn for the next message",
	[silentMessage],
	function* ({ cancelQueuedMessage, createMessage, releaseDiscord, requests, startMessage, startQueuedMessage }) {
		yield* startMessage("in flight");
		yield* startQueuedMessage("never sent");

		yield* cancelQueuedMessage();
		yield* releaseDiscord();
		const next = yield* createMessage("after the cancellation");

		expect(next.content).toBe("after the cancellation");
		expect((yield* requests()).map(({ body }) => JSON.parse(body).content)).toStrictEqual(["in flight", "after the cancellation"]);
	},
);

discord.it(
	"a message Discord holds on one channel leaves another channel free",
	[silentMessage],
	function* ({ createMessage, discordHoldsMessage, releaseDiscord, requests, startMessage }) {
		yield* startMessage("held");
		yield* discordHoldsMessage();

		const other = yield* createMessage("another channel", "222");
		yield* releaseDiscord();

		expect(other).toMatchObject({ channelId: "222", content: "another channel" });
		expect((yield* requests()).map(({ path }) => path)).toStrictEqual(["/channels/111/messages", "/channels/222/messages"]);
	},
);

discord.it(
	"a history read that Discord answers with 503 backs off and retries until Discord answers",
	[unavailableTwice],
	function* ({ backoffsPass, createMessage, requests, startReadingHistory }) {
		yield* createMessage("hello");
		yield* startReadingHistory();

		yield* outcomes([
			["history", () => backoffsPass(), [{ channelId: "111", content: "hello" }]],
			["answers", () => requests().pipe(Effect.map((sent) => sent.map(({ status }) => status))), [200, 503, 503, 200]],
		]);
	},
);

discord.it("a message that Discord answers with 503 is not sent twice", [unavailableOnce], function* ({ createRejectedMessage, requests }) {
	yield* outcomes([
		["the rejection", () => createRejectedMessage("once"), { code: 0, fields: [], message: "503: Service Unavailable", status: 503 }],
		["requests", () => requests().pipe(Effect.map((sent) => sent.length)), 1],
	]);
});

discord.it("sending a message traces the request through the bot's REST pacing", [], function* ({ createMessage, spanPaths }) {
	yield* createMessage("traced");

	expect(yield* spanPaths()).toStrictEqual([
		"Discord.request",
		"Discord.request > DiscordRest.request",
		"Discord.request > DiscordRest.request > DiscordRestLimits.wait",
		"Discord.request > DiscordRest.request > POST",
		"Discord.request > DiscordRest.request > DiscordRestLimits.observe",
	]);
});

discord.it(
	"a bot whose token comes from DISCORD_TOKEN sends it as its Bot credential",
	[],
	function* ({ createMessageWithTokenFrom, credentialsSent }) {
		const message = yield* createMessageWithTokenFrom({ "DISCORD_TOKEN": "story-discord-token" });

		yield* outcomes([
			["message", () => Effect.succeed(message), "from the environment"],
			["credentials sent", credentialsSent, ["Bot story-discord-token"]],
		]);
	},
);

for (const [variables, setting] of [
	[{}, "missing"],
	[{ "DISCORD_TOKEN": "" }, "empty"],
] as const) {
	discord.it(
		`a bot built from an environment with DISCORD_TOKEN ${setting} fails as not configured before any request`,
		[],
		function* ({ createMessageWithTokenFrom, requests }) {
			yield* outcomes([
				["build", () => createMessageWithTokenFrom(variables), expect.stringMatching(/^not configured: .*DISCORD_TOKEN/su)],
				["outbound requests", requests, []],
			]);
		},
	);
}

discord.it("a rejected message carries Discord's whole error tree as a typed body", [invalidMessage], function* ({ createRejectedMessage }) {
	expect(yield* createRejectedMessage("too long")).toStrictEqual({
		code: 50_035,
		fields: expect.arrayContaining(["embeds.0", "embeds.39"]),
		message: "Invalid Form Body",
		status: HttpStatus.fromLiteral("BadRequest"),
	});
});

discord.it("a dropped connection fails with the transport error that caused it", [droppedMessage], function* ({ createUndeliveredMessage }) {
	expect(yield* createUndeliveredMessage("hello")).toStrictEqual({ cause: "TransportError" });
});

discord.it("a call's body limit refuses a larger answer", [], function* ({ createMessage, historyWithin }) {
	yield* createMessage("hello");

	yield* outcomes([
		["history within 16 bytes", () => historyWithin(16), { tooLarge: 16 }],
		["history within a kilobyte", () => historyWithin(1024), [{ channelId: "111", content: "hello" }]],
	]);
});

const WEBHOOK_TOKEN = "secret-webhook-token";
const INTERACTION_TOKEN = "secret-interaction-token";

discord.it(
	"a failed webhook execute and interaction callback keep their tokens out of the error and the trace",
	[],
	function* ({ answerUnknownInteraction, executeUnknownWebhook, spanAttributeValues }) {
		const webhook = yield* executeUnknownWebhook(WEBHOOK_TOKEN);
		const interaction = yield* answerUnknownInteraction(INTERACTION_TOKEN);
		const traced = yield* spanAttributeValues();

		expect([webhook.path, interaction.path]).toStrictEqual(["/webhooks/42/:token", "/interactions/5/:token/callback"]);
		expect(JSON.stringify([webhook, interaction, traced])).not.toMatch(/secret-(?:webhook|interaction)-token/u);
	},
);
