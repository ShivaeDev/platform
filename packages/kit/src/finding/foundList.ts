import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Combobox } from "effect/ui/kit";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { Heard } from "#finding/Heard.ts";
import type { Item } from "#finding/offered.ts";

type Parts = Pick<Component.Headless.Parts<typeof Combobox>, "empty" | "item" | "itemIndicator" | "list" | "mounted" | "popup" | "positioner">;

interface Found {
	readonly count: number;
	readonly elsewhere: string | undefined;
	readonly isTyped: boolean;
	readonly items: readonly Item[];
}

function choice(h: Html.H<Heard>, { item, itemIndicator }: Parts, { label, more, value }: Item) {
	const element = h.div.class("kit-search-item").on("click", ({ pointerType }) => (pointerType === "touch" ? Heard.Tapped() : undefined));
	return item({ element, value }).children(
		h.span.class("kit-list-words").children(h.span(label), more && h.span.class("kit-list-value").children(more)),
		itemIndicator({ element: h.span, value })?.children(CheckIcon(h)),
	);
}

// A finger that scrolls the list would pull down the sheet below it.
export function foundList(h: Html.H<Heard>, parts: Parts, { count, elsewhere, isTyped, items }: Found) {
	const { empty, list, mounted, popup, positioner } = parts;
	const hint = h.p.class("kit-hint").attr("role", "status");
	const why = elsewhere !== undefined && `${elsewhere} is in another row.`;
	const more = isTyped && count > items.length && `${items.length} of ${count}. Type more to find yours.`;
	return positioner(h.div.class("kit-search-place").attr("data-swipe-ignore", "")).children(
		mounted
			&& popup(h.div.class("kit-search-list")).children(
				empty(h.div.class("kit-hint")).children(why || "Nothing found"),
				list(h.div.attr("aria-label", "Choices")).children(items.map((each) => choice(h, parts, each))),
				hint.children((items.length > 0 && why) || more),
			),
	);
}
