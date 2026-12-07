import { expect } from "vitest";
import { command, KIT_DIRECTORY } from "#test/command.ts";

command.it("a command runs in the given working directory", [], function* ({ output }) {
	expect(yield* output("process.stdout.write(process.cwd())", [], { cwd: KIT_DIRECTORY })).toBe(KIT_DIRECTORY);
});

command.it("a command reads the given input on standard input", [], function* ({ output }) {
	expect(yield* output("process.stdin.on('data', (chunk) => process.stdout.write(String(chunk).toUpperCase()))", [], { input: "patch" })).toBe(
		"PATCH",
	);
});

command.it("a command given variables sees only those variables, as in Effect", [], function* ({ output }) {
	expect(yield* output("process.stdout.write(process.env.STAGE + ' ' + (process.env.PATH !== undefined))", [], { env: { "STAGE": "test" } })).toBe(
		"test false",
	);
});

command.it("a command given variables with extendEnv sees them on top of the caller's environment", [], function* ({ output }) {
	expect(
		yield* output("process.stdout.write(process.env.STAGE + ' ' + (process.env.PATH !== undefined))", [], {
			env: { "STAGE": "test" },
			extendEnv: true,
		}),
	).toBe("test true");
});
