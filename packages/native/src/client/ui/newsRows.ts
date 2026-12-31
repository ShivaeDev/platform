import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { contents } from "@shivaedev/kit/contents.ts";
import { newsRow } from "#client/ui/newsRow.ts";
import { settingsRow } from "#client/ui/permissionRow.ts";
import type { News, PhoneNews } from "#client/ui/phoneNews.ts";

export type Below<M> = Readonly<Record<string, View.Content<M>>>;

// Android's own settings turn a kind off. The app has a switch for one that it starts without, for one that somebody chose here, and for
// one that has something below it.
function isLeftToPhone<M>({ opensSettings, platform }: PhoneNews, { chosen, kind, wanted }: News, below: Below<M>) {
	return platform === "android" && opensSettings && wanted && !chosen && below[kind] === undefined;
}

// "08:00, every day" does not say of what, and only the eye sees which kind it stands below. Two kinds may have the same component below them.
const Belongs = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "BelowKind",
	props: Schema.Struct({ label: Schema.String }),
	slots: ["below"],
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.div.class("kit-list-below").attrs({ "aria-label": h.props.label, role: "group" }).children(h.slots.below),
});

export function newsRows<M>(h: Html.H<M>, phone: PhoneNews, kinds: readonly News[], below: Below<M>) {
	const leftToPhone = kinds.filter((news) => isLeftToPhone(phone, news, below));
	const shown = kinds.filter((news) => !leftToPhone.includes(news));
	return [
		...shown.map((news) =>
			contents(h)
				.key(news.kind)
				.children(
					newsRow(h, phone.platform, news),
					news.wanted && news.kind in below && Belongs(h, { key: news.kind, props: { label: news.label }, slots: { below: below[news.kind] } }),
				),
		),
		phone.opensSettings
			&& settingsRow(h, leftToPhone.length > 0 ? "Choose in the phone’s settings" : "More in the phone’s settings", leftToPhone).key("settings"),
	];
}
