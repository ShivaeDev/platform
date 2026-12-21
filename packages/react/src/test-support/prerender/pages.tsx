import { Link } from "@tanstack/react-router";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ReactElement } from "react";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";

export function Welcome(): ReactElement {
	return (
		<main>
			<h1>Welcome to Tally</h1>
			<p>Count anything, together.</p>
			<Link to="/about">About Tally</Link>
		</main>
	);
}

export function About(): ReactElement {
	return (
		<main>
			<h1>About Tally</h1>
			<Link to="/">Back to the welcome page</Link>
		</main>
	);
}

export function ThrowingPage(): ReactElement {
	throw new Error("The press page is not written yet");
}

const quotes = Atom.make(Effect.die(new Error("The quotes are not sorted yet")));

export function CrashedQueryPage(): ReactElement {
	return <QueryView content={() => <h1>Quotes</h1>} query={useQuery(quotes)} />;
}
