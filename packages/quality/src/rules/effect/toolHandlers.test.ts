import { toolHandlers } from "#rules/effect/toolHandlers.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const OWNER = { glob: "src/toolHandlers.ts", reason: "This module wraps every tool handler in the error boundary." };
const TOOLS = 'import { Effect } from "effect";\nimport { Tool, Toolkit } from "effect/ai";\nconst Tools = Toolkit.make(Tool.make("greet"));';

for (const [shape, content] of [
	["a visible toolkit", `${TOOLS}\nexport const handlers = Tools.toLayer({ greet: () => Effect.void });`],
	[
		"a toolkit returned from a function",
		`${TOOLS}\nconst tools = () => Tools;\nexport const handlers = tools().toLayer({ greet: () => Effect.void });`,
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
	"effect/tool-handlers points a native tool Layer to toolHandlers",
	[effectResolves(), repositoryHas({ content: `${TOOLS}\nTools.toLayer({ greet: () => Effect.void });`, path: "src/tools.ts" })],
	function* ({ check, messages }) {
		yield* check(toolHandlers);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Builds MCP tool handlers with the toolkit's native toLayer, which skips the RPC error boundary: Effect's McpServer then answers an undeclared failure with its own fixed text, and nothing redacts it or applies the application's wording. Use toolHandlers(toolkit, handlers) from @shivaedev/mcp/toolHandlers.ts.",
			]),
		);
	},
);

ruleStory.it(
	"effect/tool-handlers accepts the toLayer of an RPC group",
	[
		effectResolves(),
		repositoryHas({
			content:
				'import { Effect } from "effect";\nimport { Rpc, RpcGroup } from "effect/rpc";\nconst Api = RpcGroup.make(Rpc.make("greet"));\nApi.toLayer({ greet: () => Effect.void });',
			path: "src/rpc.ts",
		}),
	],
	function* ({ check, findings }) {
		yield* check(toolHandlers);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	},
);
