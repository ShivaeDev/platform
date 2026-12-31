import { Effect, Layer, Schema } from "effect";
import { Command, Component, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { type PersonServices, personLayer } from "#ui/personLayer.ts";
import { Session } from "#ui/Session.ts";
import { SignOut } from "#ui/SignOut.ts";
import type { shownPage } from "#ui/shownPage.ts";

export type Shell = (h: Html.H<never>, page: View.Content<never>) => View.Content<never>;

const Known = UiSchema.TaggedEnum({ Ready: {} });
const Shown = { as: Schema.String, page: Schema.String, route: Schema.Any };

// Resolves once the person's own registry is there. A page that read a query before would read it in the page's registry, where nobody is signed in.
class Ready extends Command.Service<Ready>()("Ready", { success: Known }) {
	static readonly layer = this.toLayer(() => Effect.succeed(Known.Ready()));
}

export function personPages(ShownPage: ReturnType<typeof shownPage>, services: PersonServices, shell: Shell = (_, page) => page) {
	const Frame = Html.component({ message: Schema.Never, model: Schema.Null, name: "Frame", props: Schema.Struct(Shown) }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => shell(h, ShownPage(h, { key: h.props.page, props: { as: h.props.as, route: h.props.route } })),
	});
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
			return ready ? Frame(h, { props: { as, page, route } }) : h.div;
		},
	});
	const WithSession = Component.provide(Person, [{ props: ({ session }) => ({ session }), provider: Session }]);
	return Component.provide(WithSession, ({ session }) =>
		Layer.provideMerge(Layer.merge(Ready.layer, SignOut.for(services.auth, services.parts)), personLayer(services, session.user.id)),
	);
}
