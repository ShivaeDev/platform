import * as PgTypes from "@effect/sql-pg/PgTypes";
import { BigDecimal, DateTime, Effect, Exit, Option, Predicate } from "effect";
import * as Statement from "effect/sql/Statement";
import { allRows } from "#allRows.ts";
import type { DeleteFilter } from "#deleteFilter.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import type { Body, Step } from "#test/body.ts";
import { TABLES } from "#test/createQueryTables.ts";
import { attempt, outcomeOf } from "#test/outcome.ts";
import type { QueryEngine } from "#test/queryEngine.ts";
import { type LedgerEntry, type PartialRow, type Payment, payment, type Sample, type TestResult, type UtcPayment } from "#test/queryModels.ts";
import { queryPlan } from "#test/queryPlan.ts";
import { onSqlError, Rejected } from "#test/transactionEngine.ts";
import { transact } from "#transact.ts";

type Engine = QueryEngine;
type Query<TMethod extends (...args: never) => unknown> = Parameters<TMethod>[0];

const byId = { direction: "asc", field: "id" } as const;

function ids(rows: ReadonlyArray<{ readonly id: number }>) {
	return rows.map(({ id }) => id);
}

function notes(rows: ReadonlyArray<{ readonly note: string | null }>) {
	return rows.map(({ note }) => note);
}

export function shown(value: unknown): unknown {
	if (PgTypes.isParameter(value)) {
		return shown(value.value);
	}
	if (BigDecimal.isBigDecimal(value)) {
		return `decimal ${BigDecimal.format(BigDecimal.normalize(value))}`;
	}
	if (DateTime.isDateTime(value)) {
		return DateTime.formatIso(value);
	}
	if (Option.isOption(value)) {
		return Option.match(value, { onNone: () => "none", onSome: (some) => ({ some: shown(some) }) });
	}
	if (Array.isArray(value)) {
		return value.map(shown);
	}
	if (Predicate.isObject(value) && !(value instanceof Date)) {
		return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, shown(entry)]));
	}
	return value;
}

const purgeLimits = { batchSize: 10, maxRows: 10, pause: 0 };

function described(value: unknown): string {
	return JSON.stringify(shown(value), (_, entry: unknown) => (typeof entry === "bigint" ? `${entry}n` : entry)) ?? "nothing";
}

export function queryVerbs(engine: Engine, tell: (line: string) => void) {
	const { sql, tables } = engine;
	function recorded<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.suspend(() => {
			engine.statements.length = 0;
			return effect.pipe(
				Effect.provideService(Statement.CurrentTransformer, (statement) =>
					Effect.sync(() => {
						engine.statements.push(statement.compile());
						return statement;
					}),
				),
			);
		});
	}
	function read<A, E, R>(line: string, effect: Effect.Effect<A, E, R>) {
		return Effect.suspend(() => {
			tell(line);
			return Effect.map(attempt(recorded(effect)), (result) => {
				engine.last.result = shown(result);
				return engine.last.result;
			});
		});
	}
	function write<A, E, R>(line: string, effect: Effect.Effect<A, E, R>) {
		return Effect.suspend(() => {
			tell(line);
			return Effect.orDie(Effect.asVoid(effect));
		});
	}
	function stored<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return Effect.map(Effect.orDie(effect), shown);
	}
	function domainKey(key: string) {
		const [name, ...rest] = key.split(":");
		const table = TABLES.find((candidate) => tables[candidate] === name);
		return table === undefined ? key : [table, ...rest].join(":");
	}
	return {
		aggregateLines: (query: Query<Engine["lines"]["aggregate"]>) =>
			read(`the invoice lines are aggregated ${described(query)}`, engine.lines.aggregate(query)),
		aggregateResults: (query: Query<Engine["results"]["aggregate"]>) =>
			read(`the test results are aggregated ${described(query)}`, engine.results.aggregate(query)),
		aggregateUnknown: (query: unknown) => {
			const result: ReturnType<Engine["results"]["aggregate"]> = Reflect.apply(engine.results.aggregate, engine.results, [query]);
			return read(`aggregate receives unknown input ${described(query)}`, result);
		},
		announced: () => Effect.sync(() => engine.announced.map(domainKey)),
		countResults: (where: FindManyFilter<typeof TestResult>) => read(`the results ${described(where)} are counted`, engine.results.count({ where })),
		deleteEveryPayment: () => read("every payment is deleted", engine.payments.delete(allRows)),
		deleteLedgerEntries: (where: DeleteFilter<typeof LedgerEntry>) =>
			read(`the ledger entries ${described(where)} are deleted`, engine.ledger.delete(where)),
		deletePartialRows: (where: DeleteFilter<typeof PartialRow>) =>
			read(`the partial rows ${described(where)} are deleted`, engine.partialRows.delete(where)),
		deletePayments: (where: DeleteFilter<typeof Payment>) => read(`the payments ${described(where)} are deleted`, engine.payments.delete(where)),
		deleteSamples: (where: DeleteFilter<typeof Sample>) => read(`the samples ${described(where)} are deleted`, engine.samples.delete(where)),
		deleteUnknownPayments: (where: unknown) => {
			const result: ReturnType<Engine["payments"]["delete"]> = Reflect.apply(engine.payments.delete, engine.payments, [where]);
			return read(`delete receives unknown input ${described(where)}`, result);
		},
		findLine: (query: Query<Engine["lines"]["findOne"]>) => read(`one invoice line is read ${described(query)}`, engine.lines.findOne(query)),
		findLines: (query: Query<Engine["lines"]["findMany"]>) => read(`the invoice lines are read ${described(query)}`, engine.lines.findMany(query)),
		findPartialRows: (query: Query<Engine["partialRows"]["findMany"]>) =>
			read("the partial rows of a list of pairs are read", engine.partialRows.findMany(query)),
		findPayments: (query: Query<Engine["payments"]["findMany"]>) =>
			read(`the payments are read ${described(query)}`, engine.payments.findMany(query)),
		findUnknownPayments: (query: unknown) => {
			const result: ReturnType<Engine["payments"]["findMany"]> = Reflect.apply(engine.payments.findMany, engine.payments, [query]);
			return read(`findMany receives unknown input ${described(query)}`, result);
		},
		findUnknownSamples: (query: unknown) => {
			const result: ReturnType<Engine["samples"]["findMany"]> = Reflect.apply(engine.samples.findMany, engine.samples, [query]);
			return read(`findMany receives unknown input ${described(query)}`, result);
		},
		inTransaction: <TStep extends Step, A>(body: Body<TStep, A>) =>
			Effect.suspend(() => {
				tell("a transaction begins");
				return Effect.map(Effect.exit(transact(Effect.gen(body), { onSqlError })), (exit) => {
					const ending = Exit.isSuccess(exit) ? "committed" : outcomeOf(exit);
					engine.endings.push(ending);
					return ending;
				});
			}),
		lastResult: () => Effect.sync(() => engine.last.result),
		latestLines: (query: Query<Engine["lines"]["latestPerGroup"]>) =>
			read(`the latest invoice lines per group are read ${described(query)}`, engine.lines.latestPerGroup(query)),
		latestResults: (where: FindManyFilter<typeof TestResult>) =>
			read(
				`the latest result ${described(where)} of each file is read`,
				Effect.map(engine.results.latestPerGroup({ limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["file"], where }), ids),
			),
		latestRuns: (query: Query<Engine["runs"]["latestPerGroup"]>) =>
			read(
				`the latest runs per group are read ${described(query)}`,
				Effect.map(engine.runs.latestPerGroup(query), (runs) =>
					runs.map(({ id, repository, workflow }) => `${repository} ${workflow ?? "none"} ${id}`),
				),
			),
		ledgerEntries: () =>
			stored(
				engine.ledger.findMany({
					orderBy: [
						{ direction: "asc", field: "account" },
						{ direction: "asc", field: "sequence" },
					],
				}),
			),
		listPullRequests: (since: string) =>
			read(
				`the dashboard lists pull requests updated since ${since}`,
				Effect.flatMap(dashboardReads(), (reads) => reads.listPullRequests({ since: DateTime.makeUnsafe(since) })),
			),
		listReports: (since: string) =>
			read(
				`the dashboard lists reported pull requests updated since ${since}`,
				Effect.flatMap(dashboardReads(), (reads) => reads.listReports({ since: DateTime.makeUnsafe(since) })),
			),
		notesOfPayments: (where: FindManyFilter<typeof Payment>) =>
			read(`the payments ${described(where)} are read`, Effect.map(engine.payments.findMany({ orderBy: byId, select: ["note"], where }), notes)),
		notesOfUtcPayments: (where: FindManyFilter<typeof UtcPayment>) =>
			read(
				`the payments ${described(where)} are read through a DateTime.Utc model`,
				Effect.map(engine.utcPayments.findMany({ orderBy: byId, select: ["note"], where }), notes),
			),
		pairIndexPlan: () =>
			Effect.map(queryPlan(engine, "partialRows"), ({ nodes }) =>
				nodes.filter((node) => node["Index Name"] !== undefined && node["Actual Loops"] > 0).map((node) => node["Index Cond"]),
			),
		partialRows: () => stored(engine.partialRows.findMany({ orderBy: byId, select: ["a", "b"] })),
		paymentNotes: () => stored(engine.payments.findMany({ orderBy: byId, select: ["note"] })),
		purgeUnknownPayments: (where: unknown) => {
			const result: ReturnType<Engine["payments"]["deleteBatched"]> = Reflect.apply(engine.payments.deleteBatched, engine.payments, [
				{ ...purgeLimits, where },
			]);
			return read(`deleteBatched receives unknown input ${described(where)}`, result);
		},
		readPlan: () =>
			Effect.map(queryPlan(engine, "runs"), ({ nodes, scans }) => ({
				rankedByWindow: nodes.some((node) => node["Node Type"] === "WindowAgg"),
				rowsRead: scans.reduce((total, node) => total + node["Actual Rows"] * node["Actual Loops"], 0),
				scans: [...new Set(scans.map((node) => node["Node Type"]))],
			})),
		rejects: () =>
			Effect.suspend(() => {
				tell("the transaction rejects its work");
				return Effect.fail(new Rejected({ message: "rejected" }));
			}),
		resultIds: (where: FindManyFilter<typeof TestResult>) =>
			read(`the results ${described(where)} are read`, Effect.map(engine.results.findMany({ orderBy: byId, where }), ids)),
		sampleIds: (where: FindManyFilter<typeof Sample>) =>
			read(`the samples ${described(where)} are read`, Effect.map(engine.samples.findMany({ orderBy: byId, where }), ids)),
		samples: () => stored(engine.samples.findMany({ orderBy: byId })),
		saveLedgerEntries: (entries: Query<Engine["ledger"]["insertMany"]>) =>
			write(`ledger entries ${described(entries)} are saved`, engine.ledger.insertMany(entries)),
		saveLines: (lines: Query<Engine["lines"]["insertMany"]>) =>
			write(`invoice lines ${described(lines)} are saved in id order`, engine.lines.insertMany(lines)),
		savePartialRows: (saved: Query<Engine["partialRows"]["insertMany"]>) =>
			write(`partial rows ${described(saved)} are saved in id order`, engine.partialRows.insertMany(saved)),
		savePayments: (changes: readonly Partial<Query<Engine["payments"]["insert"]>>[]) =>
			write(
				`payments ${described(changes)} are saved, otherwise alike`,
				engine.payments.insertMany(changes.map((change) => ({ ...payment, ...change }))),
			),
		saveSamples: (saved: Query<Engine["samples"]["insertMany"]>) => write(`samples ${described(saved)} are saved`, engine.samples.insertMany(saved)),
		selectResultIds: (where: FindManyFilter<typeof TestResult>) =>
			read(
				`the results ${described(where)} are read through a select inside native SQL`,
				Effect.flatMap(engine.results.select({ orderBy: byId, select: ["id"], where }).statement, (statement) =>
					Effect.map(sql<{ readonly id: number }>`${statement}`, ids),
				),
			),
		transactionEndings: () => Effect.sync(() => [...engine.endings]),
		watch: (...keys: readonly string[]) =>
			Effect.gen(function* () {
				tell(`a subscriber starts watching ${keys.join(", ")}`);
				for (const key of keys) {
					const [table, ...rest] = key.split(":");
					const known = TABLES.find((candidate) => candidate === table);
					if (known === undefined) {
						return yield* Effect.die(new Error(`${key} names no table of the query kit`));
					}
					const watched = [tables[known], ...rest].join(":");
					const stop = engine.reactivity.registerUnsafe([watched], () => engine.announced.push(watched));
					yield* Effect.addFinalizer(() => Effect.sync(stop));
				}
			}),
	};
	function dashboardReads() {
		const dashboard = engine.dashboard.reads;
		return dashboard === undefined ? Effect.die(new Error("Give the story dashboard rows first")) : Effect.succeed(dashboard.reads);
	}
}

export type QueryVerbs = ReturnType<typeof queryVerbs>;
