import process from "node:process";

const signal = process.argv[2];
if (signal === undefined) {
	throw new Error("The signal fixture needs a signal to acknowledge.");
}

process.on(signal, () => {
	process.stdout.write(`descendant received ${signal}\n`, () => process.exit(0));
});
// The story ends the CLI's standard input when it stops, so a descendant the signal never reached does not outlive the story.
process.stdin.resume();
process.stdin.on("end", () => process.exit(1));
process.stdout.write("running\n");
