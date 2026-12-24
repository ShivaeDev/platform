import { Timestamp } from "@shivaedev/admin/client/Timestamp.ts";
import type { FeedbackEntry } from "#feedbackEntry.ts";

export function EntryCard({ entry }: { readonly entry: FeedbackEntry }) {
	return (
		<li className="bg-card min-w-0 space-y-3 rounded-lg border p-4 wrap-anywhere">
			<div className="flex flex-wrap items-baseline justify-between gap-x-3">
				<p className="font-medium">{entry.fromName}</p>
				<Timestamp className="text-muted-foreground text-sm" time={entry.sentAt} />
			</div>
			<p className="whitespace-pre-wrap">{entry.text}</p>
			<dl className="text-muted-foreground grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
				<dt>From</dt>
				<dd>
					<a className="underline" href={`mailto:${encodeURIComponent(entry.fromEmail)}?subject=${encodeURIComponent("Your feedback")}`}>
						{entry.fromEmail}
					</a>
				</dd>
				<dt>Page</dt>
				<dd>{entry.path}</dd>
				<Known name="Before" value={entry.steps.join(", ")} />
				<Known name="App" value={entry.appVersion?.slice(0, 7)} />
			</dl>
		</li>
	);
}

function Known({ name, value }: { readonly name: string; readonly value: string | undefined }) {
	if (value === undefined || value === "") {
		return null;
	}
	return (
		<>
			<dt>{name}</dt>
			<dd>{value}</dd>
		</>
	);
}
