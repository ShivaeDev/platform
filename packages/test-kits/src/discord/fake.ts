import { Effect } from "effect";
import { discordGateway } from "#discord/adapters/gateway.ts";
import type { DiscordInteractionSeed } from "#discord/interactions.ts";
import { discordRest } from "#discord/rest.ts";

export const fakeDiscord = Effect.fnUntraced(function* () {
	const { registerInteraction, ...rest } = yield* discordRest();
	const gateway = yield* discordGateway(rest.bot);
	return {
		...rest,
		gateway,
		interact: (seed: DiscordInteractionSeed) =>
			registerInteraction(seed).pipe(Effect.tap((interaction) => gateway.dispatch("INTERACTION_CREATE", interaction))),
	};
});
