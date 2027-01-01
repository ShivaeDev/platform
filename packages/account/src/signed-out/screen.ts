import { Effect, Schema } from "effect";
import { Command, Head, UiSchema, type View } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { SignedOutPage, type SignedOutScreen } from "#SignedOutScreen.ts";
import { focusField } from "#ways/focusField.ts";

export type SignedOutFrame<C> = (h: Html.H<never>, screen: SignedOutScreen) => C;
export type AnyFrame = SignedOutFrame<View.Content<never>>;

export function plainFrame(h: Html.H<never>, { content, title }: SignedOutScreen) {
	return h.main.class("kit-stack").children(h.h1(title), content);
}

const Shown = { page: SignedOutPage, returnTo: Schema.String, title: Schema.String };
const Told = Schema.Struct({ ...Shown, words: Schema.optional(Schema.String) });

const Message = UiSchema.TaggedEnum({ Focused: {}, Moved: {}, Opened: {}, Spoke: {} });

const contentBox = Html.ref("SignedOutContent", "div");
const focuses = HtmlCommand.focus(contentBox, () => Message.Spoke());
const focusesField = Command.make("SignedOutScreen.focusesField", {}, () => Effect.as(focusField(contentBox), Message.Focused()));

const opened = Command.make("SignedOutScreen.opened", {}, () => Effect.as(Effect.yieldNow, Message.Opened()));

// The words stand in the content and not in the frame's hands, so no look of an app can lose them. When the page says something new, the
// window's title follows, the focus goes to its first field or to the content, because the form that had it is gone, and then a screen reader hears the words, which a later move of the focus would cut off. A phone offers a mailed code only for the field with the focus.
export function signedOutScreen(frame: AnyFrame) {
	const Framed = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "SignedOutFrame",
		props: Schema.Struct(Shown),
		slots: ["content"],
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => frame(h, { ...h.props, content: h.slots.content }),
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ said: Schema.String }),
		name: "SignedOutScreen",
		props: Told,
		slots: ["content"],
	}).make({
		head: ({ props }) => [Head.title(props.title)],
		// The page before this one changed the password, and nobody has heard of that yet.
		init: ($) => ($.props.page === "ResetPasswordDone" ? $.set({ said: "" }).run(opened.make()) : { said: "" }),
		onPropsChange: ({ title }, before) => (title === before.title ? undefined : Message.Moved()),
		update: {
			Focused: ($) => $.set({ said: $.props.words ?? "" }),
			Moved: ($) => $.set({ said: "" }).run(focuses),
			Opened: ($) => $.run(focuses),
			Spoke: ($) => $.run(focusesField.make()),
		},
		view: (h, { said }) => {
			const { words, ...shown } = h.props;
			return h.div.style({ display: "contents" }).children(
				Framed(h, {
					props: shown,
					slots: {
						content: h.div
							.class("kit-stack")
							.attrs({ "aria-label": shown.title, role: "group", tabindex: "-1" })
							.style({ outline: "none" })
							.ref(contentBox)
							.children(words !== undefined && h.p.class("kit-hint").children(words), h.slots.content),
					},
				}),
				h.div.class("kit-hidden").attr("role", "status").children(said),
			);
		},
	});
}

export type SignedOutPart = ReturnType<typeof signedOutScreen>;
