import { Effect, FileSystem, Path } from "effect";
import { readInstalled } from "#installed.ts";
import { PAGE, writeFiles } from "#test/notesApp.ts";
import { argument, exportedApp, gradleBundle, localSignature, signatureOf, xcodeArchive } from "#test/release/signedFiles.ts";
import type { ToolAnswer, ToolCall, World } from "#test/release/World.ts";

function prints(stdout: string): ToolAnswer {
	return { exitCode: 0, stderr: "", stdout };
}

function fails(message: string, exitCode = 1): ToolAnswer {
	return { exitCode, stderr: `${message}\n`, stdout: "" };
}

const SILENT_SUCCESS = prints("");

export function nameOf({ args, tool }: ToolCall): string {
	if (tool === "java") {
		return args.includes("-version") ? "java" : "gradle";
	}
	if (tool === "gradlew") {
		return "gradle";
	}
	if (tool === "node") {
		return args[0]?.split("/").at(-1) ?? "";
	}
	if (tool === "xcodebuild") {
		return ["-exportArchive", "-version", "archive"].find((action) => args.includes(action)) ?? tool;
	}
	return tool === "xcrun" ? (args[0] ?? "") : tool;
}

function keychain({ keychain: { identities, password } }: World, call: ToolCall, service: string): ToolAnswer {
	if (call.args[0] === "find-identity") {
		return prints(
			`${identities.map((name, index) => `  ${index + 1}) ${"A1".repeat(20)} "${name}"`).join("\n")}\n     ${identities.length} valid identities found\n`,
		);
	}
	const found = argument(call, "-s") === service && argument(call, "-a") === "upload" && password !== undefined;
	return found ? prints(`${password}\n`) : fails("security: SecKeychainSearchCopyNext: The specified item could not be found in the keychain.", 44);
}

function onePassword({ keystore, passwordIn1Password }: World, { args }: ToolCall): ToolAnswer {
	return args[0] === "read" && args[1] === passwordIn1Password
		? prints(`${keystore.password}\n`)
		: fails(`[ERROR] could not read secret '${args[1]}': "Notes" isn't an item in the "Releases" vault`);
}

function keytool({ keystore, made }: World, call: ToolCall): ToolAnswer {
	if (call.args.includes("-printcert")) {
		return prints(made.signer ?? keystore.certificate);
	}
	if (call.password !== keystore.password) {
		return { exitCode: 1, stderr: "", stdout: "keytool error: java.io.IOException: keystore password was incorrect\n" };
	}
	return argument(call, "-alias") === "upload" ? prints(keystore.certificate) : fails("keytool error: java.lang.Exception: Alias does not exist");
}

const codesign = Effect.fn("ReleaseStory.codesign")(function* (call: ToolCall) {
	if (call.args.includes("--sign")) {
		yield* localSignature(call);
	}
	return call.args.includes("--display") ? prints(yield* signatureOf(call.args.at(-1) ?? "")) : SILENT_SUCCESS;
});

const testFlight = Effect.fn("ReleaseStory.testFlight")(function* (world: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	world.apple.uploads.push(yield* fs.readFile(argument(call, "-f")));
	return prints("UPLOAD SUCCEEDED with no errors\n");
});

// What Capacitor's command writes into a project that a release or its fake tools read. The stories of `sync` run the real one.
const linked = Effect.fn("ReleaseStory.linked")(function* ({ root }: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = call.args.at(-1) === "ios" ? "ios/App/App" : "android/app/src/main/assets";
	const { plugins } = yield* readInstalled(root);
	yield* writeFiles(path.join(root, folder), {
		"capacitor.config.json": yield* fs.readFileString(path.join(root, "capacitor.config.json")),
		"capacitor.plugins.json": JSON.stringify(
			plugins.map(({ name }) => ({ pkg: name })),
			undefined,
			"\t",
		),
	});
	return SILENT_SUCCESS;
});

export const toolAnswer = Effect.fn("ReleaseStory.toolAnswer")(function* (world: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const name = nameOf(call);
	const broken = world.broken.get(name);
	if (typeof broken === "object") {
		return broken;
	}
	switch (name) {
		case "-exportArchive":
			yield* exportedApp(world, call);
			return SILENT_SUCCESS;
		case "-version":
			return prints(`Xcode ${world.versions.xcode}\nBuild version 27B100\n`);
		case "altool":
			return yield* testFlight(world, call);
		case "archive":
			yield* xcodeArchive(world, call);
			return SILENT_SUCCESS;
		case "capacitor":
			return yield* linked(world, call);
		case "codesign":
			return yield* codesign(call);
		case "gradle":
			if (call.password !== world.keystore.password) {
				return fails("Make a release with: pnpm shivaedev-native release android");
			}
			yield* gradleBundle(world, call);
			return prints("BUILD SUCCESSFUL in 1s\n");
		case "jarsigner":
			return prints("jar verified.\n");
		case "java":
			return { exitCode: 0, stderr: `openjdk version "${world.versions.java}" 2026-10-20\n`, stdout: "" };
		case "keytool":
			return keytool(world, call);
		case "op":
			return onePassword(world, call);
		// The story's properties are written as JSON, which the real plutil reads as well.
		case "plutil":
			return prints(call.args.at(-1) === "-" ? call.input : yield* fs.readFileString(call.args.at(-1) ?? ""));
		case "security":
			return keychain(world, call, `${world.app.id}-android-upload`);
		case "vite.js":
			yield* writeFiles(argument(call, "--outDir"), { "index.html": PAGE });
			return SILENT_SUCCESS;
		default:
			return fails(`The story knows no ${name}`);
	}
});
