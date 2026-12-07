import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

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
