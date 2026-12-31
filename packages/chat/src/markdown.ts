import { type Html, Markdown, MarkdownParser } from "effect/ui/html";
import { piecesOf } from "#text/piecesOf.ts";
import { siteOf } from "#text/siteOf.ts";

function piece<M>(h: Html.H<M>, text: string) {
	return h.div.class("chat-text").children(
		Markdown.viewBlocks(h, MarkdownParser.parseMarkdownLenient(text, { islands: {} }).document, {
			views: {
				Image: (own, { alt }) => own.span(alt),
				Link: (own, link, content) => {
					const site = siteOf(link);
					return own.a
						.attrs({ href: link.url, rel: "noopener noreferrer", target: "_blank" })
						.children(content, site !== undefined && own.span.class("chat-site").children(` (${site})`));
				},
				Table: (own, _table, head, rows) =>
					own.div.class("chat-wide").children(own.table.children(own.thead.children(head), own.tbody.children(rows))),
			},
		}),
	);
}

// What a model wrote. It shows no picture, because the address of one can carry what somebody said to a stranger's server.
export function markdown<M>(h: Html.H<M>, text: string) {
	return h.div.class("chat-written").children(piecesOf(text).map((each) => h.lazy(piece, each)));
}
