import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ReactElement } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";

const quotes = Atom.make(Effect.die(new Error("The quotes are not sorted yet")));

export function Quotes(): ReactElement {
	return <QueryView content={() => <h1>Quotes</h1>} query={useQuery(quotes)} />;
}

export function Press(): ReactElement {
	throw new Error("The press page is not written yet");
}

export function Live({ notes }: { readonly notes: ContractClient<typeof Notes> }): ReactElement {
	return <QueryView content={(all) => <h1>{all.length} notes</h1>} query={useQuery(notes.list.query())} />;
}

export function Plain(): ReactElement {
	return <h1>A page</h1>;
}
