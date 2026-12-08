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
	exceptions: [
		{
			"files": ["packages/command/src/runCommand.ts"],
			"reason": "This is the one runner that effect/process-starts sends every other process start to.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["packages/quality/src/adapters/runWithHeapLimit.ts"],
			"reason":
				"Node fixes its heap limit at startup, so quality's launcher starts itself again under the limit before the program or an Effect runtime loads, and stays only to forward signals and re-raise the child's.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": ["packages/mcp/src/test-support/stdio/story.ts"],
			"reason":
				"The kit proves Effect's McpClient.stdio transport, which takes a ChildProcess.Command and spawns it through ChildProcessSpawner itself, so the kit builds that command but starts no process.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": [
				"packages/github/src/test-support/readWithCliToken.ts",
				"packages/heavy-lock/src/test-support/lock.ts",
				"packages/local-postgres/src/test-support/cancellation.ts",
				"packages/local-postgres/src/test-support/connectionBoundary.ts",
				"packages/local-postgres/src/test-support/nativePostgres.ts",
				"packages/local-postgres/src/test-support/olderPostgres.ts",
				"packages/releases/src/test-support/effectApi.ts",
				"script/release/test-support/isolatedTools.ts",
			],
			"reason":
				"Each kit stands in for the ChildProcessSpawner its engine takes and rewrites or replaces the engine's ChildProcess.Command before the real spawner starts it, which the command runner cannot do because it hands back a RunningCommand, not a spawner handle.",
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
	rules: {
		"boundaries/auth-sql": {
			options: {
				owners: [
					{ glob: "packages/identity/src/server/better-auth/**", reason: "Identity owns Better Auth storage and provider integration." },
					{ glob: "examples/starter/src/server/migrations/0001_auth.ts", reason: "This migration creates the Better Auth tables." },
					{
						glob: "examples/starter/src/server/migrations/0004_stored_roles.ts",
						reason: "This migration normalizes stored Better Auth roles.",
					},
				],
			},
		},
		"boundaries/http-status": {
			options: {
				edge: [
					{
						glob: "script/package-check/pinnedTarballs.ts",
						reason: "The npm adapter selects unpublished release archives from registry responses.",
					},
					{
						glob: "packages/discord/src/restStatus.ts",
						reason: "Discord's REST adapter classifies provider rate limits before reading their retry delay.",
					},
					{ glob: "packages/github/src/status.ts", reason: "This HTTP adapter translates transport statuses into domain errors." },
					{ glob: "packages/identity/src/server/**", reason: "This HTTP adapter translates transport statuses into domain errors." },
					{
						glob: "packages/identity/src/test-support/better-auth/database.ts",
						reason: "This HTTP story adapter translates Better Auth responses into storage outcomes.",
					},
					{
						glob: "packages/identity/src/test-support/native-sessions/originVerbs.ts",
						reason: "This HTTP story adapter translates origin-check responses into caller outcomes.",
					},
					{ glob: "packages/pr-watch/src/requestFailure.ts", reason: "This HTTP adapter translates transport statuses into domain errors." },
					{
						glob: "packages/identity/src/client/adapters/authCall.ts",
						reason: "This Better Auth client adapter translates HTTP rate limits into typed AuthFailure errors.",
					},
					{
						glob: "packages/react/src/client/adapters/browserTracing.ts",
						reason: "The browser trace exporter reads a 404 from the host's trace route as a host without the route.",
					},
				],
			},
		},
		"boundaries/node-env": {
			options: {
				owners: [{ glob: "packages/environment/src/deployment.ts", reason: "This module is the one reading of NODE_ENV, and it fails closed." }],
			},
		},
	},
	sources: [".agents", "AGENTS.md", "README.md", "docs", "examples", "packages", "script"],
});
