import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import type { Driver } from "./Driver.ts";
import { playwright } from "./playwright.ts";
import { landed } from "./readouts.ts";
import { servePages } from "./servePages.ts";
import { simulator } from "./simulator.ts";

function calendar() {
	const box = document.querySelector(".kit-calendar");
	const save = [...document.querySelectorAll("button")].find((each) => each.textContent.startsWith("Reserve"));
	return [
		`high ${Math.round(box?.getBoundingClientRect().height ?? 0)}`,
		`save at ${Math.round((save?.getBoundingClientRect().y ?? 0) + window.scrollY)}`,
		box?.querySelector(".kit-calendar-month")?.textContent,
		box?.querySelector("[role=status]")?.textContent,
		`picked ${box?.querySelectorAll("td[aria-selected=true]").length}`,
		`wide ${document.documentElement.scrollWidth - window.innerWidth}`,
		`zoom ${window.visualViewport?.scale}`,
		`selected "${document.getSelection()?.toString()}"`,
	].join(" | ");
}

// Whether a tap reaches the page at all, before any day is picked and after it.
async function taps(at: Driver) {
	for (const words of ["Next month", "Next month", "Previous month", "Previous month", "Tuesday, January 12, 2027", "Next month", "Previous month"]) {
		await at.press(words);
		await at.note(words, [await at.read(calendar), await at.read(landed)]);
	}
}

async function reserves(at: Driver) {
	await at.open("page.html");
	await at.note("opened", await at.read(calendar));
	await at.shot("opened");
	for (const day of ["Tuesday, January 12, 2027", "Friday, January 22, 2027", "Monday, January 25, 2027", "Tuesday, January 19, 2027"]) {
		await at.press(day);
		await at.shot(day.slice(0, 3));
		await at.note(day, await at.read(calendar));
	}
	await at.shot("picked");
	if (!at.phone) {
		await at.press("Wednesday, January 27, 2027");
		for (const key of ["ArrowLeft", "ArrowLeft", "Enter"] as const) {
			await at.key(key);
			await at.note(key, await at.read(calendar));
		}
	}
	const turns = ["Next month", "Next month", "Next month", "Next month"];
	for (const words of [...turns, "Thursday, May 20, 2027", "Sunday, May 23, 2027", "Previous month", "Reserve"]) {
		await at.press(words);
		await at.note(words, await at.read(calendar));
	}
	await at.shot("reserved");
}

const [, , name = "chromium", iphone = ""] = process.argv;
const home = join(import.meta.dirname, "../../../.ci/look");
const folder = join(home, "shots");
await mkdir(folder, { recursive: true });
if (iphone === "") {
	const pages = await servePages(join(home, "pages"));
	const { close, page, version } = await playwright(name, folder, pages.url);
	process.stdout.write(`${name} ${version}\n`);
	for (const phone of [true, false]) {
		const tab = await page(`${name}-${phone ? "phone" : "desk"}`, phone, (line) => process.stdout.write(`${line}\n`), {});
		await reserves(tab.driver);
		await tab.close();
	}
	await close();
	pages.close();
} else {
	const { at, close } = await simulator(iphone, folder, join(home, "pages"));
	await at.open("page.html");
	await taps(at).catch((error: unknown) => process.stdout.write(`STOPPED ${String(error)}\n`));
	await reserves(at).catch(async (error: unknown) => {
		process.stdout.write(`STOPPED ${String(error)} ${await at.read(calendar)}\n`);
		await at.shot("stopped");
	});
	await close();
}
process.exit(0);
