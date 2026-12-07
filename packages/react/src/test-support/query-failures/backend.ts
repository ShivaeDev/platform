import { Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { clientContract } from "@shivaedev/contract/clientContract.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { AuthUnavailable, Conflict, InternalServerError, ServiceUnavailable, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { layerLiveMemoryProtocol } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";

export class ReportArchived extends Schema.TaggedError<ReportArchived>()("ReportArchived", { year: Schema.Number }) {}
export class ReportLocked extends Schema.TaggedError<ReportLocked>()("ReportLocked", { message: Schema.String }) {}
export class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) {}
export class ReportMoved extends Schema.TaggedError<ReportMoved>()("ReportMoved", { to: Schema.String }) {}

const Report = Schema.Struct({ title: Schema.String });

// The report can fail with every class of failure a screen meets: shared rejections, the server's own failures and four the app declared, one of which a second read can change.
export const Reports = contract("reports", {
	commands: [command("rename", { invalidates: () => [], payload: { title: Schema.String }, success: Report })],
	queries: [
		query("report", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			rejections: {
				AuthUnavailable,
				Conflict,
				InternalServerError,
				ReportArchived,
				ReportLocked,
				ReportMoved,
				ReportSyncing,
				ServiceUnavailable,
				TooManyRequests,
			},
			success: Report,
			transient: ["ReportSyncing"],
		}),
	],
});

export const GeneratedReports = clientContract({
	commands: ["rename"],
	name: "reports",
	payloads: { rename: { title: Schema.String } },
	queries: ["report"],
	wire: {
		rename: { rejections: {}, success: Report },
		report: {
			rejections: { AuthUnavailable, Conflict, ReportArchived, ReportLocked, ReportMoved, ReportSyncing, TooManyRequests },
			success: Report,
			transient: ["ReportSyncing"],
		},
	},
});

export type Answer =
	| "AuthUnavailable"
	| "Conflict"
	| "InternalServerError"
	| "ReportArchived"
	| "ReportLocked"
	| "ReportMoved"
	| "ReportSyncing"
	| "ServiceUnavailable"
	| "TooManyRequests"
	| "a server defect"
	| "the report";

// A client-side read, such as one the app derives in the browser, can die or fail without a tag, which no server answer does.
export type LocalAnswer = "a defect" | "an untagged failure" | "the summary";

export interface ReportBackend {
	answers: Answer[];
	localAnswers: LocalAnswer[];
	reads: number;
	title: string;
}

type ReportFailure =
	| AuthUnavailable
	| Conflict
	| InternalServerError
	| ReportArchived
	| ReportLocked
	| ReportMoved
	| ReportSyncing
	| ServiceUnavailable
	| TooManyRequests;

function answer(backend: ReportBackend, next: Answer): Effect.Effect<{ readonly title: string }, ReportFailure> {
	switch (next) {
		case "a server defect":
			return Effect.die(new Error("Report store password rejected"));
		case "AuthUnavailable":
			return Effect.fail(new AuthUnavailable({ message: "Sign-in is unavailable right now" }));
		case "Conflict":
			return Effect.fail(new Conflict({ message: "The report changed while it was read" }));
		case "InternalServerError":
			return Effect.fail(new InternalServerError({ message: "The server could not read the report" }));
		case "ReportArchived":
			return Effect.fail(new ReportArchived({ year: 2024 }));
		case "ReportLocked":
			return Effect.fail(new ReportLocked({ message: "The report is locked for the audit" }));
		case "ReportMoved":
			return Effect.fail(new ReportMoved({ to: "the 2025 report" }));
		case "ReportSyncing":
			return Effect.fail(new ReportSyncing({ message: "The report source is still syncing" }));
		case "ServiceUnavailable":
			return Effect.fail(new ServiceUnavailable({ message: "Reports are down for maintenance" }));
		case "TooManyRequests":
			return Effect.fail(new TooManyRequests({ message: "Too many reads. Wait a moment." }));
		case "the report":
			return Effect.succeed({ title: backend.title });
	}
}

function archivedNotice(error: ReportArchived) {
	return { message: `The ${error.year} report is archived` };
}

function movedNotice(error: ReportMoved) {
	return { action: { label: `Open ${error.to}`, run: Effect.void }, message: `The report moved to ${error.to}` };
}

export const reportFailures = {
	ReportArchived: archivedNotice,
	ReportLocked: "message",
	ReportMoved: movedNotice,
	ReportSyncing: "message",
} as const;

export function summaryAtom(backend: ReportBackend) {
	return Atom.make(
		Effect.suspend(() => {
			const next = backend.localAnswers.shift() ?? "the summary";
			if (next === "a defect") {
				return Effect.die(new Error("Summary cache password rejected"));
			}
			return next === "an untagged failure" ? Effect.fail("summary unreadable") : Effect.succeed({ title: `${backend.title} summary` });
		}),
	);
}

export function reportProtocol(backend: ReportBackend) {
	const handlers = Reports.application.toLayer({
		"reports.rename": ({ title }) =>
			Effect.sync(() => {
				backend.title = title;
				return { title };
			}),
		"reports.report": () =>
			Effect.suspend(() => {
				backend.reads += 1;
				return answer(backend, backend.answers.shift() ?? "the report");
			}),
	});
	return layerLiveMemoryProtocol(Reports, handlers);
}
