import { Effect, Layer, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { withServices } from "#adapters/withServices.ts";
import { connectionNotice } from "#ui/connectionNotice.ts";
import { partsOfDevice } from "#ui/deviceParts.ts";
import { guarded } from "#ui/guarded.ts";
import { Here, type Places } from "#ui/Here.ts";
import type { LookOfReads } from "#ui/look.ts";
import { newerPageNotice } from "#ui/newerPageNotice.ts";
import type { NoticeCorner } from "#ui/noticeCorner.ts";
import { noticeServices } from "#ui/noticeServices.ts";
import type { openedPage } from "#ui/openedPage.ts";
import type { Drawn } from "#ui/pages.ts";
import { type PersonServices, personLayer } from "#ui/personLayer.ts";
import type { SendServices } from "#ui/Sending.ts";
import { Session } from "#ui/Session.ts";
import { SignOut } from "#ui/SignOut.ts";
import { SkipLink } from "#ui/SkipLink.ts";
import type { PageRegistry } from "#ui/visitor.ts";

export type Shell = (h: Html.H<never>, page: Drawn) => View.Content<never, AtomRegistry.AtomRegistry>;

const Known = UiSchema.TaggedEnum({ Ready: {} });
const Shown = { as: Schema.String, href: Schema.String, page: Schema.String, path: Schema.String, route: Schema.Any };

// Resolves once the person's own registry is there. A page that read a query before would read it in the page's registry, where nobody is signed in.
class Ready extends Command.Service<Ready>()("Ready", { success: Known }) {
	static readonly layer = this.toLayer(() => Effect.succeed(Known.Ready()));
}

interface Looks {
	readonly ahead: Layer.Layer<never, never, AtomRegistry.AtomRegistry | PageRegistry>;
	readonly Corner: NoticeCorner;
	readonly isBare: (page: string) => boolean;
	readonly look: LookOfReads;
	readonly places: Places;
	readonly shell?: Shell | undefined;
}

export function personPages(
	ShownPage: ReturnType<typeof openedPage>,
	services: PersonServices,
	{ ahead, Corner, isBare, look, places: { isAt, opens }, shell }: Looks,
) {
	const besides = services.parts.flatMap(({ beside }) => beside ?? []);
	const Frame = Html.component({ message: Schema.Never, model: Schema.Null, name: "Frame", props: Schema.Struct(Shown) }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const page = ShownPage(h, { props: h.props });
			if (isBare(h.props.as)) {
				return page;
			}
			const shown = shell === undefined ? page : shell(h, page);
			return besides.length === 0
				? shown
				: h.div.attr("style", "display:contents").children(
						shown,
						besides.map((beside) => beside(h)),
					);
		},
	});
	const GuardedFrame = guarded("GuardedFrame", Schema.Struct(Shown), look, (h, props, guard) => Frame(h, { ...guard, props }));
	const Person = Html.component({
		message: Known,
		model: Schema.Struct({ ready: Schema.Boolean }),
		name: "Person",
		props: Schema.Struct({ ...Shown, session: RememberedSession, visit: Schema.Int }),
		slots: ["meanwhile"],
	}).make({
		init: ($) => $.set({ ready: false }).run(Ready.make()),
		update: ($) => $.set({ ready: true }),
		view: (h, { ready }) => {
			const { as, href, page, path, route } = h.props;
			return ready
				? h.div
						.attr("style", "display:contents")
						.children(SkipLink(h, {}), GuardedFrame(h, { props: { as, href, page, path, route } }), Corner(h, {}))
				: h.div.attr("style", "display:contents").children(h.slots.meanwhile);
		},
	});
	const WithSession = Component.provide(Person, [
		{ props: ({ session }) => ({ session }), provider: Session },
		{
			props: ({ href, path, route, session, visit }) => ({ href, isAt, next: { href, path, route }, opens, path, route, session, visit }),
			provider: Here,
		},
	]);
	return Component.provide(WithSession, ({ session }) => {
		const parts = [...services.parts, ...partsOfDevice(services.client)];
		return Layer.mergeAll(Ready.layer, SignOut.for(services.auth, parts), newerPageNotice, connectionNotice(services.client), ahead).pipe(
			Layer.provideMerge(noticeServices(look.words, withServices<SendServices>())),
			Layer.provideMerge(personLayer({ ...services, parts }, session.user.id, look)),
		);
	});
}
