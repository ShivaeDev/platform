import { createServer } from "node:http";
import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type CliRun, runCli } from "#test/runCli.ts";
import { startHost } from "#test/startHost.ts";

const PREFIX = "browser-check: ";

export const browser = storyKit({
	clock: "test",
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const root = yield* fs.makeTempDirectoryScoped({ prefix: "browser-check-story-" });
		const host = yield* startHost;
		const run: { last: CliRun | undefined; password: string | undefined } = { last: undefined, password: undefined };
		return { host, root, run };
	},
	inspect: ({ host, run }) => ({ output: run.last, signIns: host.signIns }),
	layer: NodeServices.layer,
	name: "local browser check",
	stages: ["environment"],
	verbs: ({ host, root, run }, story) => {
		function inWords(line: string) {
			return line.replaceAll(host.url, "the app");
		}
		function finished() {
			return run.last === undefined ? Effect.die(new Error("Run the check before reading its result")) : Effect.succeed(run.last);
		}
		function reported({ stderr, stdout }: CliRun) {
			return `${stdout}\n${stderr}`
				.split("\n")
				.filter((line) => line.startsWith(PREFIX))
				.map((line) => inWords(line.slice(PREFIX.length)));
		}
		function runsAt(url: string, args: readonly string[]) {
			return Effect.map(runCli(root, url, args, run.password), (result) => {
				run.last = result;
			});
		}
		return {
			changesTheHeadingOfNotes: (heading: string) => {
				story.tell(`the heading of the app's notes changes to ${heading}`);
				return Effect.sync(() => {
					host.notes.heading = heading;
				});
			},
			checks: (...args: readonly string[]) => {
				story.tell(`browser-check looks at the running app with ${args.join(" ")}`);
				return runsAt(host.url, args);
			},
			checksAddress: (url: string) => {
				story.tell(`browser-check is given the address ${url}`);
				return runsAt(url, []);
			},
			checksTheStartingApp: Effect.fn("BrowserStory.checksTheStartingApp")(function* () {
				story.tell("browser-check looks at an app that starts a moment later");
				const { url } = yield* Effect.scoped(startHost);
				const server = createServer((_request, response) => response.end("<h1>Notes</h1>"));
				yield* Effect.addFinalizer(() => Effect.sync(() => server.close().closeAllConnections()));
				const starts = TestClock.withLive(Effect.sleep("3 seconds")).pipe(
					Effect.andThen(Effect.sync(() => server.listen(Number(new URL(url).port), "127.0.0.1"))),
				);
				yield* Effect.all([starts, runsAt(url, ["--text", "Notes"])], { concurrency: "unbounded", discard: true });
			}),
			checksTheStoppedApp: () => {
				story.tell("browser-check looks at an app that is not running");
				return Effect.flatMap(Effect.scoped(startHost), ({ url }) => runsAt(url, []));
			},
			errors: () => Effect.map(finished(), (result) => reported(result).filter((line) => line.includes(" threw: "))),
			outcome: () =>
				Effect.map(finished(), (result) => {
					if (result.code === 0) {
						return "passed";
					}
					const failure = reported({ ...result, stdout: "" }).at(-1);
					return `failed: ${failure ?? `exit code ${result.code} without a browser-check error`}`;
				}),
			pictures: () =>
				Effect.gen(function* () {
					const fs = yield* FileSystem.FileSystem;
					const folder = join(root, ".browser-check");
					const files = (yield* fs.exists(folder)) ? yield* fs.readDirectory(folder) : [];
					const pictures = files.filter((file) => file.endsWith(".png")).sort((one, other) => one.localeCompare(other));
					return yield* Effect.forEach(pictures, (file) => Effect.map(fs.readFile(join(folder, file)), (png) => `${file}: ${pngSize(png)}`));
				}),
			signIns: () => Effect.sync(() => host.signIns.map(({ email, password }) => `${email} with password ${password}`)),
			verdicts: () =>
				Effect.map(finished(), (result) =>
					reported(result)
						.filter((line) => line.startsWith(".browser-check/"))
						.map(verdict)
						.sort((one, other) => one.localeCompare(other)),
				),
		};
	},
});

function verdict(line: string) {
	return line
		.replace(".browser-check/", "")
		.replace(".png", "")
		.replace(/ in [\d.]+%.*/u, "");
}

function pngSize(png: Uint8Array) {
	const header = new DataView(png.buffer, png.byteOffset);
	return `${header.getUint32(16)}x${header.getUint32(20)}`;
}

export function alicePasswordSet() {
	return browser.trait("environment", "alice's password is set in the environment", ({ run }) => {
		run.password = "alice-password";
	});
}
