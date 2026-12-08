import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const moduleUrl = new URL("../server/adapters/postgresTestUrl.ts", import.meta.url).href;

export const postgresGate = storyKit({
	create: () => Effect.succeed<{ env: Record<string, string> }>({ env: {} }),
	layer: NodeServices.layer,
	name: "PostgreSQL test collection",
	stages: ["environment"],
	verbs: (engine, story) => ({
		collect: (name = "GATE_TEST_DATABASE_URL") =>
			Effect.gen(function* () {
				story.tell("the test kit declares its PostgreSQL URL gate");
				const result = yield* runCommand(
					process.execPath,
					[
						"--conditions=@shivaedev/source",
						"--input-type=module",
						"--eval",
						`import { Redacted } from "effect"; import { postgresTestUrl } from ${JSON.stringify(moduleUrl)}; const gate = postgresTestUrl(${JSON.stringify(name)}); console.log(JSON.stringify({ ...gate, url: gate.configured ? Redacted.value(gate.url) : undefined }));`,
					],
					{ env: engine.env },
				);
				return { error: result.stderr, exitCode: result.exitCode, output: result.stdout.trim() };
			}),
	}),
});

export function databaseEnvironment(url: string | undefined, ci: string | undefined, name = "GATE_TEST_DATABASE_URL") {
	return postgresGate.trait("environment", `${name} ${JSON.stringify(url)}, CI ${JSON.stringify(ci)}`, (engine) => {
		engine.env = {
			...(url === undefined ? {} : { [name]: url }),
			...(ci === undefined ? {} : { "CI": ci }),
		};
	});
}
