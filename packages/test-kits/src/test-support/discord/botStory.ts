import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { DiscordMessageSeed } from "#discord/messages.ts";
import { defectLine } from "#test/discord/defectLine.ts";
import { fakeWithClient } from "#test/discord/fakeWithClient.ts";

const Sent = Schema.Struct({ content: Schema.String });
const Interaction = Schema.Struct({ id: Schema.String, token: Schema.String });

// A refusal reads back as its status and code; a message Discord accepted reads back as its content.
function sentOrRefused(answer: unknown) {
	const sent = Schema.decodeUnknownOption(Sent)(answer);
	return sent._tag === "Some" ? sent.value.content : answer;
}

export const botStory = storyKit({
	create: fakeWithClient,
	inspect: ({ server }) => ({ discord: server.requests.map(({ method, path, status }) => ({ method, path, status })) }),
	name: "Discord",
	stages: ["provider"],
	verbs: (engine, story) => {
		engine.server.narrate(story.tell);
		const { call } = engine;
		let interaction: typeof Interaction.Type | undefined;
		function answering() {
			return interaction === undefined ? Effect.die("Start an interaction first") : Effect.succeed(interaction);
		}
		function post(channel: string, body: unknown) {
			return call("POST", `/channels/${channel}/messages`, body).pipe(Effect.map(sentOrRefused));
		}
		function wrote(author: string, channel: string, content: string) {
			story.tell(`user ${author} has written ${JSON.stringify(content)} in channel ${channel}`);
			return Effect.map(engine.addMessage({ author, channel, content }), ({ id }) => id);
		}
		return {
			acceptToken: (token: string) => {
				story.tell(`Discord accepts a second bot token, ${token}`);
				return engine.acceptToken(token);
			},
			aliceWrote: (channel: string, content: string) => wrote("201", channel, content),
			answer: (type: number, content: string) =>
				Effect.flatMap(answering(), ({ id, token }) => call("POST", `/interactions/${id}/${token}/callback`, { data: { content }, type })),
			deleteMessage: (channel: string, id: string) => call("DELETE", `/channels/${channel}/messages/${id}`),
			editMessage: (channel: string, id: string, body: unknown) =>
				call("PATCH", `/channels/${channel}/messages/${id}`, body).pipe(Effect.map(sentOrRefused)),
			embedsIn: (channel: string) => Effect.map(engine.messagesIn(channel), (messages) => messages.map(({ embeds }) => embeds)),
			followUp: (content: string) =>
				Effect.flatMap(answering(), ({ token }) => call("POST", `/webhooks/100/${token}`, { content })).pipe(Effect.map(sentOrRefused)),
			grantRole: (user: string, role: string) => call("PUT", `/guilds/222/members/${user}/roles/${role}`),
			interact: () => {
				story.tell("alice uses the bot's /release command in #general");
				return Effect.gen(function* () {
					interaction = Schema.decodeUnknownSync(Interaction)(
						yield* engine.interact({ channel: "111", data: { name: "release" }, guild: "222", user: "201" }),
					);
				});
			},
			misreads: ({ channel, member }: { readonly channel?: string; readonly member?: string }) =>
				member === undefined ? defectLine(engine.messagesIn(channel ?? "")) : defectLine(engine.rolesOf("222", member)),
			misseeds: (seed: Pick<DiscordMessageSeed, "id" | "sentAt">) => defectLine(engine.addMessage({ author: "201", channel: "111", ...seed })),
			openDirectMessage: (user: string) => call("POST", "/users/@me/channels", { "recipient_id": user }),
			post: (channel: string, content: string) => post(channel, { content }),
			send: (body: unknown) => post("111", body),
			statusWith: (token: string) =>
				Effect.promise(() => fetch(`${engine.server.url}/users/@me`, { headers: { authorization: `Bot ${token}` } })).pipe(
					Effect.map(({ status }) => status),
				),
			wrote: (channel: string, content: string) => wrote(engine.bot.id, channel, content),
		};
	},
});

export const storyGuild = botStory.trait("provider", "alice is in the Story Guild, which has #general, a role and an archived thread", (fake) =>
	Effect.all([
		fake.addUser({ globalName: "Alice", id: "201", username: "alice" }),
		fake.addGuild({ id: "222", name: "Story Guild" }),
		fake.addChannel({ guild: "222", id: "111", name: "general" }),
		fake.addRole({ guild: "222", id: "333", name: "Tester" }),
		fake.addMember({ guild: "222", user: "201" }),
		fake.addThread({ archivedAt: "2026-02-01T00:00:00.000000+00:00", id: "402", name: "January retro", parent: "111" }),
	]),
);
