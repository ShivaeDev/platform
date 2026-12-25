import { createElement, Fragment, useContext } from "react";
import { AdminButton } from "#client/AdminButton.tsx";
import { BesideErrorsContext } from "#client/BesideErrorsContext.ts";
import { readReason } from "#client/readReason.ts";
import { Timestamp } from "#client/Timestamp.ts";
import type { ErrorsRow } from "#errors/Row.ts";

export function ErrorCard({ error, onRepaired, pending }: { readonly error: ErrorsRow; readonly onRepaired: () => void; readonly pending: boolean }) {
	const headline = error.place ?? error.what;
	return (
		<li className="bg-card min-w-0 space-y-3 rounded-lg border p-4 wrap-anywhere">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="font-medium">{headline}</p>
					<What error={error} />
				</div>
				<AdminButton aria-label={`Repaired: ${headline}`} disabled={pending} onClick={onRepaired}>
					Repaired
				</AdminButton>
			</div>
			<ErrorTimes error={error} />
			<Reason reason={error.reason} />
			<Request id={error.requestId} />
			<Beside errorId={error.id} />
		</li>
	);
}

function Reason({ reason }: { readonly reason: string }) {
	const { cause, frames } = readReason(reason);
	return (
		<div className="bg-background space-y-3 rounded-md border p-3 text-xs">
			<pre className="text-sm whitespace-pre-wrap">{cause}</pre>
			<Frames frames={frames} />
			<Everything cause={cause} reason={reason} />
		</div>
	);
}

function Frames({ frames }: { readonly frames: readonly string[] }) {
	if (frames.length === 0) {
		return null;
	}
	return (
		<ul aria-label="Where in the app" className="space-y-1 font-mono">
			{frames.map((frame) => (
				<li key={frame}>{frame}</li>
			))}
		</ul>
	);
}

function Everything({ cause, reason }: { readonly cause: string; readonly reason: string }) {
	if (cause === reason) {
		return null;
	}
	return (
		<details>
			<summary className="text-muted-foreground min-h-9 cursor-pointer content-center">Everything</summary>
			<pre className="whitespace-pre-wrap">{reason}</pre>
		</details>
	);
}

function Beside({ errorId }: { readonly errorId: string }) {
	return createElement(Fragment, null, ...useContext(BesideErrorsContext).map((part) => createElement(part, { errorId })));
}

function timesText(times: number) {
	return times === 1 ? "once" : `${times} times`;
}

function ErrorTimes({ error }: { readonly error: ErrorsRow }) {
	return (
		<dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-3">
			<div>
				<dt className="text-muted-foreground">Happened</dt>
				<dd>{timesText(error.times)}</dd>
			</div>
			<div>
				<dt className="text-muted-foreground">First</dt>
				<dd>
					<Timestamp time={error.firstAt} />
				</dd>
			</div>
			<div>
				<dt className="text-muted-foreground">Last</dt>
				<dd>
					<Timestamp time={error.lastAt} />
				</dd>
			</div>
		</dl>
	);
}

function Request({ id }: { readonly id: string | null }) {
	if (id === null) {
		return null;
	}
	return <p className="text-muted-foreground text-xs">Request {id}</p>;
}

function What({ error }: { readonly error: ErrorsRow }) {
	if (error.place === null) {
		return null;
	}
	return <p className="text-muted-foreground mt-0.5 text-sm">{error.what}</p>;
}
