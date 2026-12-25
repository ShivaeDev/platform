const hidden = { clipPath: "inset(50%)", height: "1px", overflow: "hidden", position: "absolute", whiteSpace: "nowrap", width: "1px" };

// A screen reader reads what changes in this element, and nothing of one that appears together with its words, so it is there before the first move.
// It has no role, or an app that looks for its own status line would find this one.
export function pageAnnouncer(): HTMLElement {
	const element = document.createElement("div");
	element.setAttribute("aria-live", "polite");
	element.dataset.openedPage = "";
	Object.assign(element.style, hidden);
	document.body.append(element);
	return element;
}
