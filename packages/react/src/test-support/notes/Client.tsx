import { Link } from "@tanstack/react-router";
import { forSubject } from "@shivaedev/contract/forSubject.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { NewNote } from "#test/notes/New.tsx";
import type { Notes } from "#test/notes/Notes.ts";

interface ClientProps {
	readonly name: string;
	readonly notes: ContractClient<typeof Notes>;
}

// A coach writes notes for each of their clients.
export function Client({ name, notes }: ClientProps) {
	return (
		<main>
			<h1>{name}</h1>
			<Link params={{ name: "carol" }} to="/clients/$name">
				carol
			</Link>
			<NewNote notes={forSubject(notes, name)} />
		</main>
	);
}
