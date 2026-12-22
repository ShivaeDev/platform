import process from "node:process";

const code = Number(process.argv[2]);

for (const signal of ["SIGHUP", "SIGTERM", "SIGINT"] as const) {
	process.on(signal, () => {
		process.stdout.write(`descendant received ${signal}\n`, () => {
			if (signal === "SIGINT") {
				process.exit(code);
			}
		});
	});
}
// The story ends the CLI's standard input when it stops, so a descendant the signal never reached does not outlive the story.
process.stdin.resume();
process.stdin.on("end", () => process.exit(1));
process.stdout.write("running\n");
