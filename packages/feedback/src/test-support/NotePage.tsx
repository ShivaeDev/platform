import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { FeedbackButton } from "#client/FeedbackButton.ts";
import { Notes } from "#generated/test-support/Notes.ts";

export function NotePage() {
	const rename = useAction(useClient(Notes).rename);
	const [stars, setStars] = useState(0);
	return (
		<main>
			<h1>A note</h1>
			<button onClick={() => rename.dispatch({ title: "Divorce" })} type="button">
				Rename
			</button>
			<button onClick={() => setStars(stars + 1)} type="button">
				Star
			</button>
			<p>{stars} stars</p>
			<button type="button">Print</button>
			<FeedbackButton />
		</main>
	);
}

export function TornPage(): never {
	throw new Error("the page is torn");
}
