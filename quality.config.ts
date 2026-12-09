import { defineConfig } from "@shivaedev/quality/config.ts";
import { catalogOnly } from "#quality/catalogOnly.ts";
import { catalogOverrides } from "#quality/catalogOverrides.ts";
import { exactCatalogVersion } from "#quality/exactCatalogVersion.ts";
import { libraryTiers } from "#quality/libraryTiers.ts";
import { migrationConvention } from "#quality/migrationConvention.ts";
import { platformShell } from "#quality/platformShell.ts";
import { serverKitImports } from "#quality/serverKitImports.ts";
import { starterBaseline } from "#quality/starterBaseline.ts";
import { unitModuleState } from "#quality/unitModuleState.ts";
import { unreadable } from "#quality/unreadable.ts";
import { workspaceSection } from "#quality/workspaceSection.ts";

export default defineConfig({
	// The starter's deployment kit spawns this script by path, so no import reaches it; the starter's own config declares it too.
	entries: ["examples/starter/src/test-support/deployApplication.ts"],
	exceptions: [
		{
			"files": [
				"packages/identity/src/server/better-auth/sessionAdministration.ts",
				"packages/identity/src/server/better-auth/sweepExpiredSessions.ts",
				"packages/identity/src/server/better-auth/test-support/accountDeletion.ts",
				"packages/identity/src/server/better-auth/test-support/exportAccounts.ts",
				"packages/identity/src/server/better-auth/test-support/foreignSchema.ts",
				"packages/identity/src/server/better-auth/testDatabase.ts",
			],
			"reason": "Identity owns Better Auth storage and provider integration.",
			"rules": ["boundaries/auth-sql"],
		},
		{
			"files": [
				"packages/github/src/status.ts",
				"packages/identity/src/server/better-auth/adapters/bearerSessions.ts",
				"packages/pr-watch/src/requestFailure.ts",
			],
			"reason": "This HTTP adapter translates transport statuses into domain errors.",
			"rules": ["boundaries/http-status"],
		},
		{
			"files": ["packages/identity/src/client/adapters/authCall.ts"],
			"reason": "This Better Auth client adapter translates HTTP rate limits into typed AuthFailure errors.",
			"rules": ["boundaries/http-status"],
		},
		{
			"files": ["packages/identity/src/test-support/better-auth/database.ts"],
			"reason": "This HTTP story adapter translates Better Auth responses into storage outcomes.",
			"rules": ["boundaries/http-status"],
		},
		{
			"files": ["packages/identity/src/test-support/native-sessions/originVerbs.ts"],
			"reason": "This HTTP story adapter translates origin-check responses into caller outcomes.",
			"rules": ["boundaries/http-status"],
		},
		{
			"files": ["packages/react/src/client/adapters/browserTracing.ts"],
			"reason": "The browser trace exporter reads a 404 from the host's trace route as a host without the route.",
			"rules": ["boundaries/http-status"],
		},
		{
			"files": ["packages/environment/src/deployment.ts"],
			"reason": "This module is the one reading of NODE_ENV, and it fails closed.",
			"rules": ["boundaries/node-env"],
		},
		{
			"files": ["packages/environment/src/publicOrigin.ts"],
			"reason": "This module is the one reading of PUBLIC_URL, and it requires it in a deployment.",
			"rules": ["boundaries/public-url"],
		},
		{
			"files": ["packages/command/src/runCommand.ts"],
			"reason": "This is the one runner that effect/process-starts sends every other process start to.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["packages/test-kits/src/process/commands.ts"],
			"reason":
				"A kit that stands in for an engine's ChildProcessSpawner rewrites the ChildProcess.Command the engine hands it before the real spawner starts it, and this is the one place that rewrite happens, because the command runner hands back a RunningCommand, not a spawner handle.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["packages/quality/src/adapters/runWithHeapLimit.ts"],
			"reason":
				"Node fixes its heap limit at startup, so quality's launcher starts itself again under the limit before the program or an Effect runtime loads, and stays only to forward signals and re-raise the child's.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["packages/test-kits/src/process/commands.unit.test.ts"],
			"reason":
				"The test builds and compares ChildProcess.Command values with no ChildProcessSpawner in its environment, so it reaches effect/process only for the data type and can start no process.",
			"rules": ["tests/story-specs"],
		},
		{
			"files": ["packages/mcp/src/test-support/stdio/story.ts"],
			"reason":
				"The kit proves Effect's McpClient.stdio transport, which takes a ChildProcess.Command and spawns it through ChildProcessSpawner itself, so the kit builds that command but starts no process.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["**", "!**/test-support/generated", "!**/test-support/*/generated", "!examples/starter"],
			"reason": "Generated clients are not source. The starter has a nested Biome config and runs its own Quality gate.",
			"rules": ["biome/files/includes"],
		},
		{
			"files": ["packages/build/src/refusedWire.spec.ts"],
			"reason":
				"The generator's refusals quote TypeScript's text of a template literal type, so the expected messages spell its string placeholder literally.",
			"rules": ["biome/lint/suspicious/noTemplateCurlyInString"],
		},
		{
			"files": ["packages/test/src/types.ts"],
			"reason":
				"test declares the shared test Layer bound. Layer's output slot is contravariant, so a never-only bound contextually types the caller's Layer.succeed so its service infers as never and the harness loses its types. any preserves service inference, and the never-output member accepts Layers that provide nothing, such as Layer.empty.",
			"rules": ["biome/lint/suspicious/noExplicitAny"],
		},
		{
			"files": ["packages/test/src/adapters/makeEffectIt.ts"],
			"reason":
				"Vitest parses a fixture's first parameter to discover the fixtures it depends on and throws unless it is an object destructuring pattern. The file-scoped Layer fixture depends on none, so its pattern is empty.",
			"rules": ["biome/lint/correctness/noEmptyPattern"],
		},
		{
			"files": ["packages/identity/src/server/better-auth/adapters/evictCachedAccount.ts"],
			"reason":
				"The eviction mirrors Better Auth's own `expiresIn || 604800` session default, so a zero lifetime falls back to the same week Better Auth uses.",
			"rules": ["biome/lint/nursery/useNullishCoalescing"],
		},
		{
			"files": ["packages/contract/src/test-support/fixtures/invalid/runReturnsAny.ts"],
			"reason":
				"This fixture must return JSON.parse's any from a command's run, because the compiler fixture spec proves contract's types reject exactly that return.",
			"rules": ["biome/lint/nursery/noUnsafeReturn"],
		},
		{
			"files": ["packages/quality/src/test-support/adoption.ts"],
			"reason":
				"The adoption story renders the component a fix rewrote, so the kit runs the transpiled source it just read from the seeded repository; no other loader evaluates a string of TSX output without writing a module.",
			"rules": ["biome/lint/nursery/noImpliedEval"],
		},
		{
			"files": ["packages/quality/src/testing/adapters/tree.ts"],
			"reason":
				"The list only collects seeded trees for removal and nothing reads it otherwise. A worker runs its files one after another, so a later file's cleanup removes only trees of stories that have ended.",
			"rules": ["tests/unit-module-state"],
		},
		{
			"files": ["packages/test-story/src/server/adapters/installOutbound.ts"],
			"reason":
				"Each story adds its outbound routes when it starts and removes them when it ends, and the last removal restores Node's dispatchers, so no route outlives its story.",
			"rules": ["tests/unit-module-state"],
		},
		{
			"files": ["packages/test-story/src/server/hookInference.ts", "packages/test-story/src/server/storyKit.ts"],
			"reason":
				"A story kit's after hooks default to Record<never, never> for a generic stage union. TypeScript relates that empty default to the single optional mapped type over the stages, but not to Readonly<Partial<Record>> over a generic key, so the Record form rejects every kit without after hooks.",
			"rules": ["biome/lint/nursery/useConsistentIndexedObjectStyle"],
		},
		{
			"files": ["packages/test-story/src/server/compositionTypes.ts"],
			"reason":
				"A composition collision is a mapped type so the compiler prints its message as a property name; TypeScript prints Readonly<Record> as an alias and hides the duplicate names from the author.",
			"rules": ["biome/lint/nursery/useConsistentIndexedObjectStyle"],
		},
	],
	local: [
		catalogOnly,
		catalogOverrides,
		exactCatalogVersion,
		libraryTiers,
		migrationConvention,
		platformShell,
		serverKitImports,
		starterBaseline,
		unitModuleState,
		unreadable,
		workspaceSection,
	],
	preCommit: "staged",
	sources: [".agents", "AGENTS.md", "README.md", "docs", "examples", "packages", "script"],
});
