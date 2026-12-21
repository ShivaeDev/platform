import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { DiscordMessageSeed } from "#discord/messages.ts";
import { clientCalls, fakeWithClient } from "#test/discord/fakeClient.ts";

const Message = Schema.Struct({
	attachments: Schema.Array(Schema.Unknown),
	author: Schema.Struct({ username: Schema.String }),
	components: Schema.Array(Schema.Unknown),
	content: Schema.String,
	editedTimestamp: Schema.NullOr(Schema.String),
	embeds: Schema.Array(Schema.Unknown),
	flags: Schema.Number,
	id: Schema.String,
	reactions: Schema.optionalKey(Schema.Array(Schema.Unknown)),
	referencedMessage: Schema.optionalKey(Schema.Struct({ content: Schema.String })),
	timestamp: Schema.String,
	type: Schema.Number,
	webhookId: Schema.optionalKey(Schema.String),
}).pipe(Schema.encodeKeys({ editedTimestamp: "edited_timestamp", referencedMessage: "referenced_message", webhookId: "webhook_id" }));
const History = Schema.Array(Message);
const Interaction = Schema.Struct({ id: Schema.String, token: Schema.String });

function summarize({ author, id: _id, timestamp: _timestamp, ...message }: typeof Message.Type) {
	return { ...message, author: author.username };
}

function summary(raw: unknown) {
	const decoded = Schema.decodeUnknownOption(Message)(raw);
	return decoded._tag === "None" ? raw : summarize(decoded.value);
}

export const messageStory = storyKit({
	create: fakeWithClient,
	inspect: ({ server }) => ({ discord: server.requests.map(({ method, path, status }) => ({ method, path, status })) }),
	name: "Discord messages and interactions",
	stages: ["provider"],
	verbs: (engine, story) => {
		engine.server.narrate(story.tell);
		const { call, connect, nextEvent } = clientCalls(engine, story.tell);
		let interaction: typeof Interaction.Type | undefined;
		function history(query = "") {
			return call("GET", `/channels/111/messages${query}`).pipe(Effect.map(Schema.decodeUnknownSync(History)));
		}
		function idOf(content: string) {
			return history().pipe(Effect.map((messages) => messages.find((message) => message.content === content)?.id ?? "0"));
		}
		function contents(query: string) {
			return history(query).pipe(Effect.map((messages) => messages.map(({ content }) => content)));
		}
		function answering() {
			return interaction === undefined ? Effect.die("Start an interaction first") : Effect.succeed(interaction);
		}
		return {
			answer: (type: number, data?: unknown) =>
				Effect.flatMap(answering(), ({ id, token }) => {
					story.tell(`the bot answers the interaction with callback type ${type}`);
					return call("POST", `/interactions/${id}/${token}/callback`, { type, ...(data === undefined ? {} : { data }) });
				}),
			connect,
			editMessage: (content: string, body: unknown) =>
				Effect.flatMap(idOf(content), (id) => call("PATCH", `/channels/111/messages/${id}`, body)).pipe(Effect.map(summary)),
			editOriginal: (body: unknown) =>
				Effect.flatMap(answering(), ({ token }) => call("PATCH", `/webhooks/100/${token}/messages/@original`, body)).pipe(Effect.map(summary)),
			followUp: (body: unknown) => Effect.flatMap(answering(), ({ token }) => call("POST", `/webhooks/100/${token}`, body)).pipe(Effect.map(summary)),
			history: (query = "") => contents(query),
			historyAfter: (content: string, limit: number) => Effect.flatMap(idOf(content), (id) => contents(`?after=${id}&limit=${limit}`)),
			historyBefore: (content: string, limit: number) => Effect.flatMap(idOf(content), (id) => contents(`?before=${id}&limit=${limit}`)),
			interact: (options: { readonly data: unknown; readonly message?: string; readonly type?: number }) =>
				Effect.gen(function* () {
					story.tell("a member of the Story Guild uses the bot's interaction in #general");
					const message = options.message === undefined ? undefined : yield* idOf(options.message);
					interaction = Schema.decodeUnknownSync(Interaction)(
						yield* engine.interact({
							channel: "111",
							data: options.data,
							guild: "222",
							...(message === undefined ? {} : { message }),
							...(options.type === undefined ? {} : { type: options.type }),
							user: "201",
						}),
					);
				}),
			lastMessage: () => history("?limit=1").pipe(Effect.map(([latest]) => (latest === undefined ? undefined : summarize(latest)))),
			message: (content: string) => history().pipe(Effect.map((messages) => messages.find((message) => message.content === content))),
			messagesIn: (channel: string) => engine.messagesIn(channel),
			nextEvent,
			refusedSeed: (seed: Omit<DiscordMessageSeed, "author" | "channel">) =>
				engine.addMessage({ author: "201", channel: "111", ...seed }).pipe(
					Effect.as("seeded"),
					Effect.catchDefect((defect) => Effect.succeed(defect instanceof Error ? defect.message.split("\n")[0] : defect)),
				),
			removeMessage: (id: string) => call("DELETE", `/channels/111/messages/${id}`),
			replyTo: (content: string, body: Record<string, unknown>) =>
				Effect.flatMap(idOf(content), (id) => call("POST", "/channels/111/messages", { ...body, "message_reference": { "message_id": id } })).pipe(
					Effect.map(summary),
				),
			send: (body: unknown) => call("POST", "/channels/111/messages", body).pipe(Effect.map(summary)),
		};
	},
});

export const chatHistory = messageStory.trait("provider", "alice has posted five messages in #general, with reactions and an attachment", (fake) =>
	Effect.gen(function* () {
		yield* fake.addUser({ globalName: "Alice", id: "201", username: "alice" });
		yield* fake.addGuild({ id: "222", name: "Story Guild" });
		yield* fake.addChannel({ guild: "222", id: "111", name: "general" });
		yield* fake.addMember({ guild: "222", user: "201" });
		for (const content of ["one", "two", "three", "four", "five"]) {
			yield* fake.addMessage({
				author: "201",
				channel: "111",
				content,
				...(content === "two" ? { reactions: [{ count: 2, emoji: "👍" }] } : {}),
				...(content === "three" ? { attachments: [{ filename: "notes.txt", size: 12, url: "https://cdn.discord.test/notes.txt" }] } : {}),
			});
		}
	}),
);

export function messageSent(seed: Omit<DiscordMessageSeed, "author" | "channel">) {
	return messageStory.trait("provider", `alice has posted ${JSON.stringify(seed)} in #general`, (fake) =>
		fake.addMessage({ author: "201", channel: "111", ...seed }),
	);
}
