import { Cause, Option, Predicate } from "effect";
import { useState } from "react";
import { useQuery } from "#client/resultState.ts";
import { Alert } from "#test/Alert.tsx";
import type { CatalogClient } from "#test/catalog-search/connect.ts";

function message(cause: Cause.Cause<unknown>) {
	return Option.match(Cause.findErrorOption(cause), {
		onNone: () => "Something went wrong",
		onSome: (error) => (Predicate.hasProperty(error, "message") ? String(error.message) : "Something went wrong"),
	});
}

function Searching({ pending }: { readonly pending: boolean }) {
	if (!pending) {
		return null;
	}
	return <p role="status">Searching…</p>;
}

// Both's web search: every keystroke reads a new search, and the screen keeps the last results while the next one loads.
export function CatalogSearch({ client }: { readonly client: CatalogClient }) {
	const [text, setText] = useState("lamp");
	const results = useQuery(client.search.query({ text }), { keepPreviousData: true });
	const found = Option.getOrElse(results.data, () => []);
	return (
		<section>
			<input aria-label="Search" onChange={(event) => setText(event.target.value)} value={text} />
			<Searching pending={results.pending} />
			<Alert message={Option.getOrUndefined(Option.map(results.cause, message))} />
			<ul>
				{found.map((item) => (
					<li key={item}>{item}</li>
				))}
			</ul>
		</section>
	);
}
