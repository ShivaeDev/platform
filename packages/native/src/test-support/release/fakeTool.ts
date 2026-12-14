import { argv, cwd, exit, stderr, stdin, stdout } from "node:process";
import { text } from "node:stream/consumers";

// Stands in for a program of the phone's system: hands the call to the story and repeats its answer.
const [, , world, password, temporary, tool, ...args] = argv;
const body = JSON.stringify({ args, cwd: cwd(), input: await text(stdin), password, temporary, tool });
const answer = await (await fetch(`${world}/tool`, { body, method: "POST" })).json();
await new Promise((written) => {
	stdout.write(answer.stdout, written);
});
await new Promise((written) => {
	stderr.write(answer.stderr, written);
});
exit(answer.exitCode);
