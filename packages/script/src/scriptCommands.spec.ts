import { expect } from "vitest";
import { compiledAsGreeter, packagedAsGreeter, scripts } from "#test/kit.ts";

scripts.it("help names the script after its file and lists its subcommands", [], function* ({ start, finished }) {
	yield* start("--help");

	const result = yield* finished();
	expect(result).toMatchObject({ code: 0, output: expect.stringMatching(/Write a greeting\.[\s\S]*example[\s\S]*reach[\s\S]*Reach a host\./v) });
});

scripts.it("a failed subcommand prints what went wrong and why, then exits with the code of its error", [], function* ({ start, finished }) {
	yield* start("reach", "db.local");

	const result = yield* finished();
	expect(result).toMatchObject({ code: 3, stderr: "example: db.local did not answer\nCaused by: connection refused\n", stdout: "" });
});

scripts.it("a script that a package's bin loads takes the name of the bin", [packagedAsGreeter], function* ({ start, finished }) {
	yield* start("--help");

	const result = yield* finished();
	expect(result).toMatchObject({ code: 0, output: expect.stringContaining("greeter") });
});

scripts.it("a script answers --version with the version of its package", [packagedAsGreeter], function* ({ start, finished }) {
	yield* start("--version");

	const result = yield* finished();
	expect(result).toMatchObject({ code: 0, output: expect.stringContaining("2.5.0") });
});

scripts.it("a test imports the script without starting it and reads the typed failure of its command", [], function* ({ runImported }) {
	const failure = yield* runImported("reach", "db.local");

	expect(failure).toMatchObject({ _tag: "Unreachable", message: "db.local did not answer" });
});

scripts.it(
	"a script in a file called cli takes the name of its package's bin when it is started directly",
	[packagedAsGreeter],
	function* ({ finished, startSource }) {
		yield* startSource("--help");

		const result = yield* finished();
		expect(result).toMatchObject({ code: 0, output: expect.stringContaining("greeter") });
	},
);

scripts.it("a compiled script starts when its file extension is left out", [compiledAsGreeter], function* ({ finished, startSource }) {
	yield* startSource("--version");

	const result = yield* finished();
	expect(result).toMatchObject({ code: 0, output: expect.stringContaining("2.5.0") });
});
