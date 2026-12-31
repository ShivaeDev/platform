import type { View } from "effect/ui";
import { HtmlSubscription } from "effect/ui/html";
import { COMPUTER } from "#computer.ts";

// Among the `subscriptions` of a component that has another shape on a computer than on a phone. The build and the first moment know no window, so `init` starts as on a phone.
export function atComputer<Msg>(handler: View.Handler<Msg, boolean>) {
	return HtmlSubscription.onMediaQuery(COMPUTER, handler);
}
