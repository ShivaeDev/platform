import { Effect, FileSystem, Path, Schema } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { withPeers } from "#frameworkCatalog.ts";
import { packTemplate } from "#packTemplate.ts";
import { Versions } from "#template.ts";

const decodePeers = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Struct({ peerDependencies: Schema.optional(Versions) })));

defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const packages = yield* path.fromFileUrl(new URL("../../", import.meta.url));
			const starter = path.join(packages, "../examples/starter");
			const commit = yield* commandOutput("git", ["rev-parse", "HEAD"], { cwd: starter });
			const repository = yield* fs.readFileString(path.join(packages, "../pnpm-workspace.yaml"));
			const manifests = yield* Effect.forEach(yield* fs.readDirectory(packages), (name) =>
				Effect.flatMap(fs.readFileString(path.join(packages, name, "package.json")), decodePeers),
			);
			const peers = new Set(manifests.flatMap(({ peerDependencies = {} }) => Object.keys(peerDependencies)));
			yield* packTemplate(starter, path.join(packages, "create-app/template.json"), commit.trim(), (workspace: string) =>
				withPeers(workspace, repository, peers),
			);
		}),
});
