import type { FailureLayout } from "#client/QueryView.ts";

export function ListLoading() {
	return <p role="status">Fetching your notes…</p>;
}

export function ListFailure({ message, retry }: FailureLayout) {
	function handleClick() {
		retry?.();
	}
	return (
		<p role="alert">
			Sorry! {message}{" "}
			<button onClick={handleClick} type="button">
				Try again
			</button>
		</p>
	);
}
