import { rmSync } from "node:fs";
import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { systemError } from "effect/PlatformError";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { loadConfig } from "#config/load.ts";
import { scan } from "#engine/session.ts";
import { sharedServices } from "#testing/adapters/sharedServices.ts";
import { seedTree } from "#testing/adapters/tree.ts";

const RULES = new Set(["manifests/valid", "suppressions/biome-overrides"]);

export const scanFileAccess = storyKit({
	*create() {
		const root = seedTree([
			{ content: '{"version":"1.0.0","name":"app"}\n', path: "package.json" },
			{ content: '{"formatter":{"enabled":false}}', path: "biome.json" },
		]);
		yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
		const config = yield* loadConfig(root, undefined);
		return { config: { ...config, active: config.active.filter(({ id }) => RULES.has(id)) }, root };
	},
	inspect: ({ root }) => ({ root }),
	layer: sharedServices,
	name: "Quality scan file access",
	stages: [],
	verbs: ({ config, root }, story) => ({
		findingsWhenRefused: Effect.fn("ScanFileAccess.findingsWhenRefused")(function* (path: string, reason: "NotFound" | "PermissionDenied") {
			story.tell(`quality scans the repository, and the file system answers ${reason} for ${path}`);
			const fs = yield* FileSystem.FileSystem;
			const refused = systemError({ _tag: reason, method: "readFileString", module: "FileSystem", pathOrDescriptor: path });
			const { violations } = yield* scan(config).pipe(
				Effect.provideService(FileSystem.FileSystem, {
					...fs,
					readFileString: (file, encoding) => (file === join(root, path) ? Effect.fail(refused) : fs.readFileString(file, encoding)),
				}),
			);
			return violations.map(({ file, message, rule }) => ({ file, message: message.replaceAll(root, "<root>"), rule }));
		}),
	}),
});
