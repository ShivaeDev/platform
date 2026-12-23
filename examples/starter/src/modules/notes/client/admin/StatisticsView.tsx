import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Button } from "#client/ui/button.tsx";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";
import { Metrics } from "#modules/notes/client/admin/Metrics.tsx";

export function NoteStatisticsView() {
	const state = useQuery(useClient(Statistics).statistics.query());
	return (
		<section aria-label="Note statistics" className="space-y-4">
			<p className="text-muted-foreground">Across all app users. Notes awaiting word counts remain pending until the worker completes.</p>
			<Button disabled={state.pending} onClick={state.refresh} variant="outline">
				Refresh
			</Button>
			<QueryView
				content={(value) => <Metrics values={{ Notes: value.notes, "Pending counts": value.pending, Words: value.words }} />}
				query={state}
			/>
		</section>
	);
}
