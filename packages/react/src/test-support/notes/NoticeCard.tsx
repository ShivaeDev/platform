import { Cause, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { Notice } from "#client/notices.ts";

function outcome({ result }: NonNullable<Notice["action"]>) {
	if (AsyncResult.isSuccess(result)) {
		return "It is back.";
	}
	const error = AsyncResult.isFailure(result) ? Cause.squash(result.cause) : undefined;
	return Predicate.isError(error) ? error.message : "";
}

function Action({ action }: Pick<Notice, "action">) {
	if (action === undefined) {
		return null;
	}
	return (
		<>
			<button disabled={action.pending} onClick={action.run} type="button">
				{action.label}
			</button>
			<output>{outcome(action)}</output>
		</>
	);
}

function Heading({ about }: Pick<Notice, "about">) {
	if (about !== "newVersion") {
		return null;
	}
	return <strong>New version</strong>;
}

export function NoticeCard({ about, action, dismiss, kind, message }: Notice) {
	function handleClick() {
		dismiss();
	}
	return (
		<article data-notice={kind}>
			<Heading about={about} />
			<p>{message}</p>
			<Action action={action} />
			<button onClick={handleClick} type="button">
				Dismiss
			</button>
		</article>
	);
}
