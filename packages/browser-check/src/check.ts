import { Console, DateTime, Effect, FileSystem, Option, Schedule } from "effect";
import { Browser, type BrowserSession } from "#Browser.ts";
import { BrowserCheckError } from "#BrowserCheckError.ts";
import type { BrowserPage } from "#BrowserPage.ts";
import { earlierRun, TAKEN_AT } from "#earlierRun.ts";
import type { Look, Size } from "#Look.ts";
import { pictureName } from "#pictureName.ts";

export interface CheckOptions {
	readonly against: Option.Option<string>;
	readonly pages: readonly string[];
	readonly password: string;
	readonly people: readonly string[];
	readonly size: Option.Option<string>;
	readonly text: readonly string[];
	readonly theme: Look["theme"];
	readonly url: string;
}

const WHILE_THE_APP_STARTS = { schedule: Schedule.spaced("250 millis"), times: 32 };

const FOLDER = ".browser-check";

const PHONE: Size = { height: 844, name: "phone", width: 390 };
const COMPUTER: Size = { height: 900, name: "computer", width: 1440 };

function httpUrl(value: string, flag: string, base?: URL) {
	function invalid() {
		return new BrowserCheckError({
			message: `Invalid ${flag}: expected ${base === undefined ? "an absolute HTTP(S) URL" : "an HTTP(S) URL or page path"}.`,
		});
	}
	return Effect.gen(function* () {
		const url = yield* Effect.try({ catch: invalid, try: () => new URL(value, base) });
		if (url.protocol !== "http:" && url.protocol !== "https:") {
			return yield* invalid();
		}
		return url;
	});
}

function sizesOf(size: Option.Option<string>) {
	return Option.match(size, {
		onNone: () => Effect.succeed([PHONE, COMPUTER]),
		onSome: (name) => {
			const { height, width } = /^(?<width>\d+)x(?<height>\d+)$/u.exec(name)?.groups ?? {};
			return width === undefined || height === undefined
				? Effect.fail(new BrowserCheckError({ message: "Invalid --size: expected a width and a height, such as 1920x700." }))
				: Effect.succeed([{ height: Number(height), name, width: Number(width) }]);
		},
	});
}

const picturesOf = Effect.fn("BrowserCheck.picturesOf")(function* (page: BrowserPage, size: Size) {
	// Whoever names a size wants to see what fits into that window.
	const named = size !== PHONE && size !== COMPUTER;
	const first = { part: "", png: yield* named ? page.window : page.wholePage };
	// Only a scrolled page shows what slides behind a phone's clock.
	if (size !== COMPUTER && (yield* page.scrollToEnd)) {
		return [first, { part: "-scrolled", png: yield* page.window }];
	}
	return [first];
});

const compared = Effect.fn("BrowserCheck.compared")(function* (
	session: BrowserSession,
	earlier: ReadonlyMap<string, Uint8Array>,
	name: string,
	png: Uint8Array,
) {
	const before = earlier.get(`${name}.png`);
	if (before === undefined) {
		return "has no earlier picture";
	}
	const { picture, share } = yield* session.compare(before, png);
	if (share === 0) {
		return "is the same";
	}
	const fs = yield* FileSystem.FileSystem;
	const file = `${FOLDER}/${name}-difference.png`;
	yield* fs.writeFile(file, picture);
	return `differs in ${Number((share * 100).toPrecision(2))}% (${file})`;
});

function tellErrors(page: BrowserPage, where: string) {
	return Effect.flatMap(page.uncaughtErrors, (messages) =>
		Effect.forEach(messages, (message) => Console.log(`browser-check: ${where} threw: ${message}`), { discard: true }),
	);
}

export const check = Effect.fn("BrowserCheck.check")(function* (options: CheckOptions) {
	const fs = yield* FileSystem.FileSystem;
	const earlier = yield* Effect.transposeOption(Option.map(options.against, earlierRun));
	const base = yield* httpUrl(options.url, "--url");
	const urls = yield* Effect.forEach(options.pages, (path) => httpUrl(path, "--page", base));
	const sizes = yield* sizesOf(options.size);
	const now = Option.isSome(earlier) ? earlier.value.takenAt : yield* DateTime.nowAsDate;
	const session = yield* (yield* Browser).open;
	yield* Effect.retry(session.reach(base.href), WHILE_THE_APP_STARTS);
	yield* fs.remove(FOLDER, { force: true, recursive: true });
	yield* fs.makeDirectory(FOLDER, { recursive: true });
	yield* fs.writeFileString(`${FOLDER}/${TAKEN_AT}`, now.toISOString());
	for (const person of options.people.length === 0 ? [undefined] : options.people) {
		if (person !== undefined) {
			yield* session.signIn(new URL("/api/auth/sign-in/email", base).href, person, options.password);
		}
		const photograph = Effect.fnUntraced(function* (page: BrowserPage, size: Size, url: URL) {
			yield* page.visit(url.href);
			yield* Effect.forEach(options.text, page.checkText);
			for (const { part, png } of yield* picturesOf(page, size)) {
				const name = `${pictureName({ person, size, theme: options.theme, url })}${part}`;
				const file = `${FOLDER}/${name}.png`;
				yield* fs.writeFile(file, png);
				const verdict = Option.isSome(earlier) ? ` ${yield* compared(session, earlier.value.pictures, name, png)}` : "";
				yield* Console.log(`browser-check: ${file}${verdict}`);
			}
		});
		const look = Effect.fnUntraced(function* (size: Size) {
			const page = yield* session.newPage({ now, size, theme: options.theme });
			for (const url of urls) {
				yield* Effect.ensuring(photograph(page, size, url), tellErrors(page, `${url.href} (${size.name})`));
			}
		});
		yield* Effect.forEach(sizes, look, { concurrency: "unbounded", discard: true });
	}
});
