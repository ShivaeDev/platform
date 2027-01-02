import type { Html } from "effect/ui/html";
import type { LookOfReads } from "#ui/look.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { unloadedPage } from "#unexpectedFailure.ts";

export interface Opening<Msg> {
	readonly failed: boolean;
	readonly retry: Msg;
}

// Until the app knows who is there it looks like a page that is on its way.
export function openingWords({ failure, loading, words }: LookOfReads) {
	return <Msg>(h: Html.H<Msg>, { failed, retry }: Opening<Msg>) =>
		failed
			? failure(h, { heading: NOT_OPENED, message: words(unloadedPage()), retry, retrying: false, retryLabel: "Try again", whole: true })
			: loading(h);
}
