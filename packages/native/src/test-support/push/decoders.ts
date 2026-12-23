import { existsSync } from "node:fs";
import process from "node:process";
import { Config, Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { writeFiles } from "#test/notesApp.ts";

const JAVA = `${Effect.runSync(Config.String("JAVA_HOME").pipe(Config.withDefault("")))}/bin`;

const JAVA_MAIN = `package com.example.notes;

public class Main {
    public static void main(String[] args) {
        try {
            System.out.print(PushSeal.open(args[0], args[1]));
        } catch (java.security.GeneralSecurityException refused) {
            System.out.print("refused");
        }
    }
}
`;

const SWIFT_MAIN = `import Foundation

let key = Data(base64Encoded: CommandLine.arguments[1])!
if let message = PushMessage.open(CommandLine.arguments[2], key: key) {
    let shown = ["b": message.b, "i": message.i, "r": message.r, "t": message.t].compactMapValues { $0 }
    print(String(data: try! JSONSerialization.data(withJSONObject: shown, options: [.sortedKeys, .withoutEscapingSlashes]), encoding: .utf8)!, terminator: "")
} else {
    print("refused", terminator: "")
}
`;

const DECODERS = {
	java: {
		compile: [`${JAVA}/javac`, "-d", ".", "PushSeal.java", "Main.java"],
		file: "android/app/src/main/java/com/example/notes/PushSeal.java",
		main: { "Main.java": JAVA_MAIN },
		run: [`${JAVA}/java`, "-cp", ".", "com.example.notes.Main"],
	},
	swift: {
		compile: ["swiftc", "-o", "open", "PushSeal.swift", "main.swift"],
		file: "ios/App/Push/Code/PushSeal.swift",
		main: { "main.swift": SWIFT_MAIN },
		run: ["./open"],
	},
} as const;

export const COMPILERS = {
	java: { configured: existsSync(`${JAVA}/javac`), requirement: "a JDK that JAVA_HOME names" },
	swift: { configured: process.platform === "darwin", requirement: "a Mac, whose Swift has Apple's cryptography" },
} as const;

export type Decoder = keyof typeof DECODERS;

const run = Effect.fn("NativeStory.run")(function* ([tool = "", ...args]: readonly string[], cwd: string) {
	const { exitCode, stderr, stdout } = yield* runCommand(tool, args, { cwd, extendEnv: true });
	return exitCode === 0 ? stdout : yield* Effect.die(new Error(stderr));
});

// Compiles the generated decoder alone, as the phone's own compiler does, and answers what it makes of a message.
export const decoderOf = Effect.fn("NativeStory.decoderOf")(function* (root: string, decoder: Decoder) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { compile, file, main, run: opens } = DECODERS[decoder];
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "native-decoder-" });
	yield* writeFiles(folder, { ...main, [path.basename(file)]: yield* fs.readFile(path.join(root, file)) });
	yield* run(compile, folder);
	return (key: string, sealed: string) => run([...opens, key, sealed], folder);
});
