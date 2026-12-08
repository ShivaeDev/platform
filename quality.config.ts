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
			"files": [
				"packages/agent-codex/src/adapters/process.ts",
				"packages/agent-opencode/src/adapters/serveOpencode.ts",
				"packages/local-postgres/src/server/appPostgres.ts",
				"packages/supervisor/src/spawn.ts",
				"packages/test-kits/src/host/adapters/process.ts",
				"script/package-check/adapters/server.ts",
				"script/starter-published/run.ts",
			],
			"reason":
				"Each owns a long-lived or streaming child: a server, an app server or a supervised worker read for readiness, an IPC host, or a run whose output is shown live while it is scanned. A run-to-completion command does not model that.",
			"rules": ["effect/process-starts"],
		},
		{
			"files": [
				"packages/quality/src/adapters/runWithHeapLimit.ts",
				"packages/quality/src/testing/adapters/cli.ts",
				"packages/quality/src/testing/adapters/git.ts",
				"packages/quality/src/testing/adapters/hookRepository.ts",
				"packages/quality/src/testing/adapters/qualityTree.ts",
				"packages/test-story/src/server/adapters/isolatedGit.ts",
			],
			"reason":
				"These run before an Effect runtime exists or behind published synchronous test helpers: Node fixes its heap limit at startup, and fixture setup calls the helpers synchronously.",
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
		"effect/tool-handlers": {
			options: {
				owners: [
					{ glob: "packages/mcp/src/toolHandlers.ts", reason: "This module wraps every MCP tool handler in the RPC error boundary." },
					{
						glob: "packages/service/src/test-support/**",
						reason: "Service fixtures prove that a native tool's dependencies carry a service's requirement tuple, which toolHandlers keeps.",
					},
				],
			},
		},
	},
	sources: [".agents", "AGENTS.md", "README.md", "docs", "examples", "packages", "script"],
});
