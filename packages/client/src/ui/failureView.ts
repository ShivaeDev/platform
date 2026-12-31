import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface FailedPart<Msg> {
	readonly heading?: string | undefined;
	readonly message: string;
	readonly retry?: Msg | undefined;
	readonly retrying: boolean;
	readonly retryLabel: string;
	// Whether it stands for a page, or for a part of one that is there.
	readonly whole: boolean;
}

// Stands in the place of a page or a part of it that crashed or could not be read. Without `retry` another try brings the same answer.
export type FailureView = <Msg>(h: Html.H<Msg>, failed: FailedPart<Msg>) => View.Content<Msg>;

export const failureView: FailureView = (h, { heading, message, retry, retryLabel, retrying, whole }) => {
	const words = h.p
		.attr("role", "alert")
		.children(message, retry !== undefined && [" ", h.button.attr("type", "button").disabled(retrying).on("click", retry).children(retryLabel)]);
	return whole ? h.main(heading !== undefined && h.h1(heading), words) : words;
};
