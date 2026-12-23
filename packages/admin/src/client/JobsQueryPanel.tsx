import type { ReactNode } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import type { QueryState } from "@shivaedev/react/client/resultState.ts";
import { AdminButton } from "#client/AdminButton.tsx";

export function JobsQueryPanel<A>({ state, children }: { readonly state: QueryState<A, unknown>; readonly children: (value: A) => ReactNode }) {
	return (
		<div className="min-w-0 space-y-4">
			<AdminButton disabled={state.pending} onClick={state.refresh}>
				Refresh
			</AdminButton>
			<QueryView content={children} query={state} />
		</div>
	);
}
