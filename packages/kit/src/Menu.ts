import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { MenuBehavior, type MenuParts } from "#MenuBehavior.ts";

interface ItemWords {
	readonly destructive?: boolean | undefined;
	readonly disabled?: boolean | undefined;
	readonly icon?: typeof CheckIcon | undefined;
	readonly label: string;
}

export interface MenuAction<M> extends ItemWords {
	readonly checked?: boolean | undefined;
	readonly href?: undefined;
	readonly onPick: M;
}

export interface MenuLink extends ItemWords {
	readonly checked?: undefined;
	readonly href: string;
	readonly onPick?: undefined;
}

export interface MenuSection<M> {
	readonly heading?: string | undefined;
	readonly items: readonly (MenuAction<M> | MenuLink)[];
}

export interface MenuOptions<M, B> {
	readonly align?: "end" | "start" | undefined;
	readonly button: B;
	readonly key?: string | undefined;
	// A line stands between two sections.
	readonly sections: readonly MenuSection<M>[];
}

type Item<M> = (MenuAction<M> | MenuLink) & { readonly value: string };

function drawItem<M>(h: Html.H<M>, menu: MenuParts, item: Item<M>) {
	const { value } = item;
	const look = h.div.class("kit-menu-item", item.destructive && "kit-menu-destructive");
	if (item.href !== undefined) {
		return menu
			.linkItem({ closeOnClick: true, element: h.a.class("kit-menu-item").attr("href", item.href), value })
			.children(item.icon?.(h), item.label);
	}
	if (item.checked !== undefined) {
		return menu.checkboxItem({ element: look, value }).children(h.span.class("kit-menu-check").children(item.checked && CheckIcon(h)), item.label);
	}
	return menu.item({ element: look, value }).children(item.icon?.(h), item.label);
}

function drawSections<M>(
	h: Html.H<M>,
	menu: MenuParts,
	sections: readonly { readonly heading?: string | undefined; readonly items: readonly Item<M>[] }[],
) {
	return sections.map(({ heading, items }, index) => {
		const group = `${index}`;
		return h.div.key(group).children(
			index > 0 && menu.separator(h.div.class("kit-menu-line")),
			menu.group({ element: h.div, group }).children(
				heading !== undefined && menu.groupLabel({ element: h.div.class("kit-menu-heading"), group }).children(heading),
				items.map((item) => drawItem(h, menu, item)),
			),
		);
	});
}

export function Menu<M, B extends View.PartTarget<"button"> & View.Content<M, unknown>>(
	h: Html.H<M>,
	{ align, button, key, sections }: MenuOptions<M, B>,
) {
	const valued = sections.map(({ heading, items }, section) => ({
		heading,
		items: items.map((item, index): Item<M> => ({ ...item, value: `${section}.${index}` })),
	}));
	const all = valued.flatMap(({ items }) => items);
	return MenuBehavior(h, {
		key,
		onEmit: { Picked: ({ value }) => all.find((item) => item.value === value)?.onPick },
		props: { align, items: all.map(({ checked, disabled, label, value }) => ({ checked, disabled, label, value })) },
		view: (menu) => {
			const list = menu.back(h.div.attr("role", "presentation")).children(drawSections(h, menu, valued));
			return h.div
				.style({ display: "contents" })
				.children(
					menu.trigger({ element: button }),
					menu.positioner(h.div.class("kit-menu-place")).children(menu.popup(h.div.class("kit-menu")).children(list)),
				);
		},
	});
}
