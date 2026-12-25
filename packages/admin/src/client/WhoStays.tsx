import { Panel } from "#client/Panel.tsx";
import { ShareBar } from "#client/ShareBar.tsx";
import type { Overview } from "#usage/schemas.ts";

function laterText(weeks: number) {
	return weeks === 1 ? "Came back after 1 week" : `Came back after ${weeks} weeks`;
}

export function WhoStays({ stayed }: Pick<Overview, "stayed">) {
	return (
		<Panel note="joined in the last 90 days" title="Who stays">
			<StayedWeeks stayed={stayed} />
		</Panel>
	);
}

function StayedWeeks({ stayed }: Pick<Overview, "stayed">) {
	if (stayed.length === 0) {
		return <p className="text-muted-foreground text-sm">Shows how many new people came back, two weeks after they joined.</p>;
	}
	return (
		<ul className="space-y-3">
			{stayed.map(({ joined, stayed: came, weeks }) => (
				<li key={weeks}>
					<p className="flex items-baseline justify-between gap-4 text-sm">
						<span className="min-w-0">{laterText(weeks)}</span>
						<span className="tabular-nums">{`${came} of ${joined}`}</span>
					</p>
					<ShareBar share={came / joined} />
				</li>
			))}
		</ul>
	);
}
