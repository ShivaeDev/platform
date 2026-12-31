import { Layer, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { servesVisitors } from "#adapters/servesVisitors.ts";
import type { AppClient } from "#ui/connect.ts";
import { Here, type Places } from "#ui/Here.ts";
import { landingNotice } from "#ui/landingNotice.ts";
import type { NoticeCorner } from "#ui/noticeCorner.ts";
import { noticeServices } from "#ui/noticeServices.ts";
import type { openedPage } from "#ui/openedPage.ts";
import { SkipLink } from "#ui/SkipLink.ts";
import { PageShown } from "#ui/shownPage.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import { VisitorEmail } from "#ui/VisitorEmail.ts";

export function visitorPages(
	ShownPage: ReturnType<typeof openedPage>,
	Corner: NoticeCorner,
	client: AppClient,
	words: UnexpectedWords,
	{ isAt, opens }: Places,
) {
	const Visitor = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Visitor",
		props: Schema.Struct({ ...PageShown.fields, visit: Schema.Int }),
	}).make({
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
		{
			props: ({ href, path, route, visit }) => ({ href, isAt, next: { href, path, route }, opens, path, route, session: null, visit }),
			provider: Here,
		},
	]);
	return Component.provide(
		Placed,
		Layer.merge(
			Layer.provideMerge(landingNotice, noticeServices(words, servesVisitors(client))),
			Layer.sync(VisitorEmail, () => ({ value: "" })),
		),
	);
}
