import { Effect, Layer, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { servesVisitors } from "#adapters/servesVisitors.ts";
import { partsOfDevice } from "#ui/deviceParts.ts";
import { Here, type Places } from "#ui/Here.ts";
import { landingNotice } from "#ui/landingNotice.ts";
import type { LookOfReads } from "#ui/look.ts";
import type { NoticeCorner } from "#ui/noticeCorner.ts";
import { noticeServices } from "#ui/noticeServices.ts";
import type { openedPage } from "#ui/openedPage.ts";
import type { PersonServices } from "#ui/personLayer.ts";
import { Session } from "#ui/Session.ts";
import { SignOut } from "#ui/SignOut.ts";
import { SkipLink } from "#ui/SkipLink.ts";
import { PageShown } from "#ui/shownPage.ts";
import { VisitorEmail } from "#ui/VisitorEmail.ts";
import { following, ownRegistry } from "#ui/visitorRegistry.ts";

const Shown = Schema.Struct({ ...PageShown.fields, session: Schema.NullOr(RememberedSession), visit: Schema.Int });
const Message = UiSchema.TaggedEnum({ Ready: {} });

// Resolves once the later visitor's own registry is there. A part that read before would show what the one before them had read.
class Ready extends Command.Service<Ready>()("VisitorReady", { success: Message }) {
	static readonly layer = this.toLayer(() => Effect.succeed(Message.Ready()));
}

// What somebody sees before they sign in, and the page that stays when they do. The first visitor reads in the registry of the page itself,
// which is there at once, so finished HTML is taken over as it stands.
export function visitorPages(
	ShownPage: ReturnType<typeof openedPage>,
	services: PersonServices,
	{ Corner, look, places: { isAt, opens } }: { readonly Corner: NoticeCorner; readonly look: LookOfReads; readonly places: Places },
) {
	const Visitor = Html.component({ message: Schema.Never, model: Schema.Null, name: "Visitor", props: Shown }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) =>
			h.div
				.attr("style", "display:contents")
				.children(
					SkipLink(h, {}),
					ShownPage(h, { props: { as: h.props.as, href: h.props.href, page: h.props.page, path: h.props.path, route: h.props.route } }),
					Corner(h, {}),
				),
	});
	const Placed = Component.provide(Visitor, [
		{ props: ({ session }) => ({ session }), provider: Session },
		{
			props: ({ href, path, route, session, visit }) => ({ href, isAt, next: { href, path, route }, opens, path, route, session, visit }),
			provider: Here,
		},
	]);
	const signOut = Layer.suspend(() => SignOut.for(services.auth, [...services.parts, ...partsOfDevice(services.client)]));
	const served = Layer.merge(landingNotice, signOut).pipe(
		Layer.provideMerge(noticeServices(look.words, servesVisitors(services.client))),
		Layer.provideMerge(following(services)),
		Layer.merge(Layer.sync(VisitorEmail, () => ({ value: "" }))),
	);
	const Gate = Html.component({
		message: Message,
		model: Schema.Boolean,
		name: "LaterVisitor",
		props: Schema.Struct({ ...Shown.fields, left: Schema.Int }),
	}).make({
		init: ($) => $.set(false).run(Ready.make()),
		update: () => true,
		view: (h, isReady) => {
			const { left: _, ...props } = h.props;
			return h.div.attr("style", "display:contents").children(isReady && Placed(h, { props }));
		},
	});
	return {
		First: Component.provide(Placed, served),
		Later: Component.provide(Gate, ({ left }) => Layer.merge(Ready.layer, served).pipe(Layer.provideMerge(ownRegistry(services, look, left)))),
	};
}
