import { ActionOutcome } from "@shivaedev/admin/client/ActionOutcome.ts";
import { AdminButton } from "@shivaedev/admin/client/AdminButton.ts";
import { Timestamp } from "@shivaedev/admin/client/Timestamp.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import type { FeedbackEntry } from "#feedbackEntry.ts";

function answerTo({ fromEmail, text }: FeedbackEntry): string {
	const quoted = text.split("\n").map((line) => `> ${line}`);
	const body = ["", "", "You wrote:", ...quoted].join("\r\n");
	return `mailto:${encodeURIComponent(fromEmail)}?subject=${encodeURIComponent("Your feedback")}&body=${encodeURIComponent(body)}`;
}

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
					<a className="underline" href={answerTo(entry)}>
						{entry.fromEmail}
					</a>
				</dd>
				<dt>Page</dt>
				<dd>{entry.path}</dd>
				<Known name="Before" value={entry.steps.join(", ")} />
				<Known name="App" value={entry.appVersion?.slice(0, 7)} />
			</dl>
			<DoneButton entry={entry} />
		</li>
	);
}

function DoneButton({ entry }: { readonly entry: FeedbackEntry }) {
	const done = useAction(useClient(InboxPage.contract).done, { silent: true });
	return (
		<div className="flex flex-wrap items-center gap-3">
			<AdminButton aria-label={`Done: ${entry.fromName}`} disabled={done.pending} onClick={() => done.dispatch({ id: entry.id })}>
				Done
			</AdminButton>
			<ActionOutcome action={done} done={() => "Done."} failed="Could not mark this as done. Try again." />
		</div>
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
