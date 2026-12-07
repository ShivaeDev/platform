import { Clock, DateTime, type Duration, Effect, Fiber } from "effect";
import { SqlClient } from "effect/sql";
import { storyDatabase } from "@shivaedev/test-sql/server/storyDatabase.ts";
import { countWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Note } from "#modules/notes/model.ts";
import { holdJob } from "#modules/notes/test-support/holdJob.ts";
import { watchedNote } from "#modules/notes/test-support/live.ts";
import { type NotesRequests, notesRequests } from "#modules/notes/test-support/requests.ts";
import { authPost, credentials } from "#test-support/authHttp.ts";
import {
	type DeploymentEngine,
	deploymentControls,
	deploymentEngine,
	deploymentVerbs,
	releaseEnv,
	webAddress,
} from "#test-support/deploymentProcesses.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

interface Account {
	readonly cookie: string;
	readonly notes: NotesRequests;
}

interface NotesDeploymentEngine extends DeploymentEngine {
	readonly accounts: Map<string, Account>;
	readonly database: Effect.Success<ReturnType<typeof storyDatabase>>;
	held: Effect.Success<ReturnType<typeof holdJob>> | undefined;
	readonly stopping: Map<string, Fiber.Fiber<unknown, unknown>>;
	tell: (line: string) => void;
}

function wordCountWords(wordCount: number | null) {
	return wordCount === null ? "not counted" : countWords(wordCount, "word");
}

export const notesDeployment = storyKit({
	after: { database: (engine) => engine.database.acquire },
	clock: Effect.runSync(DateTime.now),
	*create() {
		const engine: NotesDeploymentEngine = {
			...deploymentEngine(yield* Clock.currentTimeMillis),
			accounts: new Map(),
			database: yield* storyDatabase(),
			held: undefined,
			stopping: new Map(),
			tell: () => undefined,
		};
		return engine;
	},
	inspect: ({ accounts, address, processes }) => ({ accounts: [...accounts.keys()], address, processes: [...processes.keys()] }),
	layer: postgres,
	name: "notes deployment",
	runIf: testDatabase,
	stages: ["database", "release", "web", "accounts"],
	verbs: (engine, story) => {
		engine.tell = story.tell;
		const { processOf } = deploymentControls(engine);
		function account(name: string) {
			const found = engine.accounts.get(name);
			if (found === undefined) {
				throw new Error(`${name} has no account; give the story signedUp("${name}")`);
			}
			return found;
		}
		function held() {
			if (engine.held === undefined) {
				throw new Error("No note is held; call noteIsHeld(note) first");
			}
			return engine.held;
		}
		const wordCountArrives = Effect.fn("DeploymentStory.wordCountArrives")(function* (name: string, note: Pick<Note, "id">) {
			const address = webAddress(engine);
			const watched = yield* watchedNote({ baseUrl: address, origin: address }, account(name).cookie, note.id);
			while (true) {
				const current = yield* watched.nextNote();
				if (typeof current === "string") {
					return current;
				}
				if (current.wordCount !== null) {
					return wordCountWords(current.wordCount);
				}
			}
		});
		return {
			...deploymentVerbs(engine, story.tell),
			heartbeatWindowPasses: (draining: string, replacement: string) => {
				story.tell("the draining worker outlives the heartbeat staleness window");
				return processOf(`${draining} worker`)
					.timePasses("6 seconds", { poll: false })
					.pipe(Effect.andThen(processOf(`${replacement} worker`).timePasses("6 seconds")));
			},
			heldNoteIsReleased: () => {
				story.tell("the lock on the held note is released");
				return held().release;
			},
			noteIsHeld: Effect.fn("DeploymentStory.noteIsHeld")(function* (note: Pick<Note, "id" | "title">) {
				story.tell(`another session locks ${JSON.stringify(note.title)}, so its word count blocks`);
				engine.held = yield* holdJob(note.id);
			}),
			notesOf: (name: string) => account(name).notes,
			openConnections: Effect.fn("DeploymentStory.openConnections")(function* () {
				story.tell("read the app's open PostgreSQL connections after its requests and word counts finish");
				const sql = yield* SqlClient.SqlClient;
				const [row] = yield* sql<{ count: number }>`select count(*)::int as count from pg_stat_activity
					where datname = current_database() and pid <> pg_backend_pid()`;
				return row?.count ?? 0;
			}),
			sessionsCreateNotesAtOnce: Effect.fn("DeploymentStory.sessionsCreateNotesAtOnce")(function* (name: string, sessions: number) {
				story.tell(`${name} signs in ${sessions} times at once and each session creates a note`);
				const address = webAddress(engine);
				return yield* Effect.all(
					Array.from({ length: sessions }, (_, index) =>
						Effect.gen(function* () {
							const session = yield* authPost(address, "sign-in/email", credentials(name));
							const notes = yield* notesRequests({ baseUrl: address, origin: address }, name, session.cookie, () => undefined);
							const note = yield* notes.create(`Concurrent note ${index}`);
							return yield* wordCountArrives(name, note);
						}),
					),
					{ concurrency: "unbounded" },
				);
			}),
			wordCountArrives: (name: string, note: Pick<Note, "id" | "title">) => {
				story.tell(`${name} watches ${JSON.stringify(note.title)} until its word count arrives`);
				return wordCountArrives(name, note);
			},
			wordCountBlocks: () => {
				story.tell("the worker's word count waits on the held note");
				return held().blocked;
			},
			wordCountOf: Effect.fn("DeploymentStory.wordCountOf")(function* (name: string, note: Pick<Note, "id" | "title">) {
				return wordCountWords((yield* account(name).notes.open(note)).wordCount);
			}),
			workerHasStopped: Effect.fn("DeploymentStory.workerHasStopped")(function* (release: string) {
				const stopping = engine.stopping.get(release);
				if (stopping !== undefined) {
					yield* Fiber.join(stopping);
				}
				return `exited with code ${yield* processOf(`${release} worker`).exitCode}`;
			}),
			workerIsAskedToStop: Effect.fn("DeploymentStory.workerIsAskedToStop")(function* (release: string) {
				story.tell(`the ${release} worker receives SIGTERM`);
				engine.stopping.set(release, yield* processOf(`${release} worker`).child.kill().pipe(Effect.forkScoped));
			}),
			workerIsKilled: Effect.fn("DeploymentStory.workerIsKilled")(function* (release: string) {
				story.tell(`the ${release} worker is killed`);
				yield* processOf(`${release} worker`).child.kill({ killSignal: "SIGKILL" });
			}),
			workerPauses: Effect.fn("DeploymentStory.workerPauses")(function* (release: string) {
				yield* processOf(`${release} worker`).paused;
				return "paused";
			}),
			workerPollPasses: (release: string) => {
				story.tell("a worker polling interval passes");
				return processOf(`${release} worker`).timePasses("1200 millis");
			},
			workerResumes: Effect.fn("DeploymentStory.workerResumes")(function* (release: string) {
				yield* processOf(`${release} worker`).resumed;
				return "resumed";
			}),
			workerTimePasses: (release: string, duration: Duration.Input) => {
				story.tell(`${duration} pass for the ${release} worker and its release check finishes`);
				return processOf(`${release} worker`).timePasses(duration);
			},
		};
	},
});

export function releaseMigrated(release: string) {
	return notesDeployment.trait("release", `release ${release} has migrated the database`, function* (engine) {
		const { processOf, start } = deploymentControls(engine);
		const migration = yield* start(`${release} migration`, "migrate", releaseEnv(release));
		const code = yield* migration.exitCode;
		if (code !== 0) {
			return yield* Effect.die(`The ${release} migration exited with code ${code}\n${processOf(`${release} migration`).errors.join("\n")}`);
		}
	});
}

export function webRunning(env: Record<string, string> = {}) {
	return notesDeployment.trait("web", "the web process is running", function* (engine) {
		const { start } = deploymentControls(engine);
		engine.address = yield* (yield* start("web", "web", env)).ready;
	});
}

export function signedUp(name: string) {
	return notesDeployment.trait("accounts", `${name} has signed up over HTTP`, function* (engine) {
		const address = webAddress(engine);
		const { cookie } = yield* authPost(address, "sign-up/email", credentials(name));
		engine.accounts.set(name, {
			cookie,
			notes: yield* notesRequests({ baseUrl: address, origin: address }, name, cookie, (line) => engine.tell(line)),
		});
	});
}

export const emptyDatabase = notesDeployment.trait("database", "the story starts before migrations, from an empty database", (engine) => {
	engine.database.select("empty");
});
