import { useAtomSuspense } from "@effect/atom-react";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";

export function Notebooks() {
	const { value } = useAtomSuspense(useClient(Notes).list.query());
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
