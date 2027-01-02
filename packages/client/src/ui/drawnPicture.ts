import { Cause, Effect, Schema } from "effect";
import type { View } from "effect/ui";
import { Html, HtmlServer } from "effect/ui/html";
import { elementsOf } from "#markup.ts";

export interface PictureWords {
	readonly description?: string | undefined;
	readonly title: string;
}

export type SharePicture = (h: Html.H<never>, words: PictureWords) => View.Content<never>;

// The build asks for the picture of one page after the other, each with the words that it says.
export function drawnPicture(picture: SharePicture) {
	const Picture = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "SharePicture",
		props: Schema.Struct({ description: Schema.UndefinedOr(Schema.String), title: Schema.String }),
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => h.div.attr("style", "display:flex;width:100%;height:100%").children(picture(h, h.props)),
	});
	return ({ description, title }: PictureWords) =>
		Effect.flatMap(HtmlServer.renderToHtml(Picture, { description, title }), ({ failures: [failure], html }) =>
			failure === undefined ? Effect.succeed(elementsOf(html)[0]) : Effect.fail(Cause.squash(failure.cause)),
		);
}
