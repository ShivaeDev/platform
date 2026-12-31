import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Tabs as HeadlessTabs } from "effect/ui/kit";

export interface Tab<V, C> {
	readonly children: () => C;
	readonly label: string;
	readonly value: V;
}

export interface TabsOptions<M, V, C> {
	readonly key?: string | undefined;
	readonly label: string;
	readonly onSelect: (value: V) => M;
	readonly tabs: readonly Tab<V, C>[];
	readonly value: V;
}

export function Tabs<M, const V extends string, const C extends View.Children<M>>(
	h: Html.H<M>,
	{ key, label, onSelect, tabs, value }: TabsOptions<M, V, C>,
) {
	return HeadlessTabs(h, {
		key,
		onEmit: {
			Selected: (selected) => {
				const tab = tabs.find((each) => each.value === selected.value);
				return tab === undefined ? undefined : onSelect(tab.value);
			},
		},
		props: { activateOnFocus: true, tabs: tabs.map((tab) => ({ value: tab.value })), value },
		view: (parts) =>
			parts.root(h.div.class("kit-tabs")).children(
				parts
					.list(h.div.class("kit-tab-list").attr("aria-label", label))
					.children(tabs.map((tab) => parts.tab({ element: h.button.class("kit-tab").key(tab.value), value: tab.value }).children(tab.label))),
				tabs.map((tab) => parts.panel({ element: h.div.class("kit-tab-panel").key(tab.value), value: tab.value })?.children(...tab.children())),
			),
	});
}
