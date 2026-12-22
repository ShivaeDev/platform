import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	bucketExhausted,
	continuouslyLimited,
	discord,
	invalidEdit,
	rateLimited,
	sharedBucket,
	silentMessage,
	unavailableThenDropped,
	unreadableHistory,
} from "#test/story.ts";

discord.it(
	"a message is sent, edited and deleted with one request each",
	[],
	function* ({ createMessage, editMessage, history, removeMessage, requests }) {
		const { id } = yield* createMessage("hello");

		yield* outcomes([
			["the edit", () => editMessage(id, "edited"), { content: "edited" }],
			["history after the edit", history, [{ channelId: "111", content: "edited", id }]],
			["the delete", () => removeMessage(id), undefined],
			["history after the delete", history, []],
			[
				"requests",
				requests,
				[
					{ authorization: "Bot story-discord-token", body: '{"content":"hello"}', method: "POST", path: "/channels/111/messages" },
					{ body: '{"content":"edited"}', method: "PATCH", path: `/channels/111/messages/${id}` },
					{ body: "", method: "GET", path: "/channels/111/messages" },
					{ method: "DELETE", path: `/channels/111/messages/${id}` },
					{ method: "GET", path: "/channels/111/messages" },
				],
			],
		]);
	},
);

discord.it("a message that Discord may have taken is not sent twice", [unavailableThenDropped], function* ({ messageFails, statuses }) {
	yield* outcomes([
		["a 503 answer", () => messageFails("once"), { status: 503, tag: "RemoteHttpError" }],
		["a dropped connection", () => messageFails("once more"), { cause: "TransportError", tag: "DiscordTransportError" }],
		["requests", () => statuses(), [503, "unanswered"]],
	]);
});

discord.it(
	"a history read is repeated after a dropped connection and a 503 answer",
	[unreadableHistory],
	function* ({ backoffPasses, createMessage, historyArrives, startReadingHistory }) {
		yield* createMessage("hello");
		yield* startReadingHistory();
		yield* backoffPasses();
		yield* backoffPasses();

		expect(yield* historyArrives()).toMatchObject([{ content: "hello" }]);
	},
);

discord.it(
	"a message that Discord never answers fails after ten seconds and lets the channel's next one go out",
	[silentMessage],
	function* ({ createMessage, requestTimeoutPasses, startMessage }) {
		yield* startMessage("stuck");

		yield* outcomes([
			["the stuck message", () => requestTimeoutPasses(), { tag: "DiscordTransportError" }],
			["the next message", () => createMessage("after the silence"), { content: "after the silence" }],
		]);
	},
);

discord.it("an edit that Discord rejects is not repeated and carries Discord's whole error tree", [invalidEdit], function* ({ editFails, statuses }) {
	yield* outcomes([
		[
			"the edit",
			() => editFails("too long"),
			{
				body: { code: 50_035, errors: { "embeds.0": expect.anything(), "embeds.39": expect.anything() }, message: "Invalid Form Body" },
				tag: "RemoteHttpError",
			},
		],
		["requests", () => statuses(), [400]],
	]);
});

discord.it(
	"a rate-limited message goes out once Discord's retry_after has passed, and holds no other channel",
	[rateLimited],
	function* ({ createMessage, rateLimitIntervalPasses, startMessage, statuses, waitForRateLimit }) {
		yield* startMessage("after the limit");
		yield* waitForRateLimit();

		yield* outcomes([
			["another channel", () => createMessage("at once", "222"), { content: "at once" }],
			["requests before the limit ends", () => statuses(), [429, 200]],
			["the limited channel", () => rateLimitIntervalPasses(), { content: "after the limit" }],
		]);
	},
);

discord.it(
	"an empty bucket holds its own channel until it resets, and no other channel",
	[bucketExhausted],
	function* ({ createMessage, rateLimitIntervalPasses, startMessage, statuses, waitForRateLimit }) {
		yield* createMessage("earlier");
		yield* startMessage("after the reset");
		yield* waitForRateLimit();

		yield* outcomes([
			["another channel", () => createMessage("at once", "222"), { channelId: "222", content: "at once" }],
			["requests before the reset", () => statuses(), [200, 200]],
			["the channel after the reset", () => rateLimitIntervalPasses(), { channelId: "111", content: "after the reset" }],
		]);
	},
);

discord.it(
	"routes that share a bucket wait together once it is empty",
	[sharedBucket],
	function* ({ createMessage, editMessage, rateLimitIntervalPasses, startMessage, statuses, waitForRateLimit }) {
		const { id } = yield* createMessage("earlier");
		yield* editMessage(id, "takes the bucket's last request");
		yield* startMessage("after the reset");
		yield* waitForRateLimit();

		yield* outcomes([
			["requests before the reset", () => statuses(), [200, 200]],
			["the message after the reset", () => rateLimitIntervalPasses(), { content: "after the reset" }],
		]);
	},
);

discord.it(
	"a message that Discord still holds keeps back only the next message of its own channel",
	[silentMessage],
	function* ({ createMessage, discordHoldsMessage, history, requests, startMessage }) {
		yield* startMessage("held");
		yield* discordHoldsMessage();
		yield* startMessage("behind it");

		yield* outcomes([
			["another channel", () => createMessage("another channel", "222"), { content: "another channel" }],
			["the same channel's history", () => history(), [{ content: "held" }]],
			[
				"requests",
				() => requests(),
				[{ body: '{"content":"held"}' }, { path: "/channels/222/messages" }, { method: "GET", path: "/channels/111/messages" }],
			],
		]);
	},
);

discord.it(
	"a global limit fails the message after three repeats and holds every other channel, but no interaction's answer",
	[continuouslyLimited],
	function* ({
		answerInteraction,
		finalRetryIntervalPasses,
		rateLimitIntervalPasses,
		requests,
		retryIntervalPasses,
		startMessage,
		waitForRateLimit,
	}) {
		yield* startMessage("limited");
		yield* waitForRateLimit();
		yield* retryIntervalPasses();
		yield* retryIntervalPasses();
		expect(yield* finalRetryIntervalPasses()).toMatchObject({
			path: "/channels/111/messages",
			retryAfter: "1970-01-01T00:00:08.000Z",
			status: 429,
			tag: "RemoteRateLimited",
		});

		yield* startMessage("another channel", "222");
		yield* waitForRateLimit();
		yield* answerInteraction("on time");

		yield* outcomes([
			[
				"requests while the limit holds",
				() => requests(),
				[{ status: 429 }, { status: 429 }, { status: 429 }, { status: 429 }, { path: expect.stringContaining("/interactions/"), status: 204 }],
			],
			["the other channel after the limit", () => rateLimitIntervalPasses(), { channelId: "222" }],
		]);
	},
);

discord.it(
	"a message that is given up while it waits for a limit lets the channel's next one go out",
	[rateLimited],
	function* ({ cancelMessage, rateLimitIntervalPasses, startMessage, waitForRateLimit }) {
		yield* startMessage("given up");
		yield* waitForRateLimit();
		yield* cancelMessage();

		yield* startMessage("the next one");
		yield* waitForRateLimit();
		const created = yield* rateLimitIntervalPasses();

		expect(created.content).toBe("the next one");
	},
);
