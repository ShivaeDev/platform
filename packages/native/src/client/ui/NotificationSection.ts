import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { RunningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { keepsPlace } from "@shivaedev/kit/keepsPlace.ts";
import { List } from "@shivaedev/kit/List.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import type { Kind } from "@shivaedev/push/Kind.ts";
import { type Below as BelowKinds, newsRows } from "#client/ui/newsRows.ts";
import { permissionRow } from "#client/ui/permissionRow.ts";
import { type NeedsPhone, PhoneNewsNow } from "#client/ui/phoneNews.ts";

const ReadingNews = queryView({
	name: "ReadingNews",
	queries: ({ phones }: { readonly phones: ContractClient<typeof Phones> }) => ({ news: phones.news.query() }),
	view: () => false,
});

const Section = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "NotificationSection",
	reads: { app: RunningApp, phone: PhoneNewsNow },
}).make({
	init: () => null,
	parts: ({ reads }) => ({ phone: reads.phone, phones: reads.app?.client.clientFor(Phones) }),
	update: ($) => $.model,
});

type Below<M> = Partial<Readonly<Record<Kind, View.Content<M, unknown>>>>;

// Beside a kind that is right, the compiler lets a misspelled one pass a type parameter, and what stands below it would never show.
type OnlyKinds<TBelow> = { readonly [K in keyof TBelow]: K extends Kind ? TBelow[K] : `definePush names no kind ${K & string}` };

// Turns notifications on, and then has a row for each kind of news that the app named in definePush. What stands `below` a kind is there for
// as long as that kind arrives on this phone, such as its time. On the web it shows nothing.
export function NotificationSection<M, const TBelow extends Below<M> = Record<never, never>>(
	h: Html.H<M>,
	options?: { readonly below: OnlyKinds<TBelow> & TBelow },
): View.Content<M, NeedsPhone | SendCommand | View.Requirements<TBelow[keyof TBelow]>>;
export function NotificationSection<M>(h: Html.H<M>, { below = {} }: { readonly below?: BelowKinds<M> } = {}) {
	return Section(h, {
		view: ({ phone, phones }) => {
			if (phone === undefined || phones === undefined) {
				return keepsPlace(h);
			}
			const { kinds, status } = phone;
			const told = kinds === undefined ? [ReadingNews(h, { props: { phones } })] : newsRows(h, phone, kinds, below);
			return keepsPlace(h).children(List(h, "Notifications").children(...(status === "on" ? told : [permissionRow(h, phone, status)])));
		},
	});
}
