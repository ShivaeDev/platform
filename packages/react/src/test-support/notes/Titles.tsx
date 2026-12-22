import type { Note } from "#test/notes/Store.ts";

export function Titles({ notes }: { readonly notes: readonly Note[] }) {
	return (
		<ul aria-label="Notes">
			{notes.map(({ id, title }) => (
				<li key={id}>
					<span>{title}</span>
				</li>
			))}
		</ul>
	);
}
