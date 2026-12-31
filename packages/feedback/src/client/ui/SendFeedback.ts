import type { Html } from "effect/ui/html";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import type { Opener } from "@shivaedev/kit/opening/Opener.ts";
import { FeedbackForm } from "#client/ui/FeedbackForm.ts";

// Opens the form from a button of the app: a `ListRow` in the settings, a `Button`, or a row of a `Menu`.
export function SendFeedback<M, B extends Opener<M, never>>(h: Html.H<M>, button: B) {
	return Dialog(h, "Send feedback", { button }, () => [FeedbackForm(h, { props: {} })]);
}
