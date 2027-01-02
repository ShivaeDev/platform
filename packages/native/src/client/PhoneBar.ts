import type { PhoneTab } from "#client/phoneTab.ts";

export interface PhoneBar {
	readonly onSelect: (id: string) => void;
	readonly selected: string;
	readonly tabs: () => readonly PhoneTab[];
}
