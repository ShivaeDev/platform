import { Effect, Layer, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, type Router, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Toaster } from "effect/ui/kit";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { failedRefreshes } from "#ui/failedRefreshes.ts";
import { guarded } from "#ui/guarded.ts";
import type { LookOfReads } from "#ui/look.ts";
import type { NoticeOptions } from "#ui/NoticeOptions.ts";
import { Notices } from "#ui/Notices.ts";
import { newerPageNotice } from "#ui/newerPageNotice.ts";
import { noticeCorner, PressNotice } from "#ui/noticeCorner.ts";
import { noticeView } from "#ui/noticeView.ts";
import type { openedPage } from "#ui/openedPage.ts";
import { type PersonServices, personLayer } from "#ui/personLayer.ts";
import { Send } from "#ui/Send.ts";
import { Session } from "#ui/Session.ts";
import { SignOut } from "#ui/SignOut.ts";
import type { PageRegistry } from "#ui/visitor.ts";

export type Shell = (
	h: Html.H<never>,
	page: View.Content<never, AtomRegistry.AtomRegistry | Router.Router>,
) => View.Content<never, AtomRegistry.AtomRegistry>;

const Known = UiSchema.TaggedEnum({ Ready: {} });
const Shown = { as: Schema.String, page: Schema.String, route: Schema.Any };

// Resolves once the person's own registry is there. A page that read a query before would read it in the page's registry, where nobody is signed in.
class Ready extends Command.Service<Ready>()("Ready", { success: Known }) {
	static readonly layer = this.toLayer(() => Effect.succeed(Known.Ready()));
}

interface Looks {
	readonly ahead: Layer.Layer<never, never, AtomRegistry.AtomRegistry | PageRegistry>;
	readonly look: LookOfReads;
	readonly notices: NoticeOptions;
	readonly shell?: Shell | undefined;
}

export function personPages(ShownPage: ReturnType<typeof openedPage>, services: PersonServices, { ahead, look, notices, shell }: Looks) {
	const { place, view = noticeView } = notices;
	const Corner = noticeCorner(view, place);
	const Frame = Html.component({ message: Schema.Never, model: Schema.Null, name: "Frame", props: Schema.Struct(Shown) }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const page = ShownPage(h, { props: h.props });
			return shell === undefined ? page : shell(h, page);
		},
	});
	const GuardedFrame = guarded("GuardedFrame", Schema.Struct(Shown), look, (h, props, guard) => Frame(h, { ...guard, props }));
	const Person = Html.component({
		message: Known,
		model: Schema.Struct({ ready: Schema.Boolean }),
		name: "Person",
		props: Schema.Struct({ ...Shown, session: RememberedSession }),
	}).make({
		init: ($) => $.set({ ready: false }).run(Ready.make()),
		update: ($) => $.set({ ready: true }),
		view: (h, { ready }) => {
			const { as, page, route } = h.props;
			return ready ? h.div.attr("style", "display:contents").children(GuardedFrame(h, { props: { as, page, route } }), Corner(h, {})) : h.div;
		},
	});
	const WithSession = Component.provide(Person, [{ props: ({ session }) => ({ session }), provider: Session }]);
	return Component.provide(WithSession, ({ session }) =>
		Layer.mergeAll(Ready.layer, Send.for(look.words), PressNotice.layer, SignOut.for(services.auth, services.parts)).pipe(
			Layer.merge(failedRefreshes),
			Layer.merge(newerPageNotice),
			Layer.merge(ahead),
			Layer.provideMerge(Notices.layer),
			Layer.provideMerge(Toaster.layer),
			Layer.provideMerge(personLayer(services, session.user.id, look)),
		),
	);
}
