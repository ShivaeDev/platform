import { Stream } from "effect";
import { expect } from "vitest";
import { command } from "#test/command.ts";

command.it(
	"a started command keeps running while the caller reads its lines and receives the signal the caller sends",
	[],
	function* ({ signalAfterReady }) {
		expect(yield* signalAfterReady()).toStrictEqual({ exitCode: 0, lines: ["ready", "got SIGUSR2"] });
	},
);

command.it("a started command hands out its stdout and stderr as separate streams of lines", [], function* ({ lines }) {
	expect(yield* lines("process.stdout.write('one\\ntwo\\r\\nthree'); process.stderr.write('warned\\n'); process.exitCode = 2;")).toStrictEqual({
		exitCode: 2,
		stderr: ["warned"],
		stdout: ["one", "two", "three"],
	});
});

command.it("a command reads a stream of input as it arrives", [], function* ({ result }) {
	expect(yield* result("process.stdin.pipe(process.stdout);", { input: Stream.make("first\n", "second\n") })).toStrictEqual({
		exitCode: 0,
		stderr: "",
		stdout: "first\nsecond\n",
	});
});

command.it("a command whose scope closes is stopped with SIGTERM", [], function* ({ stopped }) {
	expect(yield* stopped()).toBe("SIGTERM");
});

command.it("a command whose scope closes is stopped with the signal the caller chose", [], function* ({ stopped }) {
	expect(yield* stopped({ killSignal: "SIGINT" })).toBe("SIGINT");
});

command.it("a command that ignores its stop signal is killed once forceKillAfter passes", [], function* ({ childRunning, stubborn }) {
	yield* stubborn({ forceKillAfter: "200 millis" });
	expect(yield* childRunning()).toBe(false);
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
