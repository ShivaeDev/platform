import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { personPages } from "#ui/personPages.ts";
import { PageShown } from "#ui/shownPage.ts";
import type { visitorPages } from "#ui/visitorPages.ts";

const Standing = Schema.Struct({ ...PageShown.fields, left: Schema.Int, session: Schema.NullOr(RememberedSession), visit: Schema.Int });
type Standing = typeof Standing.Type;
const Message = UiSchema.TaggedEnum({ Changed: { from: Standing }, GotReady: { person: Schema.String } });

interface Stands {
	readonly meanwhile: (page: string) => string | undefined;
	readonly takesOver: boolean;
}

// A finished page is the same for everybody, so it stays as it is when somebody signs in on it, with what they typed. It goes when they leave
// it. Any other page is made anew for a person, and getting ready for one takes a moment: what visitors see stands until then, so nothing goes
// blank and nobody loses their place.
export function standingPage(Visitors: ReturnType<typeof visitorPages>, Person: ReturnType<typeof personPages>, { meanwhile, takesOver }: Stands) {
	return Html.component({
		message: Message,
		// `stays` is the address at which the page opened for a visitor, and `leaves` the page that stands while the app gets ready for a person.
		model: Schema.Struct({ leaves: Schema.NullOr(Standing), readyFor: Schema.NullOr(Schema.String), stays: Schema.NullOr(Schema.String) }),
		name: "StandingPage",
		props: Standing,
	}).make({
		init: ({ props }) => ({ leaves: null, readyFor: null, stays: takesOver || props.session === null ? props.path : null }),
		onPropsChange: (_, from) => Message.Changed({ from }),
		update: {
			Changed: ($, { from }) => {
				const { path, session } = $.props;
				if (session === null) {
					return { leaves: null, readyFor: null, stays: path };
				}
				const { leaves, stays } = $.model;
				return stays === null || stays === path ? $.model : { ...$.model, leaves: meanwhile(from.as) === from.as ? from : leaves, stays: null };
			},
			GotReady: ($, { person }) => $.evolve({ leaves: null, readyFor: person }),
		},
		view: (h, { leaves, readyFor, stays }) => {
			const { left, session, ...props } = h.props;
			const person = session?.user.id;
			const isReady = person !== undefined && readyFor === person;
			const as = session === null ? props.as : meanwhile(props.as);
			const isFinished = as === props.as;
			const isOpen = stays === props.path;
			function visitors() {
				if (session === null || (isOpen && isFinished)) {
					return { ...props, session };
				}
				if (isReady) {
					return undefined;
				}
				return isOpen && as !== undefined ? { ...props, as, page: as, session: null } : (leaves ?? undefined);
			}
			const shown = visitors();
			return h.div.attr("style", "display:contents").children(
				shown !== undefined
					&& (left === 0
						? Visitors.First(h, { key: "visitor", props: shown })
						: Visitors.Later(h, { key: `visitor ${left}`, props: { ...shown, left } })),
				session !== null
					&& !(isOpen && isFinished)
					&& Person(h, {
						key: session.user.id,
						onEmit: { Ready: () => Message.GotReady({ person: session.user.id }) },
						props: { ...props, isReady, session },
					}),
			);
		},
	});
}
