import { Context, Effect, Layer, Queue, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { GatewayTransport } from "#GatewayTransport.ts";
import { DiscordGateway } from "#gateway/service.ts";
import type { GatewayDispatch } from "#gatewayProtocol.ts";
import { request } from "#request.ts";
import { layer as restLayer } from "#rest/layer.ts";
import { DiscordRest } from "#rest/service.ts";

const Refusal = Schema.fromJsonString(Schema.Struct({ code: Schema.Number, message: Schema.String }));

export const directoryStory = storyKit({
	*create() {
		const fake = yield* fakeDiscord();
		const context = yield* Layer.build(
			DiscordGateway.layer.pipe(
				Layer.provideMerge(restLayer),
				Layer.provide(
					Layer.mergeAll(
						FetchHttpClient.layer,
						Layer.succeed(DiscordConfig)({ apiUrl: fake.server.url, gatewayUrl: "wss://gateway.discord.test", intents: 513 }),
						Layer.succeed(DiscordToken)(Redacted.make("story-discord-token")),
						Layer.succeed(GatewayTransport)(fake.gateway.transport),
					),
				),
			),
		);
		const events = yield* Queue.unbounded<GatewayDispatch>();
		return { ...fake, context, events };
	},
	inspect: ({ server }) => ({ discord: server.requests.map(({ method, path, status }) => ({ method, path, status })) }),
	name: "Discord directory",
	stages: ["provider"],
	verbs: (engine, story) => {
		engine.server.narrate(story.tell);
		function call(method: HttpMethod, path: string, body?: unknown) {
			return request(method, path, Schema.Unknown, body).pipe(
				Effect.provideService(DiscordRest, Context.get(engine.context, DiscordRest)),
				Effect.catchTags({
					RemoteHttpError: (error) => Effect.succeed({ refused: error.status, ...Schema.decodeUnknownSync(Refusal)(error.bodyExcerpt) }),
					RemoteNotFound: (error) => Effect.succeed({ refused: error.status, ...Schema.decodeUnknownSync(Refusal)(error.bodyExcerpt) }),
				}),
			);
		}
		return {
			activeThreads: () => call("GET", "/guilds/222/threads/active"),
			archivedThreads: (query = "") => call("GET", `/channels/111/threads/archived/public${query}`),
			bot: () => call("GET", "/users/@me"),
			botGuilds: (query = "") => call("GET", `/users/@me/guilds${query}`),
			channel: (id: string) => call("GET", `/channels/${id}`),
			connect: () =>
				Effect.gen(function* () {
					story.tell("the bot connects to the Discord gateway");
					yield* Context.get(engine.context, DiscordGateway)
						.run((event) => Queue.offer(engine.events, event).pipe(Effect.asVoid))
						.pipe(Effect.forkScoped);
					return (yield* Queue.take(engine.events)).data;
				}),
			grantRole: (user: string, role: string) => {
				story.tell(`the bot gives user ${user} role ${role}`);
				return call("PUT", `/guilds/222/members/${user}/roles/${role}`);
			},
			guild: (query = "") => call("GET", `/guilds/222${query}`),
			guildChannels: () => call("GET", "/guilds/222/channels"),
			member: (user: string) => call("GET", `/guilds/222/members/${user}`),
			memberRoles: (user: string) =>
				request("GET", `/guilds/222/members/${user}`, Schema.Struct({ roles: Schema.Array(Schema.String) })).pipe(
					Effect.provideService(DiscordRest, Context.get(engine.context, DiscordRest)),
					Effect.map(({ roles }) => roles),
				),
			members: (query = "") => call("GET", `/guilds/222/members${query}`),
			openDirectMessage: (user: string) => {
				story.tell(`the bot opens a direct message with user ${user}`);
				return call("POST", "/users/@me/channels", { "recipient_id": user });
			},
			revokeRole: (user: string, role: string) => {
				story.tell(`the bot takes role ${role} from user ${user}`);
				return call("DELETE", `/guilds/222/members/${user}/roles/${role}`);
			},
			roles: () => call("GET", "/guilds/222/roles"),
			user: (id: string) => call("GET", `/users/${id}`),
		};
	},
});

export const storyGuild = directoryStory.trait("provider", "Discord knows the Story Guild with its channels, roles, members and threads", (fake) =>
	Effect.all([
		fake.addUser({ globalName: "Alice", id: "201", username: "alice" }),
		fake.addUser({ id: "202", username: "bob" }),
		fake.addUser({ id: "203", username: "carol" }),
		fake.addGuild({ id: "222", name: "Story Guild", ownerId: "201" }),
		fake.addChannel({ guild: "222", id: "111", name: "general" }),
		fake.addChannel({ guild: "222", id: "112", name: "announcements", position: 1, type: 5 }),
		fake.addRole({ guild: "222", id: "333", name: "Tester", position: 1 }),
		fake.addRole({ color: 15_158_332, guild: "222", id: "334", name: "Moderator", permissions: "8", position: 2 }),
		fake.addMember({ guild: "222", joinedAt: "2026-01-02T00:00:00.000000+00:00", online: true, roles: ["333"], user: "201" }),
		fake.addMember({ guild: "222", nick: "Bobby", user: "202" }),
		fake.addMember({ guild: "222", user: "203" }),
		fake.addThread({ id: "401", name: "Release walk", parent: "111" }),
		fake.addThread({ archivedAt: "2026-02-01T00:00:00.000000+00:00", id: "402", name: "January retro", parent: "111" }),
		fake.addThread({ archivedAt: "2026-03-01T00:00:00.000000+00:00", id: "403", name: "February retro", parent: "111" }),
	]),
);
