import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path } from "effect";

const DEFINE_SCRIPT = fileURLToPath(new URL("../adapters/defineScript.ts", import.meta.url));

export const packagedScript = Effect.fn("ScriptStory.packagedScript")(function* (extension: "js" | "ts") {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "packaged-script-" });
	const manifest = { bin: { greeter: `./bin.${extension}` }, name: "@example/greeting", type: "module", version: "2.5.0" };
	yield* fs.writeFileString(path.join(root, "package.json"), JSON.stringify(manifest));
	yield* fs.writeFileString(path.join(root, `bin.${extension}`), `import "./cli.${extension}";\n`);
	yield* fs.writeFileString(
		path.join(root, `cli.${extension}`),
		`import { defineScript } from ${JSON.stringify(DEFINE_SCRIPT)};\ndefineScript(import.meta, { description: "Greet." });\n`,
	);
	return { bin: path.join(root, `bin.${extension}`), source: path.join(root, extension === "js" ? "cli" : "cli.ts") };
});
