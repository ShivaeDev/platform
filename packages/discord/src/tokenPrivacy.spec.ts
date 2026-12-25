import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { cutOffWebhookBody, discord, droppedTokenCalls, refusedThenDropped } from "#test/story.ts";

const TOKEN = "secret-token";
const TOKENLESS_CALL = ["DiscordRest.request", "DiscordRest.request > DiscordRest.wait", "DiscordRest.request > DiscordRest.observe"];

discord.it(
	"the bot's token is in no failure, trace or log of a bot that Discord turns away",
	[refusedThenDropped],
	function* ({ connect, dropSocket, gatewayFails, loggedText, messageFails, spanAttributeValues, spanPaths }) {
		const refused = yield* messageFails("refused");
		const dropped = yield* messageFails("dropped");
		yield* connect();
		yield* dropSocket(4004);
		const closed = yield* gatewayFails();

		yield* outcomes([
			["failures", [refused.status, dropped.cause, closed.code], [401, "TransportError", 4004]],
			[
				"traces",
				() => spanPaths(),
				expect.arrayContaining([
					"DiscordRest.request > POST",
					"DiscordGateway.run > DiscordRest.request > GET",
					"DiscordGateway.run > Discord.gatewayConnection",
				]),
			],
		]);
		const recorded = [refused.rendered, dropped.rendered, closed.rendered, yield* spanAttributeValues(), yield* loggedText()].join("\n");
		expect(recorded).toMatch(/TransportError \(POST http\S+\/channels\/111\/messages\)/u);
		expect(recorded).not.toContain("story-discord-token");
	},
);

discord.it(
	"a refused webhook or interaction call keeps its token out of the failure, and its trace has no HTTP span",
	[],
	function* ({ interactionAnswerFails, spanAttributeValues, spanPaths, webhookFails }) {
		const webhook = yield* webhookFails(TOKEN);
		const interaction = yield* interactionAnswerFails(TOKEN);

		yield* outcomes([
			["webhook", webhook, { path: "/webhooks/42/:token", rendered: expect.not.stringContaining(TOKEN), tag: "RemoteNotFound" }],
			["interaction", interaction, { path: "/interactions/5/:token/callback", rendered: expect.not.stringContaining(TOKEN), tag: "RemoteNotFound" }],
			["traced calls", () => spanPaths(), [...TOKENLESS_CALL, ...TOKENLESS_CALL]],
			["traced attribute values", () => spanAttributeValues(), []],
		]);
	},
);

discord.it(
	"a webhook or interaction call that loses its connection keeps its token out of the failure",
	[droppedTokenCalls],
	function* ({ interactionAnswerFails, webhookFails }) {
		yield* outcomes([
			["webhook", () => webhookFails(TOKEN), { cause: "TransportError", path: "/webhooks/42/:token", rendered: expect.not.stringContaining(TOKEN) }],
			[
				"interaction",
				() => interactionAnswerFails(TOKEN),
				{ cause: "TransportError", path: "/interactions/5/:token/callback", rendered: expect.not.stringContaining(TOKEN) },
			],
		]);
	},
);

discord.it("a webhook call whose answer is cut off keeps its token out of the failure", [cutOffWebhookBody], function* ({ webhookFails }) {
	const failure = yield* webhookFails(TOKEN);

	expect(failure).toMatchObject({ cause: "DecodeError", path: "/webhooks/42/:token", rendered: expect.not.stringContaining(TOKEN) });
});

discord.it("a bot without its token variable fails by naming it, before any request", [], function* ({ createMessageWithTokenFrom, requests }) {
	yield* outcomes([
		["missing", () => createMessageWithTokenFrom({}), expect.stringMatching(/^not configured: .*DISCORD_TOKEN/su)],
		["empty", () => createMessageWithTokenFrom({ "DISCORD_TOKEN": "" }), expect.stringMatching(/^not configured: .*DISCORD_TOKEN/su)],
		["requests", () => requests(), []],
	]);
});

discord.it(
	"an application that names its own token variable sends that token, also when it was pasted with a line break",
	[],
	function* ({ createMessageWithTokenFrom, requests }) {
		yield* createMessageWithTokenFrom({ "BOT_TOKEN": "story-discord-token\n", "DISCORD_TOKEN": "unused-token" }, "BOT_TOKEN");

		expect(yield* requests()).toMatchObject([{ authorization: "Bot story-discord-token" }]);
	},
);
