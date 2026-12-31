import { Effect, Layer, Schema } from "effect";
import { Command, Component, Head, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { NotFound, notePage } from "#effectui/NotePage.ts";
import { notesPage } from "#effectui/NotesPage.ts";
import { type Auth, type ConnectOptions, connect, makeAuth } from "#effectui/platform.ts";
import { AppRoute } from "#effectui/routes.ts";
import { signIn } from "#effectui/SignIn.ts";
import { buttonClass } from "#effectui/ui.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

const Message = UiSchema.TaggedEnum({
	ChangedRoute: { route: AppRoute },
	CheckedSession: { userId: Schema.NullOr(Schema.String) },
	ClickedSignOut: {},
	SignedIn: {},
});

const SessionMessage = UiSchema.TaggedEnum({ Connected: {} });

export function notesApp({ auth = makeAuth(), ...options }: ConnectOptions & { readonly auth?: Auth } = {}) {
	const { api, made, session } = connect({ notes: Notes }, options);
	const SignIn = signIn(auth);
	const NotesPage = notesPage(api.notes);
	const NotePage = notePage(api.notes);

	const CheckSession = Command.make("CheckSession", {}, () =>
		auth.session.pipe(
			Effect.match({
				onFailure: () => Message.CheckedSession({ userId: null }),
				onSuccess: (current) => Message.CheckedSession({ userId: current?.user.id ?? null }),
			}),
		),
	);
	const SignOut = Command.make("SignOut", {}, () => auth.signOut.run({}).pipe(Effect.ignore, Effect.as(Message.CheckedSession({ userId: null }))));

	// A page reads its live queries at its first render and fails if their registry is still being built, and the types don't say so.
	// A Command waits for the Layer, so the pages wait for this one.
	class Connect extends Command.Service<Connect>()("Connect", { success: SessionMessage }) {
		static readonly layer = this.toLayer(Effect.succeed(() => Effect.succeed(SessionMessage.Connected())));
	}

	// Everything a signed-in person sees. Another person is another key, so nothing of the last one stays.
	const SignedInPages = Html.component({
		message: SessionMessage,
		model: Schema.Struct({ connected: Schema.Boolean }),
		name: "SignedIn",
		props: Schema.Struct({ route: AppRoute, userId: Schema.String }),
	}).make({
		init: ($) => $.set({ connected: false }).run(Connect.make()),
		update: { Connected: ($) => $.set({ connected: true }) },
		view: (h, { connected }) =>
			ToastProvider(h, {
				view: (toasts) =>
					h.div(
						connected
							&& AppRoute.match(h.props.route, {
								NotFound: () => NotFound(h),
								Note: ({ params }) => NotePage(h, { key: `note-${params.noteId}`, props: { noteId: params.noteId } }),
								Notes: () => NotesPage(h, { key: "notes" }),
							}),
						toasts.viewport(h.div.class("fixed top-auto right-4 bottom-4 left-4 m-0 z-60 flex flex-col gap-2 sm:left-auto sm:w-96")).children(
							toasts.toasts.map((toast) =>
								toasts
									.root({
										element: h.div.class(
											"bg-card border-destructive/40 text-destructive flex items-center gap-3 rounded-lg border p-3 text-sm shadow-sm",
										),
										toast,
									})
									.children(
										toasts.title({ element: h.p.class("flex-1"), toast }).children(toast.title),
										toasts.close({ element: h.button.class(buttonClass("ghost")), toast }).children("Dismiss"),
									),
							),
						),
					),
			}),
	});
	const SignedIn = Component.provide(SignedInPages, {
		key: ({ userId }) => userId,
		layer: (userId) => Layer.provideMerge(Connect.layer, session(userId)),
	});

	const App = Html.component({
		message: Message,
		model: Schema.Struct({ route: AppRoute, session: Schema.Union([Schema.Literal("checking"), Schema.NullOr(Schema.String)]) }),
		name: "App",
		props: Schema.Struct({ route: AppRoute }),
	}).make({
		head: () => [Head.titleTemplate((title) => `${title} · Notes`)],
		init: ($) => $.set({ route: $.props.route, session: "checking" as const }).run(CheckSession.make()),
		subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => Message.ChangedRoute({ route }))],
		update: {
			ChangedRoute: ($, { route }) => $.evolve({ route: () => route }),
			CheckedSession: ($, { userId }) => $.evolve({ session: userId }),
			ClickedSignOut: ($) => $.run(SignOut.make()),
			SignedIn: ($) => $.run(CheckSession.make()),
		},
		view: (h, model) => {
			if (model.session === "checking") {
				return h.p.attr("role", "status").class("p-8").children("Checking your session…");
			}
			if (model.session === null) {
				return SignIn(h, { onEmit: { SignedIn: () => Message.SignedIn() } });
			}
			return h.div(
				h.div
					.class("mx-auto flex w-full max-w-2xl justify-end px-4 pt-4 sm:px-6")
					.children(h.button.class(buttonClass("outline")).disabled(h.isRunning(SignOut)).on("click", Message.ClickedSignOut()).children("Sign out")),
				SignedIn(h, { props: { route: model.route, userId: model.session } }),
			);
		},
	});
	return { App, made };
}
