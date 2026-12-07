import { expect } from "vitest";
import { continuouslyLimited, discord, silentInteractionCallback } from "#test/story.ts";

discord.it(
	"an interaction answer Discord holds leaves another interaction's answer free",
	[silentInteractionCallback],
	function* ({ answerInteraction, discordHoldsInteractionAnswer, interactionArrives, requests, startInteractionAnswer }) {
		const held = yield* interactionArrives();
		const other = yield* interactionArrives();
		yield* startInteractionAnswer(held, "held");
		yield* discordHoldsInteractionAnswer();

		yield* answerInteraction(other, "answered");

		expect((yield* requests()).map(({ path, status }) => ({ path: path.split("/")[2], status }))).toStrictEqual([
			{ path: held.id, status: "pending" },
			{ path: other.id, status: 204 },
		]);
	},
);

discord.it(
	"a global rate limit does not delay an interaction answer",
	[continuouslyLimited],
	function* ({ answerInteraction, interactionArrives, requests, startMessage, waitForRateLimit }) {
		const interaction = yield* interactionArrives();
		yield* startMessage("limited");
		yield* waitForRateLimit();

		yield* answerInteraction(interaction, "on time");

		expect((yield* requests()).map(({ method, path, status }) => `${method} ${path.split("/")[1]} ${status}`)).toStrictEqual([
			"POST channels 429",
			"POST interactions 204",
		]);
	},
);
