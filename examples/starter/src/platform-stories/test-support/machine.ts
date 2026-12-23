import { randomUUID } from "node:crypto";
import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Path, Schema, Stream } from "effect";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { LOCAL_SERVER, sql } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const MAIN = ["--conditions=@shivaedev/source", fileURLToPath(import.meta.resolve("#server/main.ts"))];
const ADMIN = { "ADMIN_EMAIL": "ada@example.test", "ADMIN_PASSWORD": "story-password-123" };
const LISTENING = "Listening on ";
const ORIGIN = "http://127.0.0.1:5173";
const SignedIn = Schema.Struct({ user: Schema.Struct({ role: Schema.String }) });
const TAKES_JOBS = "Worker ready to take jobs";
const UNSET = Object.fromEntries(
	["BETTER_AUTH_SECRET", "DATABASE_URL", "NODE_ENV", "PORT", "PUBLIC_URL", "TEST_DATABASE_URL"].map((name) => [name, undefined]),
);

export const machine = storyKit({
	*create() {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const unique = randomUUID().replaceAll("-", "");
		const folder = yield* fs.makeTempDirectoryScoped({ prefix: "machine-story-" });
		const development = `${LOCAL_SERVER}/local_${unique}`;
		const databases = [development, `${LOCAL_SERVER}/specs_${unique}`, `${LOCAL_SERVER}/other_${unique}`] as const;
		yield* fs.writeFileString(
			path.join(folder, ".env.local"),
			`DATABASE_URL=${development}\nTEST_DATABASE_URL=${databases[1]}\nBETTER_AUTH_SECRET=${unique}\nPORT=0\n`,
		);
		yield* Effect.addFinalizer(() =>
			Effect.forEach(databases, (url) => sql(`${LOCAL_SERVER}/postgres`, `DROP DATABASE IF EXISTS "${new URL(url).pathname.slice(1)}"`)).pipe(
				Effect.orDie,
			),
		);
		return { databases, folder, unique };
	},
	layer: NodeServices.layer,
	name: "developer's machine",
	runIf: postgresTestUrl("TEST_DATABASE_URL"),
	stages: [],
	verbs: ({ databases, folder, unique }, story) => {
		const [, , other] = databases;
		function shell(env: Readonly<Record<string, string>>) {
			return { cwd: folder, env: { ...UNSET, ...env }, extendEnv: true };
		}
		const run = Effect.fnUntraced(function* (command: string, env: Readonly<Record<string, string>> = {}) {
			const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, [...MAIN, command], shell(env));
			return exitCode === 0 ? stdout.replaceAll(unique, "<unique>") : `exit code ${exitCode}: ${stdout}${stderr}`;
		});
		const hostRuns = Effect.fnUntraced(function* (command: "start" | "worker", ready: string, then: (line: string) => Effect.Effect<void>) {
			const host = yield* startCommand(process.execPath, [...MAIN, command], shell({ "NODE_ENV": "development" }));
			const said: string[] = [];
			yield* Stream.merge(host.stdout, host.stderr).pipe(
				Stream.runForEach((line) => {
					said.push(line);
					return line.includes(ready) ? Effect.andThen(then(line), host.signal("SIGTERM")) : Effect.void;
				}),
			);
			return { exitCode: yield* host.exitCode, said };
		});
		return {
			createsAdministrator: () => {
				story.tell("the developer runs pnpm admin:create with an address and a password");
				return run("admin", ADMIN);
			},
			preparesOtherDatabase: () => {
				story.tell("the developer sets another DATABASE_URL in the shell and runs pnpm db:setup");
				return run("setup", { "DATABASE_URL": other });
			},
			runs: (command: "migrate" | "seed" | "setup") => {
				story.tell(`the developer runs node main.ts ${command}`);
				return run(command);
			},
			signsIn: Effect.fn("MachineStory.signsIn")(function* (email: string, password: string) {
				story.tell(`the web server runs, ${email} signs in, and the server receives SIGTERM`);
				let answer: unknown;
				const { exitCode, said } = yield* hostRuns("start", LISTENING, (line) =>
					Effect.promise(async () => {
						const url = line.slice(line.indexOf("http://"));
						const response = await fetch(`${url}/api/auth/sign-in/email`, {
							body: JSON.stringify({ email, password }),
							headers: { "content-type": "application/json", origin: ORIGIN },
							method: "POST",
						});
						answer = Schema.decodeUnknownSync(SignedIn)(await response.json()).user.role;
					}),
				);
				return answer === undefined ? said : { exitCode, role: answer };
			}),
			workerRuns: Effect.fn("MachineStory.workerRuns")(function* () {
				story.tell("the worker runs until it takes jobs, and receives SIGTERM");
				const { exitCode, said } = yield* hostRuns("worker", TAKES_JOBS, () => Effect.void);
				return said.some((line) => line.includes(TAKES_JOBS)) ? { exitCode } : said;
			}),
		};
	},
});
