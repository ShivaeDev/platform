const LEFT_OUT = "details, button, svg, .kit-hidden, [aria-hidden=true], [role=status]";
const NAMED = "table, [role=table], [role=grid], [role=img], [role=slider], figure";

function saidBy(element: Element): string {
	if (element.matches("img")) {
		return ` ${element.getAttribute("alt") ?? ""} `;
	}
	if (element.matches(NAMED)) {
		return `\n${element.getAttribute("aria-label") ?? element.querySelector("caption")?.textContent ?? "Table"}\n`;
	}
	return element.matches("pre") ? "Code" : [...element.childNodes].map(linesIn).join("");
}

function linesIn(node: Node): string {
	if (node.nodeType === Node.TEXT_NODE) {
		return (node.textContent ?? "").replaceAll(/\s+/gu, " ");
	}
	if (!(node instanceof Element) || node.matches(LEFT_OUT)) {
		return "";
	}
	return getComputedStyle(node).display.startsWith("inline") ? saidBy(node) : `\n${saidBy(node)}\n`;
}

// What a message says in one breath. A table or a chart says its name, because its cells in a row mean nothing, and somebody reads those in the message.
export function wordsIn(node: Element) {
	return linesIn(node)
		.split("\n")
		.map((line) => line.replaceAll(/\s+/gu, " ").trim())
		.filter((line) => line !== "")
		.map((line) => (/[.:!?…]$/u.test(line) ? line : `${line}.`))
		.join(" ");
}
