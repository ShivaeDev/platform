import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

type Machine = "CI" | "a developer's machine";

const moduleUrl = new URL("../server/adapters/postgresTestUrl.ts", import.meta.url).href;

export const postgresGate = storyKit({
	create: () => Effect.succeed<{ address?: string; machine: Machine; variable: string }>({ machine: "CI", variable: "" }),
	inspect: (engine) => engine,
	layer: NodeServices.layer,
	name: "PostgreSQL test collection",
	stages: ["environment"],
	verbs: (engine, story) => ({
		collect: () => {
			story.tell("Vitest loads a kit that asks for its database");
			return Effect.map(
				runCommand(
					process.execPath,
					[
						"--conditions=@shivaedev/source",
						"--input-type=module",
						"--eval",
						`import { Redacted } from "effect"; import { postgresTestUrl } from ${JSON.stringify(moduleUrl)}; const gate = postgresTestUrl(${JSON.stringify(engine.variable)}); console.log(JSON.stringify({ ...gate, url: gate.configured ? Redacted.value(gate.url) : undefined }));`,
					],
					{
						env: {
							...(engine.machine === "CI" ? { "CI": "true" } : {}),
							...(engine.address === undefined ? {} : { [engine.variable]: engine.address }),
						},
					},
				),
				({ exitCode, stderr, stdout }) => (exitCode === 0 ? stdout : stderr),
			);
		},
	}),
});

export function databaseEnvironment(variable: string, machine: Machine) {
	return postgresGate.trait("environment", `the kit reads ${variable}, which is not set on ${machine}`, (engine) => {
		engine.machine = machine;
		engine.variable = variable;
	});
}

export function databaseAddress(variable: string, address: string) {
	return postgresGate.trait("environment", `the kit reads ${variable}, which holds the address of a database on another machine`, (engine) => {
		engine.address = address;
		engine.machine = "a developer's machine";
		engine.variable = variable;
	});
}
