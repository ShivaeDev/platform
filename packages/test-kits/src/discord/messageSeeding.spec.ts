import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chatHistory, messageSent, messageStory } from "#test/discord/messageStory.ts";

messageStory.it(
	"a seeded message keeps its id, time, type and webhook, and the bot's next message is newer",
	[chatHistory, messageSent({ content: "deployed", id: "1500000000000000001", sentAt: "2026-05-01T12:00:00Z", type: 20, webhookId: "9001" })],
	function* ({ history, message, send }) {
		expect(yield* message("deployed")).toMatchObject({
			id: "1500000000000000001",
			timestamp: "2026-05-01T12:00:00.000Z",
			type: 20,
			webhookId: "9001",
		});

		yield* send({ content: "thanks" });

		expect(yield* history("?limit=2")).toStrictEqual(["thanks", "deployed"]);
	},
);

messageStory.it(
	"messages seeded with only a time take their place in the history by that time",
	[
		chatHistory,
		messageSent({ content: "last year", sentAt: "2025-06-01T00:00:00Z" }),
		messageSent({ content: "same moment", sentAt: "2025-06-01T00:00:00Z" }),
	],
	function* ({ history }) {
		expect(yield* history()).toStrictEqual(["five", "four", "three", "two", "one", "same moment", "last year"]);
	},
);

messageStory.it(
	"a message seeded with only an id carries the time in that id",
	[chatHistory, messageSent({ content: "deployed", id: "175928847299117063" })],
	function* ({ message }) {
		expect(yield* message("deployed")).toMatchObject({ timestamp: "2016-04-30T11:18:25.796Z" });
	},
);

messageStory.it(
	"the fake refuses to seed an id that is not a snowflake or already taken, and a time that is no date or before Discord's ids begin",
	[chatHistory],
	function* ({ refusedSeed }) {
		yield* outcomes([
			["a name", () => refusedSeed({ id: "deploy" }), 'Message id "deploy" is not a snowflake.'],
			["a zero-padded number", () => refusedSeed({ id: "007" }), 'Message id "007" is not a snowflake.'],
			["a number over 64 bits", () => refusedSeed({ id: "18446744073709551616" }), 'Message id "18446744073709551616" is not a snowflake.'],
			["first use", () => refusedSeed({ id: "175928847299117063" }), "accepted"],
			["second use", () => refusedSeed({ id: "175928847299117063" }), "The fake Discord already has a message 175928847299117063"],
			["no date", () => refusedSeed({ sentAt: "yesterday" }), 'Message time "yesterday" is not a date.'],
			[
				"before Discord",
				() => refusedSeed({ sentAt: "2014-01-01T00:00:00Z" }),
				'Message time "2014-01-01T00:00:00Z" is before 2015, where Discord\'s ids begin.',
			],
		]);
	},
);
