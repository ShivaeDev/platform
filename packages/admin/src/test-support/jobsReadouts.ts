import { browserTime } from "#test/browserTime.ts";
import { BROWSER_ZONE, type JobsEngine } from "#test/jobsEngine.ts";
import type { OpenPage } from "#test/openAdminPage.tsx";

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
	return texts(container.ownerDocument.body, '[role="alert"]');
}

export function shownFigures({ container }: OpenPage, section: "Jobs health" | "Queue counts") {
	const shown = container.querySelector(`section[aria-label="${section}"]`);
	return shown === null ? `no ${section}` : { [shown.querySelector("h2")?.textContent ?? "no heading"]: fieldsIn(shown) };
}

export function shownQueues({ container }: OpenPage) {
	return texts(container, "select option");
}

export function shownRows(engine: JobsEngine) {
	const list = pageOf(engine).container.querySelector('[role="tabpanel"]');
	const headings = list === null ? [] : texts(list, "thead th");
	return [...(list?.querySelectorAll("tbody tr") ?? [])].map((row) =>
		Object.fromEntries(texts(row, "td > div").map((text, index) => [headings[index], headings[index] === "Job" ? nameOf(engine, text) : text])),
	);
}

export function shownPaging({ container }: OpenPage) {
	const [previous, next] = ["Previous", "Next"].map((name) =>
		[...container.querySelectorAll<HTMLButtonElement>('[role="tabpanel"] button')].find(({ textContent }) => textContent === name),
	);
	return `${previous?.disabled ? "" : "Previous, "}${next?.previousElementSibling?.textContent}${next?.disabled ? "" : ", Next"}`;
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
	return { ...fields, "ID": nameOf(engine, fields.ID ?? ""), ...Object.fromEntries(headed) };
}

export function pageTime(instant: string) {
	return browserTime(instant, BROWSER_ZONE);
}
