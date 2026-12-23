import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import { Titles } from "#test/notes/Titles.tsx";

export function Find({ asked }: { readonly asked: string }) {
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
			<QueryView content={(found) => <Titles notes={found} />} query={useQuery(useClient(Notes).find.query({ text }), { keepPreviousData: true })} />
		</main>
	);
}
