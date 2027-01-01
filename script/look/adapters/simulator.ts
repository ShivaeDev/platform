import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import process from "node:process";
import { setTimeout as pause } from "node:timers/promises";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import type { Driver } from "./Driver.ts";
import { labelled, middleOf, named, picked, ready, state } from "./readouts.ts";

const TYPES: Readonly<Record<string, string>> = { ".css": "text/css", ".html": "text/html", ".js": "text/javascript" };
const SETTLES = 1200;
const LISTENS = `<script>for (const type of ["pointerdown", "pointerup", "mousemove", "mousedown", "focusin", "focusout", "scroll", "click"]) addEventListener(type, (event) => {
	const at = event.target; document.documentElement.dataset.landed = (document.documentElement.dataset.landed ?? "") + "|" + [type, Math.round(event.timeStamp), Math.round(event.clientX), Math.round(event.clientY), at.tagName ?? "document", String(at.textContent).slice(0, 12), Math.round(scrollY), document.documentElement.scrollHeight, innerHeight].join(" ") }, true);
	(async () => { for (;;) { if (!document.hidden) try { const asked = await (await fetch("/ask")).json(); if (asked !== null) {
	let value; try { value = (0, eval)(asked.code) } catch (error) { value = { broke: String(error) } }
	await fetch("/told", { method: "POST", body: JSON.stringify({ id: asked.id, value: value ?? null }) }) } } catch {}
	await new Promise((resolve) => setTimeout(resolve, 100)) } })()</script>`;

// Safari on a simulated iPhone as a person has it. Under its own driver a finger selects words, so the Mac's mouse taps, and the page itself
// answers what stands on it.
export async function simulator(phone: string, folder: string, pages: string) {
	let asks: { readonly code: string; readonly id: number } | null = null;
	let count = 0;
	const waiting = new Map<number, (value: never) => void>();
	const server = createServer((request, response) => {
		const { pathname } = new URL(request.url ?? "/", "http://localhost");
		if (pathname === "/ask") {
			response.end(JSON.stringify(asks));
			return;
		}
		if (pathname === "/told") {
			const parts: Buffer[] = [];
			request.on("data", (part) => parts.push(part));
			request.on("end", () => {
				const { id, value } = JSON.parse(Buffer.concat(parts).toString());
				if (asks?.id === id) {
					asks = null;
				}
				waiting.get(id)?.(value);
				response.end();
			});
			return;
		}
		readFile(join(pages, pathname)).then(
			(file) => {
				response.writeHead(200, { "cache-control": "no-store", "content-type": TYPES[extname(pathname)] ?? "application/octet-stream" });
				response.end(extname(pathname) === ".html" ? `${file}${LISTENS}` : file);
			},
			() => response.writeHead(404).end(),
		);
	});
	await new Promise<void>((resolve) => {
		server.listen(4299, resolve);
	});

	function asked<A>(code: string): Promise<A> {
		count += 1;
		const id = count;
		asks = { code, id };
		return Promise.race([
			new Promise<A>((resolve) => {
				waiting.set(id, resolve);
			}),
			pause(60_000).then(() => {
				throw new Error(`The page did not answer ${code.slice(0, 60)}`);
			}),
		]);
	}
	function run<A, B extends readonly unknown[]>(script: (...args: B) => A, ...args: B) {
		return asked<A>(`(${script.toString()})(...${JSON.stringify(args)})`);
	}
	async function hand(...moves: readonly (readonly [string, number, number])[]) {
		await runCommand("bash", [join(import.meta.dirname, "../tap.sh"), ...moves.flat().map(String)]).pipe(
			Effect.provide(NodeServices.layer),
			Effect.runPromise,
		);
		await pause(SETTLES);
	}
	async function press(find: string, words: string) {
		const middle = await asked<readonly [number, number] | null>(
			`(() => { const found = ${find}; return found ? (${middleOf.toString()})(found) : null })()`,
		);
		if (middle === null) {
			throw new Error(`Nothing to press: ${words}`);
		}
		await hand(["c", ...middle]);
	}
	const at: Driver = {
		drag: async ([x, y], [toX, toY]) => {
			const steps = Array.from({ length: 10 }, (_, step) => ["dm", x + ((toX - x) * (step + 1)) / 10, y + ((toY - y) * (step + 1)) / 10] as const);
			await hand(["dd", x, y], ...steps, ["du", toX, toY]);
		},
		fill: async (words, value) => {
			await asked(`(() => { const each = (${labelled.toString()})(${JSON.stringify(words)}); if (!each) throw new Error("No field");
				if (each.tagName === "SELECT") each.selectedIndex = [...each.options].findIndex((option) => option.text === ${JSON.stringify(value)});
				else Object.getOwnPropertyDescriptor(Object.getPrototypeOf(each), "value").set.call(each, ${JSON.stringify(value)});
				each.dispatchEvent(new Event("input", { bubbles: true })); each.dispatchEvent(new Event("change", { bubbles: true })) })()`);
			await pause(200);
		},
		heard: () => Promise.resolve([]),
		key: () => Promise.resolve(),
		note: async (what, extra) => {
			process.stdout.write(`${what}: ${JSON.stringify(await run(state))} ${extra === undefined ? "" : JSON.stringify(extra)}\n`);
		},
		open: async (address) => {
			count += 1;
			const [file = "", hash] = address.split("#");
			const url = `http://localhost:4299/${file}${file.includes("?") ? "&" : "?"}at${count}${hash === undefined ? "" : `#${hash}`}`;
			await runCommand("xcrun", ["simctl", "openurl", phone, url]).pipe(Effect.provide(NodeServices.layer), Effect.runPromise);
			await pause(1500);
			for (let tries = 0; tries < 40 && !(await run(ready)); tries += 1) {
				await pause(250);
			}
			await pause(SETTLES);
		},
		phone: true,
		press: (words, place = 0) => press(`(${named.toString()})(${JSON.stringify([words, place])})`, words),
		pressAt: (selector) => press(`(${picked.toString()})(${JSON.stringify(selector)})`, selector),
		read: (readout) => run(readout),
		shot: async (name) => {
			await pause(600);
			await runCommand("xcrun", ["simctl", "io", phone, "screenshot", join(folder, `${name}-phone.png`)]).pipe(
				Effect.provide(NodeServices.layer),
				Effect.runPromise,
			);
		},
	};
	await runCommand("xcrun", ["simctl", "launch", phone, "com.apple.mobilesafari"]).pipe(Effect.provide(NodeServices.layer), Effect.runPromise);
	await pause(15_000);
	await at.shot("start").catch(() => undefined);
	// The first page comes with a hint of Safari over it, and a tap sends it away.
	await at.open("page.html").catch(async (error) => {
		await at.shot("failed");
		throw error;
	});
	await hand(["c", 200, 300]);
	await hand(["c", 380, 690]);
	await at.open("page.html");
	await hand(["c", 364, 558]);
	await at.shot("hint");
	return { at, close: () => Promise.resolve(server.close()), forget: () => Promise.resolve(), version: `iPhone simulator ${phone}` };
}
