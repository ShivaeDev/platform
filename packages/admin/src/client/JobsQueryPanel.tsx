import type { ReactNode } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import type { QueryState } from "@shivaedev/react/client/resultState.ts";
import { AdminButton } from "#client/AdminButton.tsx";

export function JobsQueryPanel<A>({
	children,
	state,
	title,
}: {
	readonly children: (value: A) => ReactNode;
	readonly state: QueryState<A, unknown>;
	readonly title: string;
}) {
	return (
		<div className="min-w-0 space-y-4">
			<div className="flex items-center justify-between gap-4">
				<h2 className="min-w-0 text-lg font-semibold wrap-anywhere">{title}</h2>
				<AdminButton disabled={state.pending} onClick={state.refresh}>
					Refresh
				</AdminButton>
			</div>
			<QueryView content={children} query={state} />
		</div>
	);
}
