import type { PhoneBar } from "#client/phoneBar.ts";
import { type PhoneTab, svgOf } from "#client/phoneTab.ts";

const BESIDE = "svg, .kit-badge, .kit-hidden";

function wordsOf(element: Element) {
	const words = document.importNode(element, true);
	for (const each of words.querySelectorAll(BESIDE)) {
		each.remove();
	}
	return words.textContent.trim();
}

function badgeOf(tab: Element): Pick<PhoneTab, "badge" | "marked"> {
	const badge = tab.querySelector(".kit-badge");
	if (badge === null) {
		return {};
	}
	return badge.matches("[data-variant=dot]") ? { marked: true } : { badge: badge.textContent };
}

function idOf(tab: Element) {
	return tab.getAttribute("href") ?? tab.getAttribute("aria-label") ?? wordsOf(tab);
}

function isShown(bar: Element) {
	for (let each: Element | null = bar; each !== null; each = each.parentElement) {
		if (window.getComputedStyle(each).display === "none") {
			return false;
		}
	}
	return true;
}

// The `TabBar` of kit that stands on the page, as the phone draws it. A tap presses the page's own link or button.
export function pageBar() {
	let last: string | undefined;
	return (): PhoneBar | undefined => {
		const bar = [...document.querySelectorAll(".kit-tab-bar")].filter(isShown).at(-1);
		const tabs = [...(bar?.querySelectorAll<HTMLElement>("a[href], button") ?? [])].filter((each) => each.closest('[role$="dialog"]') === null);
		const [first] = tabs;
		if (first === undefined) {
			return undefined;
		}
		// A page that belongs to no tab keeps the one that the person came from.
		const current =
			tabs.find((each) => each.matches("[aria-current]:not([aria-current=false])")) ?? tabs.find((each) => idOf(each) === last) ?? first;
		last = idOf(current);
		return {
			onSelect: (id) => tabs.find((each) => idOf(each) === id)?.click(),
			selected: last,
			tabs: () => tabs.map((tab) => ({ id: idOf(tab), title: wordsOf(tab), ...svgOf(tab), ...badgeOf(tab) })),
		};
	};
}
