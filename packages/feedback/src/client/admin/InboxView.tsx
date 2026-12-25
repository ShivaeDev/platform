import { useState } from "react";
import { EmptyState } from "@shivaedev/admin/client/EmptyState.ts";
import { Pager } from "@shivaedev/admin/client/Pager.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import { EntryCard } from "#client/admin/EntryCard.tsx";
import type { FeedbackEntry } from "#feedbackEntry.ts";

export function InboxView() {
	const client = useClient(InboxPage.contract);
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const cursor = cursors.at(-1);
	const page = useQuery(client.entries.query(cursor === undefined ? {} : { cursor }));
	return (
		<QueryView
			content={({ entries, next }) => (
				<section aria-label="Feedback" className="min-w-0 space-y-4">
					<Entries entries={entries} />
					<div className="flex flex-wrap items-center gap-3">
						<Pager change={setCursors} cursors={cursors} next={next} nextLabel="Older" pending={page.pending} previousLabel="Newer" />
					</div>
				</section>
			)}
			query={page}
		/>
	);
}

function Entries({ entries }: { readonly entries: readonly FeedbackEntry[] }) {
	if (entries.length === 0) {
		return <EmptyState title="No open feedback.">What people send you is here until you mark it as done.</EmptyState>;
	}
	return (
		<ul aria-label="Feedback received" className="grid min-w-0 gap-4">
			{entries.map((entry) => (
				<EntryCard entry={entry} key={entry.id} />
			))}
		</ul>
	);
}
