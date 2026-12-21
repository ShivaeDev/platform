import { Option, Predicate } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { ReactElement } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useField } from "@shivaedev/form/react.ts";
import type { LoadedRow } from "#client/adapters/queryRoute.ts";
import { useEditor } from "#client/editor.ts";
import { type FailureLayout, QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useFailureWording } from "#client/useFailureWording.ts";
import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import type { Reports } from "#test/query-failures/backend.ts";

interface Report {
	readonly title: string;
}

// The screens write no failure handling: the route names the rejections the app declared, and the editor reads them from its loaded row.
export function ReportScreen({ report }: { readonly report: LoadedQueryState<Report, unknown> }): ReactElement {
	return (
		<main>
			<h1>{report.data.title}</h1>
			<button data-pending={report.pending} onClick={report.refresh} type="button">
				Refresh
			</button>
		</main>
	);
}

export function ReportView({ reports }: { readonly reports: ContractClient<typeof Reports> }): ReactElement {
	const report = useQuery(reports.report.query());
	return (
		<main>
			<QueryView content={(data) => <h1>{data.title}</h1>} failure={(error) => <p role="alert">{error._tag}</p>} query={report} />
			<button data-pending={report.pending} onClick={report.refresh} type="button">
				Refresh
			</button>
		</main>
	);
}

export function SummaryView({ summary }: { readonly summary: Atom.Atom<AsyncResult.AsyncResult<Report, string>> }): ReactElement {
	const query = useQuery(summary);
	return (
		<main>
			<QueryView content={(data) => <h1>{data.title}</h1>} failure={(error) => <p role="alert">{error}</p>} query={query} />
			<button data-pending={query.pending} onClick={query.refresh} type="button">
				Refresh
			</button>
		</main>
	);
}

export function WordedReportView({ reports }: { readonly reports: ContractClient<typeof Reports> }): ReactElement {
	const report = useQuery(reports.report.query());
	const word = useFailureWording();
	return (
		<main>
			<QueryView
				content={(data) => <h1>{data.title}</h1>}
				failure={(_, query) => <p role="alert">{Option.match(query.cause, { onNone: () => null, onSome: word })}</p>}
				query={report}
			/>
			<button data-pending={report.pending} onClick={report.refresh} type="button">
				Refresh
			</button>
		</main>
	);
}

export function ReportEditor({
	reports,
	report,
}: {
	readonly reports: ContractClient<typeof Reports>;
	readonly report: LoadedRow<ReturnType<ContractClient<typeof Reports>["report"]["query"]>>;
}): ReactElement {
	const editor = useEditor(reports.rename, report);
	const title = useField(editor.form, "title");
	return (
		<main>
			<h1>{editor.query.data.title}</h1>
			<input aria-label="Title" onChange={(event) => title.onChange(event.target.value)} value={title.value} />
			<button data-pending={editor.query.pending} onClick={editor.query.refresh} type="button">
				Refresh
			</button>
		</main>
	);
}

function RetryButton({ retry }: { readonly retry: () => void }) {
	function handleRetry() {
		retry();
	}
	return (
		<button onClick={handleRetry} type="button">
			Retry
		</button>
	);
}

// An application's own screen for every route that could not load.
export function OwnFailureScreen({ error, heading, message, retry }: FailureLayout) {
	const action = retry === undefined ? null : <RetryButton retry={retry} />;
	const failed = Predicate.isTagged(error, "ReportArchived") ? "archived" : "unreadable";
	return (
		<section data-failed={failed}>
			<h1>{heading ?? "This page"} could not load</h1>
			<p role="alert">{message}</p>
			{action}
		</section>
	);
}
