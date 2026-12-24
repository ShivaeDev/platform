import type { QueryState } from "@shivaedev/react/client/resultState.ts";
import { Figure, Figures } from "#client/Figures.tsx";
import { JobsQueryPanel } from "#client/JobsQueryPanel.tsx";
import type { JobsHealth } from "#jobs/schemas.ts";

export function JobsHealthFigures({ state }: { readonly state: QueryState<typeof JobsHealth.Type, unknown> }) {
	return (
		<section aria-label="Jobs health">
			<JobsQueryPanel state={state} title="Health">
				{(value) => (
					<Figures>
						<Figure label="Active" value={value.activeTotal} />
						<Figure label="Dead-lettered" value={value.deadLetteredTotal} />
						<Figure label="Failed" value={value.failedTotal} />
						<Figure label="Queued" value={value.queuedTotal} />
						<Figure label="Ready" value={value.readyTotal} />
					</Figures>
				)}
			</JobsQueryPanel>
		</section>
	);
}
