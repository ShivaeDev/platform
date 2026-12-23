import { useAtomSuspense } from "@effect/atom-react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Notes } from "#test/notes/Notes.ts";

export function Notebooks({ notes }: { readonly notes: ContractClient<typeof Notes> }) {
	const { value } = useAtomSuspense(notes.list.query());
	const names = [...new Set(value.map(({ notebook }) => notebook))];
	return (
		<ul aria-label="Notebooks">
			{names.map((name) => (
				<li key={name}>
					{name}: {value.filter(({ notebook }) => notebook === name).length}
				</li>
			))}
		</ul>
	);
}
