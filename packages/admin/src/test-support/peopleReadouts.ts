import type { OpenPage } from "#test/openAdminPage.ts";
import { tableCells } from "#test/tableCells.ts";

export function rowOf({ container }: OpenPage, name: string) {
	const row = [...container.querySelectorAll<HTMLElement>("tbody tr, li")].find(
		(candidate) => candidate.querySelector(":is(th, td) a, p")?.textContent === name,
	);
	if (row === undefined) {
		throw new Error(`${name} is not shown`);
	}
	return row;
}

function roleIn(row: HTMLElement) {
	return tableCells(row).Role;
}

export function controlsOn({ container }: OpenPage) {
	return [...container.querySelectorAll<HTMLButtonElement | HTMLSelectElement>("main button, main select")].map(
		(control) =>
			`${control.getAttribute("aria-label") ?? (control instanceof HTMLSelectElement ? control.labels[0]?.textContent : undefined)}${control.disabled ? " (disabled)" : ""}`,
	);
}

export function shownNames({ container }: OpenPage) {
	return [...container.querySelectorAll("tbody tr > :first-child a, main li p:first-child")].map(({ textContent }) => textContent);
}

export function shownRoles({ container }: OpenPage) {
	return Object.fromEntries(
		[...container.querySelectorAll<HTMLElement>("tbody tr")].map((row) => [row.querySelector("a")?.textContent, roleIn(row)]),
	);
}

export function shownPerson(page: OpenPage, name: string) {
	const row = rowOf(page, name);
	const time = row.querySelector("time");
	return {
		email: row.querySelector("a + :is(small, span)")?.textContent,
		role: roleIn(row),
		signedUp: { text: time?.textContent, value: time?.dateTime },
		username: row.querySelector("a + :is(small, span) + :is(small, span)")?.textContent ?? "no username",
	};
}

export function shownSession(page: OpenPage, name: string) {
	const row = rowOf(page, name);
	return {
		email: row.querySelectorAll("p")[1]?.textContent,
		mark: row.querySelectorAll("p")[2]?.textContent ?? "not marked",
		times: [...row.querySelectorAll("time")].map((time) => ({ text: time.textContent, value: time.dateTime })),
	};
}

export function alertOn({ container }: OpenPage) {
	return (
		[...container.querySelectorAll('[role="alert"], [aria-label="Notifications"] [role="alertdialog"] p')]
			.map(({ textContent }) => textContent)
			.toSorted((one, other) => one.localeCompare(other))
			.join(" ") || "no alert"
	);
}

export function focusedOn({ container }: OpenPage) {
	const focused = document.activeElement;
	return container.contains(focused) ? focused?.getAttribute("aria-label") : "nothing";
}

export function questionOn({ container }: OpenPage) {
	const question = container.querySelector("fieldset, .kit-question [role=alertdialog]:not([data-closed])");
	if (question === null) {
		return "no question";
	}
	const words = [...question.querySelectorAll("h1, h2, p")].map(({ textContent }) => textContent).join(" ");
	return `${words}${question.contains(document.activeElement) ? "" : " (not focused)"}`;
}
