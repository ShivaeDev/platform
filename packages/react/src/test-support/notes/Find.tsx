import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import { Titles } from "#test/notes/Titles.tsx";

interface FindProps {
	readonly asked: string;
	readonly notes: ContractClient<typeof Notes>;
}

export function Find({ asked, notes }: FindProps) {
	const [text, setText] = useState(asked);
	return (
		<main>
			<h1>Find a note</h1>
			<label>
				Find
				<input onChange={(event) => setText(event.target.value)} value={text} />
			</label>
			<Link search={(link: object) => ({ ...link, text: "milk" })} to="/find">
				Milk
			</Link>
			<QueryView content={(found) => <Titles notes={found} />} query={useQuery(notes.find.query({ text }), { keepPreviousData: true })} />
		</main>
	);
}
