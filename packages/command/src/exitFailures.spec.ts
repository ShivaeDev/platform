import { expect } from "vitest";
import { command } from "#test/command.ts";

command.it("a command that exits zero answers its standard output", [], function* ({ output }) {
	expect(yield* output("process.stdout.write('done')")).toBe("done");
});

command.it(
	"a command that exits non-zero fails with its exit code and standard error, leaving its arguments out of the failure",
	[],
	function* ({ output }) {
		expect(yield* output("process.stderr.write('no such branch\\n'); process.exit(3)", ["token=s3cret"])).toStrictEqual({
			exitCode: 3,
			message: expect.not.stringContaining("s3cret"),
			stderr: "no such branch",
		});
	},
);

command.it("a failure keeps only the last 2000 characters of a long standard error", [], function* ({ output }) {
	expect(yield* output("process.stderr.write('x'.repeat(5000) + 'the cause'); process.exit(1)")).toMatchObject({
		stderr: `…${"x".repeat(1991)}the cause`,
	});
});

command.it("a full run answers a non-zero exit with its exit code and both outputs instead of failing", [], function* ({ result }) {
	expect(yield* result("process.stdout.write('partial'); process.stderr.write('broken'); process.exit(2)")).toStrictEqual({
		exitCode: 2,
		stderr: "broken",
		stdout: "partial",
	});
});

command.it("an executable that is not installed is recognised as missing", [], function* ({ missingExecutable }) {
	expect(yield* missingExecutable()).toBe("missing executable");
});
