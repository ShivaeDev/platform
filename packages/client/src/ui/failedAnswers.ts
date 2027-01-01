import type { Html } from "effect/ui/html";
import type { FailureChoices } from "#failureChoices.ts";
import { Asks } from "#ui/Asks.ts";
import type { Answers } from "#ui/answers.ts";
import type { LookOfReads } from "#ui/look.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import type { OfferedPage } from "#ui/offeredPage.ts";
import { readFailure } from "#ui/readFailure.ts";

interface Reads {
	readonly look: LookOfReads;
	readonly offered: OfferedPage | undefined;
}

export function failedAnswers<M>(
	h: Html.H<Asks | M>,
	{ look, offered }: Reads,
	{ cause, waiting }: Extract<Answers, { _tag: "Failed" }>,
	{ definition, framed }: { readonly definition: Pick<FailureChoices, "failures"> & { readonly title?: unknown }; readonly framed: boolean },
) {
	const { failures, title } = definition;
	const whole = title !== undefined && !framed;
	const heading = typeof title === "string" ? title : NOT_OPENED;
	const { crash, message, outdated, retries } = readFailure(cause, { failures }, look.words);
	const part = { crash, heading: whole ? heading : undefined, message, whole };
	if (outdated && offered !== undefined) {
		return look.failure(h, { ...part, retry: Asks.QueryTook(), retrying: offered.taking, retryLabel: offered.action });
	}
	return look.failure(h, { ...part, retry: retries ? Asks.QueryAsked() : undefined, retrying: waiting, retryLabel: "Try again" });
}
