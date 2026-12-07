import { expect } from "vitest";
import { cutOffWebhookBody, discord, droppedTokenCalls } from "#test/story.ts";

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

discord.it(
	"a webhook execute and interaction callback that lose their connection keep their tokens out of the failure",
	[droppedTokenCalls],
	function* ({ answerLostInteraction, executeLostWebhook }) {
		const webhook = yield* executeLostWebhook(WEBHOOK_TOKEN);
		const interaction = yield* answerLostInteraction(INTERACTION_TOKEN);

		expect([webhook.cause, interaction.cause]).toStrictEqual(["TransportError", "TransportError"]);
		expect(webhook.rendered).toContain("/webhooks/42/:token");
		expect(interaction.rendered).toContain("/interactions/5/:token/callback");
		expect(`${webhook.rendered}\n${interaction.rendered}`).not.toMatch(/secret-(?:webhook|interaction)-token/u);
	},
);

discord.it(
	"a webhook follow-up whose answer is cut off mid-body keeps the interaction token out of the failure",
	[cutOffWebhookBody],
	function* ({ answerThenLoseFollowUp }) {
		const { cause, rendered, token } = yield* answerThenLoseFollowUp();

		expect(cause).toBe("DecodeError");
		expect(rendered).toContain("/webhooks/100/:token");
		expect(rendered).not.toContain(token);
	},
);
