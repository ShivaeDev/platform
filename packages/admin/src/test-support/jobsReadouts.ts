import { browserTime } from "#test/browserTime.ts";
import { BROWSER_ZONE, type JobsEngine } from "#test/jobsEngine.ts";
import type { OpenPage } from "#test/openAdminPage.ts";
import { tableCells } from "#test/tableCells.ts";

export function pageOf({ open }: JobsEngine) {
	if (open.page === undefined) {
		throw new Error("The jobs page is not open");
	}
	return open.page;
}

export function nameOf({ names }: JobsEngine, id: string) {
	return names.get(id) ?? id;
}

export function idOf({ ids }: JobsEngine, name: string) {
	const id = ids.get(name);
	if (id === undefined) {
		throw new Error(`No trait created ${name}`);
	}
	return id;
}

function texts(root: ParentNode, selector: string) {
	return [...root.querySelectorAll(selector)].map(({ textContent }) => textContent);
}

function fieldsIn(root: ParentNode) {
	return Object.fromEntries([...root.querySelectorAll("dt")].map((term) => [term.textContent, term.nextElementSibling?.textContent]));
}

export function rejection(id: number) {
	return `the worker rejected ${id}: password=<redacted>`;
}

export function shownAlerts({ container }: OpenPage) {
	// On Effect UI a notice in the corner is a dialog, and its words stand beside the button that sends it away.
	return texts(container.ownerDocument.body, '[role="alert"], [role="alertdialog"] p');
}

export const JOB_LIST = '[role="tabpanel"], section[aria-label="Job list"]';

export function shownFigures({ container }: OpenPage, section: "Jobs health" | "Queue counts") {
	const shown = container.querySelector(`section[aria-label="${section}"]`);
	return shown === null ? `no ${section}` : { [shown.querySelector("h2")?.textContent ?? "no heading"]: fieldsIn(shown) };
}

export function shownQueues({ container }: OpenPage) {
	return texts(container, "select option");
}

export function shownRows(engine: JobsEngine): readonly Readonly<Record<string, string>>[] {
	return [...pageOf(engine).container.querySelectorAll(`:is(${JOB_LIST}) tbody tr`)].map((row) => {
		const cells = tableCells(row);
		return { ...cells, Job: nameOf(engine, cells.Job ?? "") };
	});
}

export function rowOf(engine: JobsEngine, name: string) {
	const row = [...pageOf(engine).container.querySelectorAll<HTMLElement>("tbody tr")].find(({ textContent }) =>
		textContent.includes(idOf(engine, name)),
	);
	if (row === undefined) {
		throw new Error(`The list does not show ${name}`);
	}
	return { opener: row.querySelector("button")?.textContent ?? "no button", row };
}

function isOff(button: HTMLButtonElement | undefined) {
	return button?.matches("[aria-disabled=true], :disabled") ?? true;
}

export function shownPaging({ container }: OpenPage) {
	const [previous, next] = ["Previous", "Next"].map((name) =>
		[...container.querySelectorAll<HTMLButtonElement>(`:is(${JOB_LIST}) button`)].find(({ textContent }) => textContent === name),
	);
	return `${isOff(previous) ? "" : "Previous, "}${next?.closest("nav, div")?.textContent.match(/Page \d+/u)?.[0]}${isOff(next) ? "" : ", Next"}`;
}

export function shownDetail(engine: JobsEngine) {
	const detail = pageOf(engine).container.querySelector('section[aria-label$="detail"]');
	if (detail === null) {
		return "no detail";
	}
	const headed = [...detail.querySelectorAll("h3")].map((heading) => [
		heading.textContent,
		nameOf(engine, heading.nextElementSibling?.textContent ?? ""),
	]);
	const fields = fieldsIn(detail);
	return { ...fields, Job: nameOf(engine, fields.Job ?? ""), ...Object.fromEntries(headed) };
}

export function pageTime(instant: string) {
	return browserTime(instant, BROWSER_ZONE);
}
