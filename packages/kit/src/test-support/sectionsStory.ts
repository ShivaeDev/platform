import { Layer, Schema } from "effect";
import { Command, Route, Router, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Button } from "#Button.ts";
import { Details } from "#Details.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { services } from "#test/uses/services.ts";

const AppRoute = Route.union({ Elsewhere: Route.make("/elsewhere"), Report: Route.make("/") });
const Go = Router.navigable(AppRoute);
const Message = UiSchema.TaggedEnum({ Changed: { route: AppRoute }, Left: {}, Returned: {} });

const Report = Html.component({ message: Schema.Never, model: Schema.Null, name: "Report" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.div(Details(h, "Stack").children(h.p("at save")), Details(h, "Steps").open(true).children(h.p("Pressed Save"))),
});

const App = Html.component({
	message: Message,
	model: Schema.Struct({ route: AppRoute }),
	name: "App",
	props: Schema.Struct({ route: AppRoute }),
}).make({
	init: ({ props }) => ({ route: props.route }),
	subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => Message.Changed({ route }))],
	update: {
		Changed: (_, { route }) => ({ route }),
		Left: ($) => $.run(Go.Elsewhere.push().pipe(Command.asNoop)),
		Returned: ($) => $.run(Router.Back.make({}).pipe(Command.asNoop)),
	},
	view: (h, { route }) =>
		h.main(
			AppRoute.match(route, {
				Elsewhere: () => Button(h, "Back").on("click", Message.Returned()),
				Report: (here) => [Report(h, { key: AppRoute.printPath(here) }), Button(h, "Go elsewhere").on("click", Message.Left())],
			}),
		),
});

// A report with one closed and one open section, and a page to go to and come back from.
export const sectionsStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(
			Layer.provide(BrowserHost.mount(App, Router.props(AppRoute), root), Layer.merge(Router.memory({ routes: AppRoute, url: "/" }), services)),
		);
		yield* painted;
		return root;
	},
	inspect: pageState,
	name: "report",
	stages: [],
	verbs: (root, { tell }) => ({
		...personVerbs(root, tell),
		openSections: () => [...root.querySelectorAll("details[open] > summary")].map((each) => each.getAttribute("aria-label")),
	}),
});
