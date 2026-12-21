import { Effect, Record } from "effect";
import { type FakeHttpFault, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { discordDirectory } from "#discord/directory.ts";
import { guildDenial } from "#discord/guildDenial.ts";
import { guildRoutes } from "#discord/guildRoutes.ts";
import { discordInteractions } from "#discord/interactions.ts";
import { discordMessages } from "#discord/messages.ts";
import { discordReadback } from "#discord/readback.ts";
import { MISSING_ACCESS } from "#discord/replies.ts";
import { userRoutes } from "#discord/userRoutes.ts";

const CHANNEL_ROUTES = ["archivedThreads", "channel", "create", "edit", "list", "remove"];
const OUTAGE: FakeHttpFault = { kind: "status", reply: { body: { code: 0, message: "503: Service Unavailable" }, status: 503 } };

export const discordRest = Effect.fnUntraced(function* () {
	const directory = discordDirectory();
	const messages = discordMessages(directory.state);
	const interactions = discordInteractions(directory.state, messages);
	const { denyGuild, guarded } = guildDenial(directory.state);
	const routes = {
		...Record.map({ ...guildRoutes(directory.state), ...userRoutes(directory.state), ...messages.routes }, guarded),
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
	function refuse(covered: readonly string[], fault: FakeHttpFault, params?: Readonly<Record<string, string>>) {
		return Effect.map(
			Effect.forEach(covered, (route) => server.scriptFault(route, fault, { repeat: true, ...(params === undefined ? {} : { params }) })),
			(scripts) => ({ lift: Effect.forEach(scripts, (script) => script.lift, { discard: true }) }),
		);
	}
	const denied = { kind: "status", reply: MISSING_ACCESS } as const;
	return {
		...directory.controls,
		...discordReadback(directory.state, messages.messages),
		addMessage: messages.addMessage,
		bot: directory.state.bot,
		denyChannel: (channel: string) => refuse(CHANNEL_ROUTES, denied, { channel }),
		denyGuild,
		denyMemberList: (guild: string) => refuse(["members"], denied, { guild }),
		outage: () => refuse(Object.keys(routes), OUTAGE),
		registerInteraction: interactions.register,
		server,
	};
});
