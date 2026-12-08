import { join, resolve } from "node:path";
import process from "node:process";
import { Effect, FileSystem, Schema } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";

const root = resolve(import.meta.dirname, "../..");
const compiler = join(root, "node_modules/typescript/bin/tsc");
const Manifest = Schema.fromJsonString(Schema.Struct({ name: Schema.String }));

export const declarationFiles = Effect.fnUntraced(function* () {
	const fs = yield* FileSystem.FileSystem;
	const directory = yield* fs.makeTempDirectoryScoped({ prefix: "jobs-declarations-" });
	yield* commandOutput(process.execPath, [
		compiler,
		"--project",
		join(root, "tsconfig.build.json"),
		"--emitDeclarationOnly",
		"--outDir",
		join(directory, "dist"),
	]);
	const manifest = yield* Schema.decodeUnknownEffect(Manifest)(yield* fs.readFileString(join(root, "package.json")));
	const entries = (yield* fs.readDirectory(join(directory, "dist"), { recursive: true })).filter((file) => file.endsWith(".d.ts"));
	yield* fs.writeFileString(
		join(directory, "package.json"),
		JSON.stringify({
			exports: { "./*.ts": { types: "./dist/*.d.ts" } },
			imports: { "#*.ts": "./dist/*.d.ts" },
			name: manifest.name,
			type: "module",
		}),
	);
	yield* fs.symlink(join(root, "node_modules"), join(directory, "node_modules"));
	yield* fs.writeFileString(
		join(directory, "consumer.ts"),
		entries
			.map(
				(file, index) =>
					`import type * as Entry${index} from "@shivaedev/jobs/${file.replace(/\.d\.ts$/u, ".ts")}";\nexport type Export${index} = typeof Entry${index};`,
			)
			.join("\n"),
	);
	yield* fs.writeFileString(
		join(directory, "tsconfig.json"),
		JSON.stringify({
			// Effect 4.1's crypto declarations name Web Crypto types that only lib.dom declares.
			compilerOptions: { lib: ["ESNext", "DOM"], noEmit: true, skipLibCheck: false },
			extends: join(root, "tsconfig.json"),
			include: ["consumer.ts"],
		}),
	);
	const stdout = yield* commandOutput(process.execPath, [compiler, "--project", join(directory, "tsconfig.json"), "--listFiles"]);
	return stdout.split("\n").filter((file) => file.includes("/pg-boss/") || /\/pg-boss@/u.test(file));
}, Effect.scoped);
