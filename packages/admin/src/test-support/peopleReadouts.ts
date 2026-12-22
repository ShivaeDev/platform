import type { OpenPage } from "#test/openPeoplePage.tsx";

export function rowOf({ container }: OpenPage, name: string) {
	const row = [...container.querySelectorAll<HTMLElement>("tbody tr, li")].find(
		(candidate) => candidate.querySelector("td > div > span, p")?.textContent === name,
	);
	if (row === undefined) {
		throw new Error(`${name} is not shown`);
	}
	return row;
}

function roleIn(row: HTMLElement) {
	return row.querySelector("select")?.selectedOptions[0]?.textContent ?? row.querySelectorAll("td > div")[2]?.textContent;
}

function controlsIn(row: HTMLElement) {
	return [...row.querySelectorAll<HTMLButtonElement | HTMLSelectElement>("button, select")].map(
		(control) => `${control.getAttribute("aria-label")}${control.disabled ? " (disabled)" : ""}`,
	);
}

export function shownNames({ container }: OpenPage) {
	return [...container.querySelectorAll("tbody tr td:first-child > div > span:first-child, li p:first-child")].map(({ textContent }) => textContent);
}

export function shownRoles({ container }: OpenPage) {
	return Object.fromEntries(
		[...container.querySelectorAll<HTMLElement>("tbody tr")].map((row) => [row.querySelector("td > div > span")?.textContent, roleIn(row)]),
	);
}

export function shownPerson(page: OpenPage, name: string) {
	const row = rowOf(page, name);
	const time = row.querySelector("time");
	return {
		controls: controlsIn(row),
		email: row.querySelectorAll("td > div")[1]?.textContent,
		role: roleIn(row),
		signedUp: { text: time?.textContent, value: time?.dateTime },
		username: row.querySelector("td > div > span:nth-child(2)")?.textContent ?? "no username",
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
	return container.querySelector('[role="alert"]')?.textContent ?? "no alert";
}

export function questionOn({ container }: OpenPage) {
	const question = container.querySelector("fieldset");
	if (question === null) {
		return "no question";
	}
	return `${question.querySelector("p")?.textContent}${question === document.activeElement ? "" : " (not focused)"}`;
}
