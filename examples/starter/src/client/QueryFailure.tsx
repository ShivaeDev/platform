import type { FailureLayout } from "@shivaedev/react/client/QueryView.ts";
import { Button } from "#client/ui/button.tsx";

export function QueryFailure({ action, message, retry, retrying }: FailureLayout) {
	return (
		<div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2" role="alert">
			<p>{message}</p>
			<RetryButton action={action} retry={retry} retrying={retrying} />
		</div>
	);
}

function RetryButton({ action, retry, retrying }: Pick<FailureLayout, "action" | "retry" | "retrying">) {
	if (retry === undefined) {
		return null;
	}
	return (
		<Button disabled={retrying} onClick={retry} variant="outline">
			{action}
		</Button>
	);
}
