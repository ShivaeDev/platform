import { Cause, Option, Predicate } from "effect";
import { useState } from "react";
import { useQuery } from "#client/resultState.ts";
import type { CatalogClient } from "#test/catalog-search/connect.ts";

function message(cause: Cause.Cause<unknown>) {
	return Option.match(Cause.findErrorOption(cause), {
		onNone: () => "Something went wrong",
		onSome: (error) => (Predicate.hasProperty(error, "message") ? String(error.message) : "Something went wrong"),
	});
}

// Both's web search: every keystroke reads a new search, and the screen keeps the last results while the next one loads.
export function CatalogSearch({ client }: { readonly client: CatalogClient }) {
	const [text, setText] = useState("lamp");
	const results = useQuery(client.search.query({ text }), { keepPreviousData: true });
	const found = Option.getOrElse(results.data, () => []);
	const searching = results.pending ? <p role="status">Searching…</p> : null;
	const failure = Option.match(Option.map(results.cause, message), { onNone: () => null, onSome: (words) => <p role="alert">{words}</p> });
	return (
		<section>
			<input aria-label="Search" onChange={(event) => setText(event.target.value)} value={text} />
			{searching}
			{failure}
			<ul>
				{found.map((item) => (
					<li key={item}>{item}</li>
				))}
			</ul>
		</section>
	);
}
