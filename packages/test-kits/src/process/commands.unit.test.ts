import { ChildProcess } from "effect/process";
import { expect, it } from "vitest";
import { rewriteCommand } from "#process/commands.ts";

it("replaces variables of the same name and keeps the others", () => {
	const command = ChildProcess.make("psql", ["-c", "select 1"], { env: { "PATH": "/usr/bin", "PGHOST": "db" }, extendEnv: false });

	const rewritten = rewriteCommand(command, { env: { "PATH": "/stubs" } });

	expect(rewritten.options.env).toStrictEqual({ "PATH": "/stubs", "PGHOST": "db" });
	expect(rewritten.options.extendEnv).toBe(false);
	expect([rewritten.command, rewritten.args]).toStrictEqual(["psql", ["-c", "select 1"]]);
});

it("changes the executable and arguments and keeps the other options", () => {
	const command = ChildProcess.make("psql", ["-c", "select 1"], { cwd: "/work", env: { "PGHOST": "db" }, stdin: "pipe" });

	const rewritten = rewriteCommand(command, { args: ["exec", "postgres", "psql"], command: "docker" });

	expect([rewritten.command, rewritten.args]).toStrictEqual(["docker", ["exec", "postgres", "psql"]]);
	expect(rewritten.options).toStrictEqual(command.options);
});
