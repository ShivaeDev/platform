import { Effect, Schema } from "effect";
import { Command, Component, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ButtonLink } from "@shivaedev/kit/ButtonLink.ts";
import { pageAddress } from "#pageAddress.ts";

const Message = UiSchema.TaggedEnum({ ClickedLink: {}, CompletedFollow: {} });

// What belongs to the page that is left. Everything else goes along, such as the program that a person signs in for.
const LEFT_BEHIND = ["done", "error", "token"];

class Follow extends Command.Service<Follow>()("@shivaedev/account/Follow", {
	args: { path: Schema.String },
	success: Message,
}) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const router = yield* Router.Router;
			return Effect.fnUntraced(function* ({ path }) {
				const asked = new URLSearchParams(pageAddress().search);
				for (const own of LEFT_BEHIND) {
					asked.delete(own);
				}
				yield* router.navigate(asked.size === 0 ? path : `${path}?${asked}`);
				return Message.CompletedFollow();
			});
		}),
	);
}

// Leads to another of the signed-out pages. A form takes the address that somebody typed along by itself.
export const PageLink = Html.component({
	message: Message,
	model: Schema.Null,
	name: "PageLink",
	props: Schema.Struct({
		label: Schema.String,
		path: Schema.String,
		place: Schema.optional(Schema.Literals(["end", "main"])),
	}),
})
	.make({
		init: () => null,
		update: { ClickedLink: ($) => $.run(Follow.make({ path: $.props.path })), CompletedFollow: ($) => $.model },
		view: (h) => {
			const { label, path, place } = h.props;
			return ButtonLink(h, { variant: place === "main" ? "default" : "link" })
				.style(place === "end" ? { alignSelf: "end", marginBlock: "-0.75rem", paddingInline: "0" } : {})
				.attr("href", path)
				.on("click", Message.ClickedLink(), { preventDefault: true })
				.children(label);
		},
	})
	.pipe(Component.provide(Follow.layer));
