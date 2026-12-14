import { createElement, type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { phoneDrawsBar, removeBar, showBar, watchPhoneBar } from "#client/phoneBar.ts";
import { phoneTab, type Tab } from "#client/phoneTab.ts";

export interface TabBarProps<TId extends string> {
	// The page's own tabs, which show wherever the phone draws none.
	readonly children: ReactNode;
	readonly onSelect: (id: TId) => void;
	readonly selected: NoInfer<TId>;
	readonly tabs: readonly Tab<TId>[];
}

export function TabBar<TId extends string>({ children, onSelect, selected, tabs }: TabBarProps<TId>): ReactNode {
	const onPhone = useSyncExternalStore(watchPhoneBar, phoneDrawsBar, () => false);
	const iconsRef = useRef<HTMLSpanElement>(null);

	useLayoutEffect(() => {
		if (!onPhone) {
			return;
		}
		showBar(iconsRef, {
			onSelect: (id) => {
				const tab = tabs.find((each) => each.id === id);
				if (tab !== undefined) {
					onSelect(tab.id);
				}
			},
			selected,
			// Read for each drawing, because an icon may render later than its tab.
			tabs: () => tabs.map((tab, index) => phoneTab(tab, iconsRef.current?.children[index])),
		});
	}, [onPhone, onSelect, selected, tabs]);
	useLayoutEffect(() => (onPhone ? () => removeBar(iconsRef) : undefined), [onPhone]);

	if (!onPhone) {
		return children;
	}
	return createElement(
		"span",
		{ hidden: true, ref: iconsRef },
		tabs.map(({ icon, id }) => createElement("span", { key: id }, icon)),
	);
}
