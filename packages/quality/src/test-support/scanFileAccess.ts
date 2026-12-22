import { rmSync } from "node:fs";
import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { type PlatformError, systemError } from "effect/PlatformError";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { loadConfig, type ResolvedConfig } from "#config/load.ts";
import { scan } from "#engine/session.ts";
import type { Violation } from "#engine/violation.ts";
import { services } from "#services.ts";
import { seedTree } from "#testing/adapters/tree.ts";

interface ScanState {
	readonly config: ResolvedConfig;
	read: Effect.Effect<string, PlatformError>;
	readonly root: string;
	target: string;
	violations: readonly Violation[] | undefined;
}

export const scanFileAccess = storyKit({
	*create() {
		const root = seedTree([
			{ content: '{"version":"1.0.0","name":"app"}\n', path: "package.json" },
			{ content: '{"name":"next"}\n', path: "packages/next/package.json" },
			{ content: '{"formatter":{"enabled":false}}', path: "biome.json" },
		]);
		yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
		const config = yield* loadConfig(root, undefined);
		const fs = yield* FileSystem.FileSystem;
		const engine: ScanState = {
			config: {
				...config,
				active: config.active.filter(({ id }) => ["manifests/valid", "manifests/sorted", "suppressions/biome-overrides"].includes(id)),
			},
			read: fs.readFileString(join(root, "package.json")),
			root,
			target: "package.json",
			violations: undefined,
		};
		const check = scan(engine.config).pipe(
			Effect.provideService(FileSystem.FileSystem, {
				...fs,
				readFileString: (path, encoding) => (path === join(root, engine.target) ? engine.read : fs.readFileString(path, encoding)),
			}),
			Effect.tap(({ violations }) =>
				Effect.sync(() => {
					engine.violations = violations;
				}),
			),
		);
		return { check, state: engine };
	},
	inspect: ({ state: { violations } }) => ({ violations }),
	layer: services,
	name: "Quality scan file access",
	stages: ["filesystem"],
	verbs: ({ check, state: engine }, story) => ({
		checks: () => {
			story.tell("quality scans the repository through the supplied file system");
			return check;
		},
		findings: () =>
			Effect.sync(() => engine.violations?.map(({ file, message, rule }) => ({ file, message: message.replaceAll(engine.root, "<root>"), rule }))),
	}),
});

export function unavailableRead(path: string, reason: "NotFound" | "PermissionDenied") {
	return scanFileAccess.trait("filesystem", `the supplied file system returns ${reason} for ${path}`, ({ state: engine }) => {
		engine.target = path;
		engine.read = Effect.fail(systemError({ _tag: reason, method: "readFileString", module: "FileSystem", pathOrDescriptor: path }));
	});
}
