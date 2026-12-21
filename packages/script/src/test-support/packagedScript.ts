import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path } from "effect";

const DEFINE_SCRIPT = fileURLToPath(new URL("../adapters/defineScript.ts", import.meta.url));

export const packagedScript = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "packaged-script-" });
	const manifest = { bin: { greeter: "./bin.ts" }, name: "@example/greeting", type: "module", version: "2.5.0" };
	yield* fs.writeFileString(path.join(root, "package.json"), JSON.stringify(manifest));
	yield* fs.writeFileString(path.join(root, "bin.ts"), 'import "./cli.ts";\n');
	yield* fs.writeFileString(
		path.join(root, "cli.ts"),
		`import { defineScript } from ${JSON.stringify(DEFINE_SCRIPT)};\ndefineScript(import.meta, { description: "Greet." });\n`,
	);
	return path.join(root, "bin.ts");
});
