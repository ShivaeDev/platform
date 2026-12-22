import { DateTime, Effect, Option, Result } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { raceWithLock } from "@shivaedev/test-sql/server/raceWithLock.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { onPostgres } from "#test/engines.ts";
import { attempt, failureOf } from "#test/outcome.ts";
import { PullRequest, revision } from "#test/revisionModels.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";
import type { UpsertFilter } from "#UpsertFilter.ts";
import type { UpsertRow } from "#upsertResult.ts";

type RevisionCondition = UpsertFilter<typeof PullRequest>;

const whenNewer = {
	updateColumns: ["title", "updatedAt"],
	updateWhere: { updatedAt: { lt: { excluded: "updatedAt" } } },
} as const;

const revisionEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("pull_revisions");
	yield* ownTable(sql, table, sql`id integer primary key check (id > 0), title text not null, "updatedAt" timestamptz not null`);
	const announced: string[] = [];
	return {
		announced,
		pulls: yield* makeRepository(PullRequest, { conflictColumns: ["id"], idColumn: "id", spanPrefix: "PullRequest", tableName: table }),
		table,
	};
});

type RevisionEngine = Effect.Success<ReturnType<typeof revisionEngine>>;

function revisionText({ title, updatedAt }: PullRequest) {
	return `${title} at ${DateTime.formatIso(updatedAt).slice(11, 16)}`;
}

function written({ inserted, row }: UpsertRow<PullRequest>) {
	return `${inserted ? "inserted" : "updated"} ${row.id}: ${revisionText(row)}`;
}

function reported(result: Option.Option<UpsertRow<PullRequest>>) {
	return Option.match(result, { onNone: () => "unchanged", onSome: written });
}

function revisionVerbs({ announced, pulls }: RevisionEngine, tell: (line: string) => void) {
	return {
		announcedChanges: () => Effect.sync(() => [...announced]),
		pulls: () =>
			Effect.map(pulls.findMany({ orderBy: { direction: "asc", field: "id" } }), (rows) => rows.map((row) => `${row.id}: ${revisionText(row)}`)),
		syncPull: (hour: number) =>
			Effect.suspend(() => {
				tell(`a revision at ${hour}:00 of pull request 1 is synced, replacing only an older stored revision`);
				return attempt(Effect.map(pulls.upsert(revision(hour), whenNewer), reported));
			}),
		syncPulls: (synced: readonly (readonly [hour: number, id: number])[]) =>
			Effect.suspend(() => {
				tell(`a batch syncs revisions ${synced.map(([hour, id]) => `${hour}:00 of pull request ${id}`).join(", ")}`);
				return attempt(
					Effect.map(
						pulls.upsertMany(
							synced.map(([hour, id]) => revision(hour, id)),
							whenNewer,
						),
						(rows) => rows.map(written),
					),
				);
			}),
		syncPullWhere: (hour: number, updateWhere: RevisionCondition) =>
			Effect.suspend(() => {
				tell(`a revision at ${hour}:00 of pull request 1 is upserted, updating updatedAt only where ${JSON.stringify(updateWhere)}`);
				return attempt(Effect.map(pulls.upsert(revision(hour), { updateColumns: ["updatedAt"], updateWhere }), reported));
			}),
		syncPullWhileNewerRevisionLocked: (hour: number, lockedHour: number) =>
			Effect.gen(function* () {
				tell(`a transaction syncs a revision at ${lockedHour}:00 and holds its row lock while a writer syncs a revision at ${hour}:00, then commits`);
				const [waiting] = yield* raceWithLock({
					clock: "test",
					effects: [pulls.upsert(revision(hour), whenNewer)],
					lock: pulls.upsert(revision(lockedHour), whenNewer),
					release: "commit",
				});
				return waiting === undefined
					? "never ran"
					: Result.match(waiting, { onFailure: (error) => `failed with ${failureOf(error)}`, onSuccess: reported });
			}),
	};
}

export const revisions = storyKit({
	...onPostgres,
	create: revisionEngine,
	name: "PostgreSQL conditional upserts",
	stages: ["rows"],
	verbs: (engine, story) => revisionVerbs(engine, story.tell),
});

export function pullsStored(rows: readonly (readonly [hour: number, id: number])[]) {
	return revisions.trait(
		"rows",
		`the store holds ${rows.map(([hour, id]) => `pull request ${id} at its ${hour}:00 revision`).join(", ")}`,
		({ pulls }) => pulls.insertMany(rows.map(([hour, id]) => revision(hour, id))),
	);
}

export function changesWatched() {
	return revisions.trait("rows", "a subscriber watches the pull request table for announced changes", function* ({ announced, table }) {
		const reactivity = yield* Reactivity.Reactivity;
		const cancel = reactivity.registerUnsafe([table], () => announced.push(table));
		yield* Effect.addFinalizer(() => Effect.sync(cancel));
	});
}
