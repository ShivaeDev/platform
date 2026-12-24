import { Context, Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { permission } from "@shivaedev/access/permission.ts";
import { InternalServerError, NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser, SessionUserWithProviderAccounts } from "@shivaedev/identity/identity.ts";
import { toolHandlers } from "@shivaedev/mcp/toolHandlers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type AiClient, aiClient, localAiClient } from "#mcp/aiClient.ts";

const ReadStatistics = permission("notes.statistics.read");
const Failure = Schema.Union([NotFound, ServiceUnavailable, InternalServerError]);

class ArchiveDown extends Schema.TaggedError<ArchiveDown>()("ArchiveDown", { message: Schema.String }) {
	get isRetryable() {
		return true;
	}
}
class Notes extends Context.Service<Notes, ReadonlyMap<string, readonly string[]>>()("@shivaedev/test-kits/test/Notes") {}

const NoteTools = Toolkit.make(
	Tool.make("read_note", {
		dependencies: [SessionUser, Notes],
		failure: Failure,
		parameters: Schema.Struct({ id: Schema.Number }),
		success: Schema.Struct({ title: Schema.String }),
	}),
	Tool.make("whose_github", {
		dependencies: [SessionUserWithProviderAccounts],
		failure: Failure,
		success: Schema.Struct({ accountIds: Schema.Array(Schema.String) }),
	}),
	Tool.make("export_notes", { failure: Failure }),
	Tool.make("search_archive", { failure: Failure }),
);
const StatisticsTools = Toolkit.make(
	Tool.make("count_notes", { dependencies: [Notes], failure: Failure, success: Schema.Struct({ notes: Schema.Number }) }),
);
const WeatherTools = Toolkit.make(Tool.make("get_weather", { failure: Failure, success: Schema.Struct({ sky: Schema.String }) }));

const noteTools = McpServer.toolkit(NoteTools).pipe(
	Layer.provide(
		toolHandlers(NoteTools, {
			"export_notes": () => Effect.die(new Error("the export folder is gone")),
			"read_note": Effect.fnUntraced(function* ({ id }) {
				const own = (yield* Notes).get((yield* SessionUser).id) ?? [];
				const title = own[id];
				return title === undefined ? yield* new NotFound({ message: "Note not found" }) : { title };
			}),
			"search_archive": () => Effect.fail(new ArchiveDown({ message: "the archive refused the connection" })),
			"whose_github": Effect.fnUntraced(function* () {
				const accounts = yield* (yield* SessionUserWithProviderAccounts).providerAccounts;
				return { accountIds: accounts.map(({ accountId }) => accountId) };
			}),
		}),
	),
);
const statisticsTools = McpServer.toolkit(StatisticsTools).pipe(
	Layer.provide(
		toolHandlers(StatisticsTools, {
			"count_notes": () => Effect.map(Notes, (notes) => ({ notes: [...notes.values()].flat().length })),
		}),
	),
);
const weatherTools = McpServer.toolkit(WeatherTools).pipe(
	Layer.provide(toolHandlers(WeatherTools, { "get_weather": () => Effect.succeed({ sky: "clear" }) })),
);

const audiences = [{ tools: noteTools }, { permission: ReadStatistics, tools: statisticsTools }];
const people = {
	Ada: {
		email: "ada@app.test",
		emailVerified: true,
		id: "ada",
		name: "Ada",
		permissions: [ReadStatistics],
		providerAccounts: [{ accountId: "1001", providerId: "github" }],
	},
	Bob: { email: "bob@app.test", emailVerified: true, id: "bob", name: "Bob" },
};

export const notesTools = storyKit({
	*create() {
		const clients: Record<keyof typeof people | "nobody", AiClient> = {
			Ada: yield* aiClient(audiences, people.Ada),
			Bob: yield* aiClient(audiences, people.Bob),
			nobody: yield* localAiClient(weatherTools),
		};
		return clients;
	},
	layer: Layer.succeed(
		Notes,
		new Map([
			["ada", ["Milk"]],
			["bob", ["Keys"]],
		]),
	),
	name: "AI clients of a notes app",
	stages: [],
	verbs: (clients, story) => ({
		calls: (person: keyof typeof people | "nobody", tool: string, parameters?: Readonly<Record<string, unknown>>) => {
			story.tell(`the client of ${person} calls ${tool}`);
			return clients[person].calls(tool, parameters);
		},
		tools: (person: keyof typeof people | "nobody") => clients[person].tools(),
	}),
});
