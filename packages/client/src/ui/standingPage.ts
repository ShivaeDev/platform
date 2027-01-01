import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { personPages } from "#ui/personPages.ts";
import { PageShown } from "#ui/shownPage.ts";
import type { visitorPages } from "#ui/visitorPages.ts";

const Message = UiSchema.TaggedEnum({ Changed: {}, GotReady: { person: Schema.String } });

// Getting ready for a person takes a moment. The page that visitors see stands until then, so nothing goes blank and nobody loses their place.
export function standingPage(
	VisitorPage: ReturnType<typeof visitorPages>,
	Person: ReturnType<typeof personPages>,
	{ meanwhile, takesOver }: { readonly meanwhile: (page: string) => string | undefined; readonly takesOver: boolean },
) {
	return Html.component({
		message: Message,
		model: Schema.Struct({ readyFor: Schema.NullOr(Schema.String), stands: Schema.Boolean }),
		name: "StandingPage",
		props: Schema.Struct({ ...PageShown.fields, session: Schema.NullOr(RememberedSession), visit: Schema.Int }),
	}).make({
		init: ({ props }) => ({ readyFor: null, stands: takesOver || props.session === null }),
		onPropsChange: () => Message.Changed(),
		update: {
			Changed: ($) => ($.props.session === null ? { readyFor: null, stands: true } : $.model),
			GotReady: (_, { person }) => ({ readyFor: person, stands: false }),
		},
		view: (h, { readyFor, stands }) => {
			const { session, ...props } = h.props;
			const person = session?.user.id;
			const isReady = person !== undefined && readyFor === person;
			const as = session === null ? props.as : meanwhile(props.as);
			return h.div.attr("style", "display:contents").children(
				(session === null || stands)
					&& as !== undefined
					&& VisitorPage(h, { key: "visitor", props: session === null ? props : { ...props, as, page: as } }),
				session !== null
					&& Person(h, {
						key: session.user.id,
						onEmit: { Ready: () => Message.GotReady({ person: session.user.id }) },
						props: { ...props, isReady, session },
					}),
			);
		},
	});
}
