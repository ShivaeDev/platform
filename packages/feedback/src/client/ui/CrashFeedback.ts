import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import { Here } from "@shivaedev/client/ui/Here.ts";
import { loadAsking } from "#client/ui/loadAsking.ts";

const Asking = UiAtom.share(Atom.make(loadAsking), { name: "FeedbackAsking" });

// Asks what somebody did before a page broke. It draws nothing for visitors, who cannot send feedback.
export const CrashFeedback = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "CrashFeedback",
	props: Schema.Struct({ crash: Schema.String }),
	reads: { asking: Asking, here: Here },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { asking, here } = h.reads;
		const { asksBelowCrash } = Option.getOrUndefined(AsyncResult.value(asking)) ?? {};
		return h.div.style({ display: "contents" }).children(here.session !== null && asksBelowCrash?.(h, h.props.crash));
	},
});
