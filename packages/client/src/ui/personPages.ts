import { Layer, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { connectionNotice } from "#ui/connectionNotice.ts";
import { partsOfDevice } from "#ui/deviceParts.ts";
import { guarded } from "#ui/guarded.ts";
import { hereAt, type Places } from "#ui/Here.ts";
import type { LookOfReads } from "#ui/look.ts";
import { nearestServices } from "#ui/nearestServices.ts";
import { newerPageNotice } from "#ui/newerPageNotice.ts";
import { NoticeCorner } from "#ui/noticeCorner.ts";
import { noticeServices } from "#ui/noticeServices.ts";
import type { openedPage } from "#ui/openedPage.ts";
import type { Drawn } from "#ui/pages.ts";
import { type PersonServices, personLayer } from "#ui/personLayer.ts";
import { ReadyMessage, RegistryReady } from "#ui/RegistryReady.ts";
import type { SendServices } from "#ui/Sending.ts";
import { Session } from "#ui/Session.ts";
import { SignOut } from "#ui/SignOut.ts";
import { SkipLink } from "#ui/SkipLink.ts";
import type { PageRegistry } from "#ui/visitor.ts";

export type Shell = (h: Html.H<never>, page: Drawn) => View.Content<never, AtomRegistry.AtomRegistry>;

const Shown = { as: Schema.String, href: Schema.String, page: Schema.String, path: Schema.String, route: Schema.Any };

interface Looks {
	readonly ahead: Layer.Layer<never, never, AtomRegistry.AtomRegistry | PageRegistry>;
	readonly isBare: (page: string) => boolean;
	readonly look: LookOfReads;
	readonly places: Places;
	readonly shell?: Shell | undefined;
}

export function personPages(
	ShownPage: ReturnType<typeof openedPage>,
	services: PersonServices,
	{ ahead, isBare, look, places: { isAt, opens }, shell }: Looks,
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
		events: ReadyMessage,
		message: ReadyMessage,
		model: Schema.Null,
		name: "Person",
		props: Schema.Struct({ ...Shown, isReady: Schema.Boolean, session: RememberedSession, visit: Schema.Int }),
	}).make({
		init: ($) => $.set(null).run(RegistryReady.make()),
		update: ($, message) => $.emit(message),
		view: (h) => {
			const { as, href, isReady, page, path, route } = h.props;
			return isReady
				? h.div
						.attr("style", "display:contents")
						.children(SkipLink(h, {}), GuardedFrame(h, { props: { as, href, page, path, route } }), NoticeCorner(h, {}))
				: h.div.attr("style", "display:contents");
		},
	});
	const WithSession = Component.provide(Person, [{ props: ({ session }) => ({ session }), provider: Session }, hereAt({ isAt, opens })]);
	return Component.provide(WithSession, ({ session }) => {
		const parts = [...services.parts, ...partsOfDevice(services.client)];
		return Layer.mergeAll(RegistryReady.layer, SignOut.for(services.auth, parts), newerPageNotice, connectionNotice(services.client), ahead).pipe(
			Layer.provideMerge(noticeServices(look.words, nearestServices<SendServices>())),
			Layer.provideMerge(personLayer({ ...services, parts }, session.user.id, look)),
		);
	});
}
