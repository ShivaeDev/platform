import { Effect } from "effect";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { discordDirectory } from "#discord/directory.ts";
import { guildRoutes } from "#discord/guildRoutes.ts";
import { discordInteractions } from "#discord/interactions.ts";
import { discordMessages } from "#discord/messages.ts";
import { userRoutes } from "#discord/userRoutes.ts";

export const discordRest = Effect.fnUntraced(function* () {
	const directory = discordDirectory();
	const messages = discordMessages(directory.state);
	const interactions = discordInteractions(directory.state, messages);
	const server = yield* fakeHttpService({
		routes: {
			...guildRoutes(directory.state),
			...userRoutes(directory.state),
			...messages.routes,
			...interactions.routes,
			gatewayBot: {
				method: "GET",
				path: "/gateway/bot",
				reply: () => ({
					body: {
						"session_start_limit": { "max_concurrency": 1, remaining: 999, "reset_after": 0, total: 1000 },
						shards: 1,
						url: "wss://gateway.discord.test",
					},
				}),
			},
		},
	});
	return { ...directory.controls, addMessage: messages.addMessage, bot: directory.state.bot, registerInteraction: interactions.register, server };
});
