import { failureHonesty } from "#rules/effect/failureHonesty.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { withoutMarks } from "#testing/annotatedFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const READOUTS = `import { Effect } from "effect";

declare const work: Effect.Effect<string, Error>;
const failureOf = (error: unknown) => String(error);
export const direct = Effect.catch(work, (error) => Effect.succeed(failureOf(error))); // reported: Catch turns
export const interpolated = work.pipe(Effect.catch((error) => Effect.succeed(\`failed with \${failureOf(error)}\`))); // reported: Catch turns
export const tagged = work.pipe(Effect.catch((error) => Effect.succeed(error.name === "Unavailable" ? "unavailable" : "refused"))); // reported: Catch turns
export const wrapped = work.pipe(Effect.catch((error) => (Effect.succeed(failureOf(error))))); // reported: Catch turns
`;

const SHOP = {
	"src/adapters/aliases.ts": `import * as E from "effect/Effect";
import * as FS from "effect/FileSystem";

const recover = () => E.succeed([]);
const retry = E.retry;
const fallback = E.succeed([]);
export const loop = E.forkScoped(E.orDie(E.forever(work))); // reported: Forked forever loop
export const unpaced = work.pipe(retry({ while: isConflict })); // reported: Retry has while
export const named = E.catch(work, recover); // reported: Catch turns
export const branches = work.pipe(E.catch((error) => { if (error.flag) return E.succeed(1); return E.succeed(2); })); // reported: Catch turns
export const either = work.pipe(E.catch((error) => (error.flag ? E.succeed(1) : E.void))); // reported: Catch turns
export const constant = work.pipe(E.catch(() => fallback)); // reported: Catch turns
export const size = E.gen(function* () {
	const fs = yield* FS.FileSystem;
	const files = fs;
	return yield* E.option(files.stat("config")); // reported: FileSystem failure
});
export const text = E.gen(function* () {
	const fs = yield* FS.FileSystem;
	return yield* fs.readFileString("config").pipe(E.orElseSucceed(() => "")); // reported: FileSystem failure
});
`,
	"src/readouts.ts": READOUTS,
	"src/rows.ts": `import { Effect } from "effect";

export const piped = books.findById("1").pipe(Effect.option); // reported: A failed or unreadable read counts as a missing row
export const called = Effect.option(books.findById("1")); // reported: A failed or unreadable read counts as a missing row
export const honest = books.findById("1").pipe(Effect.catchNoSuchElement);
export const handled = books.findById("1").pipe(Effect.catchTag("SqlError", Effect.die), Effect.option);
`,
	"src/test-support/readouts.ts": withoutMarks({ readouts: READOUTS })[0]?.content ?? "",
	"src/test-support/swallows.ts": `import { Effect } from "effect";

declare const work: Effect.Effect<string, Error>;
export const ignores = work.pipe(Effect.catch(() => Effect.succeed("connection failed"))); // reported: Catch turns
export const unused = work.pipe(Effect.catch((error) => Effect.succeed("unrecognized failure"))); // reported: Catch turns
export const branch = work.pipe(Effect.catch((error) => (error.name === "A" ? Effect.succeed(error.name) : Effect.succeed("other")))); // reported: Catch turns
export const cause = work.pipe(Effect.catchCause((failure) => Effect.succeed(String(failure)))); // reported: Catch turns
const translate = (error: unknown) => Effect.succeed(String(error));
export const named = work.pipe(Effect.catch(translate)); // reported: Catch turns
`,
	"src/work.ts": `import { Effect, FileSystem, Schedule } from "effect";

export const loop = Effect.forever(work).pipe(Effect.orDie, Effect.forkScoped); // reported: Forked forever loop dies on failure. Catch a named reason within each iteration and wait on backoff(first, maximum) from @shivaedev/errors/backoff.ts before the next one, or expose an explicit unavailable state and supervise termination.
export const supervised = Effect.forever(
	work.pipe(Effect.retry({ times: 3, schedule: spaced }), Effect.catchTag("Unavailable", reportUnavailable)),
).pipe(Effect.forkScoped);

export const unpaced = work.pipe(Effect.retry({ while: isConflict })); // reported: Retry has while without times or schedule. Use a Schedule that paces retries. Use backoff(first, maximum) from @shivaedev/errors/backoff.ts without a count for a reconnect loop that must not stop; preserve the typed failure when retries end.
export const paced = work.pipe(Effect.retry({ while: isConflict, schedule: Schedule.spaced("1 second") }));
export const counted = work.pipe(Effect.retry({ while: isConflict, times: 3 }));

export const swallowed = work.pipe(Effect.catch(() => Effect.succeed(false))); // reported: Catch turns every failure into success. Catch a named reason with catchTag or catchIf, collect failures with Effect.validate or Effect.partition, or model an unavailable state.
export const missing = work.pipe(Effect.catchTag("Missing", () => Effect.succeed(false)));
export const refails = work.pipe(
	Effect.catch((error) => (error.reason._tag === "NotFound" ? Effect.succeed(undefined) : Effect.fail(error))),
);
export const refailsLater = work.pipe(
	Effect.catch((error) => {
		if (error.reason._tag === "NotFound") return Effect.void;
		return Effect.fail(error);
	}),
);

export const absent = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	return yield* fs.readFileString("config").pipe(Effect.option); // reported: FileSystem failure becomes absence or success. Catch a named reason such as NotFound, re-fail other errors, or return an explicit unavailable state.
});
export const notFound = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	return yield* fs.readFileString("config").pipe(Effect.catchIf((error) => error.reason._tag === "NotFound", () => Effect.succeed(undefined)));
});

export const span = Effect.option(Effect.currentSpan);
const other = { catch: (f) => f(), retry: (x) => x };
export const otherCatch = other.catch(() => Effect.succeed(false));
export const otherRetry = other.retry({ while: isConflict });
`,
};

ruleStory.it(
	"effect/failure-honesty reports a failure that becomes success, a failed read that counts as a missing row, a retry without a pace and a forked loop that dies, and accepts a named reason, a re-failing branch and a test-support readout that tells the caught error",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(failureHonesty);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
