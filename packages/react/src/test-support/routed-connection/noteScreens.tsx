import type { ReactNode } from "react";
import type { ContractClients } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useConnectionStatus } from "#client/useConnectionStatus.ts";
import type { Notes } from "#test/connection/feature.ts";

export function NoteScreen({ notes }: ContractClients<{ readonly notes: typeof Notes }>) {
	const note = useQuery(notes.get.query());
	return (
		<main>
			<p aria-label="Screen connection" role="status">
				{useConnectionStatus()}
			</p>
			<QueryView content={(value) => <output>{value}</output>} loading={() => <output>Loading</output>} query={note} />
		</main>
	);
}

export function Shell({ children }: { readonly children: ReactNode }) {
	return (
		<div data-shell>
			<p aria-label="Shell connection" role="status">
				{useConnectionStatus()}
			</p>
			{children}
		</div>
	);
}
