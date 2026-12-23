import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { HttpRouter } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DuplicateRegistration } from "#DuplicateRegistration.ts";
import { mcpRoutes } from "#server/routes.ts";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";
import { Access } from "#test/tools.ts";
import { toolHandlers } from "#toolHandlers.ts";

const Search = Toolkit.make(Tool.make("search", { failure: Outage, success: Answer }));

// Called once per audience, because a Layer the two audiences shared would be built, and so registered, only once.
const REGISTRATIONS = {
	prompt: () => McpServer.prompt({ content: () => Effect.succeed("summary"), name: "summary" }),
	resource: () => McpServer.resource({ content: Effect.succeed("handbook"), name: "handbook", uri: "story://handbook" }),
	"resource template": () => McpServer.resource`story://notes/${Schema.String}`({ content: () => Effect.succeed("note"), name: "notes" }),
	tool: () => McpServer.toolkit(Search).pipe(Layer.provide(toolHandlers(Search, { search: () => Effect.succeed({ text: "found" }) }))),
};

const nobody = Layer.succeed(SessionPolicy, { origin: () => false, provider: { get: () => Effect.die("An app that starts has no visitor yet") } });

export const startStory = storyKit({
	create: () => Effect.void,
	name: "an app that starts",
	stages: [],
	verbs: (_engine, story) => ({
		starts: (twice: keyof typeof REGISTRATIONS) => {
			story.tell(`the app starts with the same ${twice} for everyone and for administrators`);
			const audiences = [{ tools: REGISTRATIONS[twice]() }, { permission: Access.any, tools: REGISTRATIONS[twice]() }];
			return HttpRouter.toHttpEffect(
				mcpRoutes({ audiences, name: "Story app", path: "/mcp", resourceMetadataUrl: "https://app.test/resource", version: "1" }).pipe(
					HttpRouter.provideRequest(nobody),
				),
			).pipe(
				Effect.as("started"),
				Effect.catchDefect((defect) => (defect instanceof DuplicateRegistration ? Effect.succeed(defect.message) : Effect.die(defect))),
			);
		},
	}),
});
