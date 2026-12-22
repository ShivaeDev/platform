import type { ErrorComponentProps } from "@tanstack/react-router";
import type { FailureLayout } from "#client/QueryView.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";

export function OwnFailureScreen({ heading, message, parts }: FailureLayout & { readonly parts: AppParts }) {
	breaks(parts, "failure screen");
	return (
		<main>
			<h1>{heading ?? "The app"} is having a bad day</h1>
			<p role="alert">{message}</p>
		</main>
	);
}

export function OwnErrorScreen({ error, reset }: ErrorComponentProps) {
	function handleClick() {
		reset();
	}
	return (
		<main>
			<h1>This note cannot be shown</h1>
			<p role="alert">{String(error)}</p>
			<button onClick={handleClick} type="button">
				Show it again
			</button>
		</main>
	);
}
