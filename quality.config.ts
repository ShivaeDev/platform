import { defineConfig } from "@shivaedev/quality/config.ts";
import { catalogOverrides } from "#quality/catalogOverrides.ts";
import { libraryTiers } from "#quality/libraryTiers.ts";
import { migrationConvention } from "#quality/migrationConvention.ts";
import { platformShell } from "#quality/platformShell.ts";

export default defineConfig({
	exceptions: [
		{
			"files": ["packages/sql/src/tableOptions.ts"],
			"reason":
				"A table that is described wrongly has one error, at the option that is wrong. The repository it would have made takes anything, or every use of it in the app would repeat the error.",
			"rules": ["biome/lint/suspicious/noExplicitAny"],
		},
		{
			"files": ["packages/kit/kit.css"],
			"reason":
				"A control that opens or asks is several elements, and Effect's views return one. `display: contents` takes the box of that one away, so a row or a list still lays out the control itself. The rule warns about it because of tables and buttons that lost their meaning, and this is a span that has none.",
			"rules": ["biome/lint/suspicious/useBaseline"],
		},
		{
			"files": ["packages/table/table.css"],
			"reason":
				"Only the browser can place a list beside its button and turn a narrow table into lists without measuring. One that cannot opens the list in the middle of the screen, and the table scrolls sideways.",
			"rules": ["biome/lint/suspicious/useBaseline"],
		},
		{
			"files": ["packages/react/src/websiteBuild.dom.spec.ts"],
			"reason": "A website is built on Node, where no window is, from pages with JSX, which only the tests with a page can load.",
			"rules": ["comments/no-environment-pragma"],
		},
		{
			"files": ["packages/identity/src/server/better-auth/testDatabase.ts"],
			"reason": "Identity owns Better Auth storage and provider integration.",
			"rules": ["boundaries/auth-sql"],
		},
		{
			"files": ["packages/jobs/src/test-support/layer.ts"],
			"reason": "Jobs owns pg-boss's storage, and only SQL can make it forget the time a story with a later clock left behind.",
			"rules": ["boundaries/queue-sql"],
		},
		{
			"files": ["packages/mcp/src/mcpTools.ts", "packages/server/src/hostBoundary.ts"],
			"reason": "These two modules put the host's error boundary around the handlers they serve.",
			"rules": ["biome/lint/style/noRestrictedImports"],
		},
		{
			"files": ["packages/command/src/runCommand.ts"],
			"reason": "This is the one runner that every other process start goes through.",
			"rules": ["biome/lint/style/noRestrictedImports"],
		},
		{
			"files": ["packages/test-kits/src/process/commands.ts"],
			"reason":
				"A kit that stands in for an engine's ChildProcessSpawner rewrites the ChildProcess.Command the engine hands it before the real spawner starts it, and this is the one place that rewrite happens, because the command runner hands back a RunningCommand, not a spawner handle.",
			"rules": ["biome/lint/style/noRestrictedImports"],
		},
		{
			"files": ["packages/mcp/src/test-support/stdio/spawnProgram.ts"],
			"reason":
				"The kit proves Effect's McpClient.stdio transport, which takes a ChildProcess.Command and spawns it through ChildProcessSpawner itself, so the kit builds that command but starts no process.",
			"rules": ["biome/lint/style/noRestrictedImports"],
		},
		{
			"files": ["**", "!**/test-support/generated", "!**/test-support/*/generated", "!examples/starter", "!examples/website"],
			"reason": "Generated clients are not source. The starter and the website are applications with a Biome config and a Quality gate of their own.",
			"rules": ["biome/files/includes"],
		},
		{
			"files": ["packages/build/src/refusals.spec.ts"],
			"reason":
				"The generator's refusals quote TypeScript's text of a template literal type, so the expected messages spell its string placeholder literally.",
			"rules": ["biome/lint/suspicious/noTemplateCurlyInString"],
		},
		{
			"files": ["packages/test-story/src/server/runner/types.ts"],
			"reason":
				"test-story declares the shared test Layer bound. Layer's output slot is contravariant, so a never-only bound contextually types the caller's Layer.succeed so its service infers as never and the harness loses its types. any preserves service inference, and the never-output member accepts Layers that provide nothing, such as Layer.empty.",
			"rules": ["biome/lint/suspicious/noExplicitAny"],
		},
		{
			"files": ["packages/test-story/src/server/runner/adapters/makeEffectIt.ts"],
			"reason":
				"Vitest parses a fixture's first parameter to discover the fixtures it depends on and throws unless it is an object destructuring pattern. The file-scoped Layer fixture depends on none, so its pattern is empty.",
			"rules": ["biome/lint/correctness/noEmptyPattern"],
		},
		{
			"files": ["packages/contract/src/test-support/fixtures/mistakes.ts"],
			"reason":
				"One of these mistakes must return JSON.parse's any from a command's run, because the compiler fixture spec proves contract's types reject exactly that return.",
			"rules": ["biome/lint/nursery/noUnsafeReturn"],
		},
		{
			"files": ["packages/test-story/src/server/hookInference.ts", "packages/test-story/src/server/storyKit.ts"],
			"reason":
				"A story kit's after hooks default to Record<never, never> for a generic stage union. TypeScript relates that empty default to the single optional mapped type over the stages, but not to Readonly<Partial<Record>> over a generic key, so the Record form rejects every kit without after hooks.",
			"rules": ["biome/lint/nursery/useConsistentIndexedObjectStyle"],
		},
	],
	local: [catalogOverrides, libraryTiers, migrationConvention, platformShell],
	sources: [".agents", "AGENTS.md", "README.md", "docs", "examples", "packages", "script"],
});
