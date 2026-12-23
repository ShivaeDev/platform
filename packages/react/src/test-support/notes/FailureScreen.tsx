import { Link } from "@tanstack/react-router";
import type { FailureLayout } from "#client/QueryView.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import { SignOut } from "#test/notes/SignOut.tsx";

export function FailureScreen({ heading, message, parts }: FailureLayout & { readonly parts: AppParts }) {
	breaks(parts, "failure screen");
	return (
		<main>
			<h1>{heading ?? "The app"} is having a bad day</h1>
			<p role="alert">{message}</p>
			<Link to="/">Start again</Link>
			<SignOut />
		</main>
	);
}
