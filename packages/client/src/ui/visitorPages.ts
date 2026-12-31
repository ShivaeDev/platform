import { Layer, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { servesVisitors } from "#adapters/servesVisitors.ts";
import type { AppClient } from "#ui/connect.ts";
import { landingNotice } from "#ui/landingNotice.ts";
import type { NoticeCorner } from "#ui/noticeCorner.ts";
import { noticeServices } from "#ui/noticeServices.ts";
import type { openedPage } from "#ui/openedPage.ts";
import { PageShown } from "#ui/shownPage.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import { VisitorEmail } from "#ui/VisitorEmail.ts";

export function visitorPages(ShownPage: ReturnType<typeof openedPage>, Corner: NoticeCorner, client: AppClient, words: UnexpectedWords) {
	const Visitor = Html.component({ message: Schema.Never, model: Schema.Null, name: "Visitor", props: PageShown }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => h.div.attr("style", "display:contents").children(ShownPage(h, { props: h.props }), Corner(h, {})),
	});
	return Component.provide(
		Visitor,
		Layer.merge(
			Layer.provideMerge(landingNotice, noticeServices(words, servesVisitors(client))),
			Layer.sync(VisitorEmail, () => ({ value: "" })),
		),
	);
}
