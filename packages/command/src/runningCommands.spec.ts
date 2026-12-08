import { expect } from "vitest";
import { command } from "#test/command.ts";

command.it("a started command keeps running while the caller works and receives the signal the caller sends", [], function* ({ signalWhileRunning }) {
	expect(yield* signalWhileRunning()).toStrictEqual({ exitCode: 0, stderr: "", stdout: "ready got SIGUSR2" });
});

command.it("an inheriting command writes to the caller's own output and answers only its exit code", [], function* ({ result }) {
	expect(yield* result("process.stdout.write('shared'); process.stderr.write('shared'); process.exitCode = 3;", { inherit: true })).toStrictEqual({
		exitCode: 3,
		stderr: "",
		stdout: "",
	});
});

command.it("an interactive command reads what is typed into the caller's own stdin", [], function* ({ throughParent }) {
	expect(yield* throughParent(true)).toBe("typed");
});

command.it("a command that is neither given input nor interactive finds stdin closed", [], function* ({ throughParent }) {
	expect(yield* throughParent(false)).toBe("");
});
