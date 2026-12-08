import { toolHandlers } from "#rules/effect/toolHandlers.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const OWNER = { glob: "src/toolHandlers.ts", reason: "This module wraps every tool handler in the error boundary." };
const TOOLS =
	'import { Effect } from "effect";\nimport { McpServer, Tool, Toolkit } from "effect/ai";\nconst Tools = Toolkit.make(Tool.make("greet"));';

for (const [shape, content] of [
	[
		"a toolkit it serves",
		`${TOOLS}\nexport const served = McpServer.toolkit(Tools);\nexport const handlers = Tools.toLayer({ greet: () => Effect.void });`,
	],
	[
		"a served toolkit returned from a function",
		`${TOOLS}\nconst tools = () => Tools;\nexport const served = McpServer.toolkit(tools());\nexport const handlers = tools().toLayer({ greet: () => Effect.void });`,
	],
] as const) {
	ruleStory.it(
		`effect/tool-handlers reports the native toLayer of ${shape} outside the configured owner`,
		[effectResolves(), repositoryHas({ content, path: "src/tools.ts" }, { content, path: "src/toolHandlers.ts" })],
		function* ({ check, locations }) {
			yield* check(toolHandlers, { owners: [OWNER] });

			yield* assertThat(yield* locations(), (actual) => actual.toEqual([`src/tools.ts:${content.split("\n").length}`]));
		},
	);
}

ruleStory.it(
	"effect/tool-handlers reports a toolkit's native toLayer when another module serves it with McpServer",
	[
		effectResolves(),
		repositoryHas(
			{ content: 'import { Tool, Toolkit } from "effect/ai";\nexport const Tools = Toolkit.make(Tool.make("greet"));', path: "src/Tools.ts" },
			{
				content: 'import { McpServer } from "effect/ai";\nimport { Tools } from "./Tools.ts";\nexport const served = McpServer.toolkit(Tools);',
				path: "src/served.ts",
			},
			{
				content:
					'import { Effect } from "effect";\nimport { Tools } from "./Tools.ts";\nexport const handlers = Tools.toLayer({ greet: () => Effect.void });',
				path: "src/handlers.ts",
			},
		),
	],
	function* ({ check, locations }) {
		yield* check(toolHandlers);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/handlers.ts:3"]));
	},
);

ruleStory.it(
	"effect/tool-handlers points a served toolkit's native Layer to toolHandlers",
	[
		effectResolves(),
		repositoryHas({ content: `${TOOLS}\nMcpServer.toolkit(Tools);\nTools.toLayer({ greet: () => Effect.void });`, path: "src/tools.ts" }),
	],
	function* ({ check, messages }) {
		yield* check(toolHandlers);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Builds the handlers of a toolkit served with McpServer.toolkit through its native toLayer, which skips the RPC error boundary: Effect's McpServer then answers an undeclared failure with its own fixed text, and nothing redacts it or applies the application's wording. Use toolHandlers(toolkit, handlers) from @shivaedev/mcp/toolHandlers.ts.",
			]),
		);
	},
);

for (const [shape, content] of [
	[
		"a toolkit a language model calls",
		'import { Effect } from "effect";\nimport { LanguageModel, Tool, Toolkit } from "effect/ai";\nconst Assistant = Toolkit.make(Tool.make("greet"));\nconst handlers = Assistant.toLayer({ greet: () => Effect.void });\nexport const reply = LanguageModel.generateText({ prompt: "hi", toolkit: Assistant }).pipe(Effect.provide(handlers));',
	],
	[
		"an RPC group",
		'import { Effect } from "effect";\nimport { Rpc, RpcGroup } from "effect/rpc";\nconst Api = RpcGroup.make(Rpc.make("greet"));\nApi.toLayer({ greet: () => Effect.void });',
	],
] as const) {
	ruleStory.it(
		`effect/tool-handlers accepts the toLayer of ${shape}`,
		[effectResolves(), repositoryHas({ content, path: "src/tools.ts" })],
		function* ({ check, findings }) {
			yield* check(toolHandlers);

			yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
		},
	);
}
