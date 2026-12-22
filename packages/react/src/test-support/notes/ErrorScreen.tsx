import type { ErrorComponentProps } from "@tanstack/react-router";

export function ErrorScreen({ error, reset }: ErrorComponentProps) {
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
