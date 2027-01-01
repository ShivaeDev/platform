import { Cause, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { latestCrash } from "#adapters/latestCrash.ts";
import type { LookOfReads } from "#ui/look.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { Offered, Taken } from "#ui/offeredPage.ts";
import { type UnexpectedFailure, unexpectedFailure } from "#unexpectedFailure.ts";

const Asked = UiSchema.TaggedEnum({ Retry: {} });
const Pressed = UiSchema.TaggedEnum({ Retried: {}, Took: {} });

// Stands in the place of a part that crashed, and of a page whose code did not come. A newer page is offered first, because after a deploy
// another try of the old one brings the same.
export function crashScreen({ failure, words }: LookOfReads, meets: () => UnexpectedFailure = () => unexpectedFailure(Cause.empty)) {
	return Html.component({
		events: Asked,
		message: Pressed,
		model: Schema.Null,
		name: "CrashScreen",
		props: Schema.Struct({ heading: Schema.optional(Schema.String), retrying: Schema.Boolean }),
		reads: { offered: Offered },
	}).make({
		init: () => null,
		update: {
			Retried: ($) => $.emit(Asked.Retry()),
			Took: ($) => $.run(Taken.set(undefined)),
		},
		view: (h) => {
			const { offered } = h.reads;
			const unexpected = meets();
			const part = { crash: latestCrash(), heading: h.props.heading ?? NOT_OPENED, message: words(unexpected), whole: true };
			if (unexpected.kind === "outdated" && offered !== undefined) {
				return failure(h, { ...part, retry: Pressed.Took(), retrying: offered.taking, retryLabel: offered.action });
			}
			return failure(h, { ...part, retry: Pressed.Retried(), retrying: h.props.retrying, retryLabel: "Try again" });
		},
	});
}
