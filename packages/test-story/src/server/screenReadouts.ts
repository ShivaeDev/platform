import { computeAccessibleDescription } from "dom-accessibility-api";
import { screenElements } from "#server/adapters/screenElements.ts";
import { optionWords } from "#server/optionWords.ts";
import { accessibility, fieldErrorElements } from "#server/screenAccessibility.ts";
import type { ScreenFieldTarget, ScreenTarget } from "#server/screenDriver.ts";
import { screenStyles } from "#server/screenStyles.ts";
import { targetName } from "#server/targetName.ts";

export function screenReadouts(currentRoot: () => HTMLElement, tell: (line: string) => void, dialogs = true) {
	const elements = screenElements(currentRoot, dialogs);
	return {
		accessible: (selector: string | Element) => {
			if (typeof selector !== "string") {
				return accessibility(selector);
			}
			const element = elements.element(selector);
			const accessible = accessibility(element);
			tell(`read the accessibility of ${selector}: ${JSON.stringify(accessible)}`);
			return accessible;
		},
		fieldError: (selector: ScreenFieldTarget) => {
			const field = elements.element(selector);
			const messages = fieldErrorElements(field);
			const error = messages.length === 0 ? computeAccessibleDescription(field) : messages.map(elements.text).join(" ");
			tell(`read the error on ${targetName(selector)}: ${JSON.stringify(error)}`);
			return error;
		},
		labelledText: (label: string | RegExp) => {
			const text = elements.text(elements.labelled(label));
			tell(`read the text labelled ${String(label)}: ${JSON.stringify(text)}`);
			return text;
		},
		selection: (selector: ScreenFieldTarget) => {
			const field = elements.selectField(selector);
			const selection = {
				options: [...field.options].map((option) => ({ label: optionWords(option), value: option.value })),
				value: field.value,
			};
			tell(`read the selection in ${targetName(selector)}: ${JSON.stringify(selection)}`);
			return selection;
		},
		table: (label: string | RegExp) => {
			const target = { name: label, role: "table" };
			const table = elements.table(target);
			const { isRendered } = screenStyles();
			const rows = [...table.rows].filter(isRendered).map((row) => [...row.cells].filter(isRendered).map(elements.text));
			tell(`read ${targetName(target)}: ${JSON.stringify(rows)}`);
			return rows;
		},
		text: (selector?: ScreenTarget) => {
			const text = elements.text(selector === undefined ? elements.rendered(currentRoot(), "root") : elements.element(selector));
			tell(`read ${selector === undefined ? "the screen" : targetName(selector)}: ${JSON.stringify(text)}`);
			return text;
		},
		value: (selector: ScreenFieldTarget) => {
			const value = elements.input(selector).value;
			tell(`read the value in ${targetName(selector)}: ${JSON.stringify(value)}`);
			return value;
		},
	};
}
