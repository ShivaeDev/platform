import { Effect } from "effect";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { discordDirectory } from "#discord/directory.ts";
import { guildRoutes } from "#discord/guildRoutes.ts";
import { discordInteractions } from "#discord/interactions.ts";
import { discordMessages } from "#discord/messages.ts";
import { discordReadback } from "#discord/readback.ts";
import { MISSING_ACCESS } from "#discord/replies.ts";
import { userRoutes } from "#discord/userRoutes.ts";

const CHANNEL_ROUTES = ["archivedThreads", "channel", "create", "edit", "list", "remove"];

export const discordRest = Effect.fnUntraced(function* () {
	const directory = discordDirectory();
	const messages = discordMessages(directory.state);
	const interactions = discordInteractions(directory.state, messages);
	const routes = {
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
	};
	const server = yield* fakeHttpService({ routes });
	// Each refusal is a repeating fault on the routes it covers, answered before any fault scripted after it, until its lift.
	function denies(covered: readonly string[], params: Readonly<Record<string, string>>) {
		return Effect.map(
			Effect.forEach(covered, (route) => server.scriptFault(route, { kind: "status", reply: MISSING_ACCESS }, { params, repeat: true })),
			(scripts) => ({ lift: Effect.forEach(scripts, (script) => script.lift, { discard: true }) }),
		);
	}
	return {
		...directory.controls,
		...discordReadback(directory.state, messages.messages),
		addMessage: messages.addMessage,
		bot: directory.state.bot,
		denyChannel: (channel: string) => denies(CHANNEL_ROUTES, { channel }),
		denyMemberList: (guild: string) => denies(["members"], { guild }),
		registerInteraction: interactions.register,
		server,
	};
});
