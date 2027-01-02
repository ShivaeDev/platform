import { Effect, FileSystem, Option, Path } from "effect";
import * as Base64 from "effect/encoding/Base64";
import type { PictureElement } from "#defaultPicture.ts";

const LINK = /<link\b[^>]*>/giu;
const FONT_FACE = /@font-face\s*\{(?<rules>[^}]*)\}/giu;
// Colors such as `Canvas` are the browser's, which a picture doesn't have. Without them it takes the color that it names as its second choice.
const BROWSER_COLOR = /(?:--[\w-]+|initial-value)\s*:[^;{}]*\bCanvas(?:Text)?\b[^;{}]*/giu;
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
type Weight = (typeof WEIGHTS)[number];
const MARK_TYPES = [
	[".svg", "image/svg+xml"],
	[".png", "image/png"],
] as const;

export function linked(template: string, rel: string): readonly string[] {
	return [...template.matchAll(LINK)]
		.filter(([tag]) => new RegExp(`\\brel=["']${rel}["']`, "iu").test(tag))
		.flatMap(([tag]) => /\bhref=["'](?<href>[^"']+)["']/iu.exec(tag)?.groups?.href ?? []);
}

function ruleOf(rules: string, name: string): string | undefined {
	return new RegExp(`(?:^|;)\\s*${name}:\\s*(?<value>[^;]+)`, "iu").exec(rules)?.groups?.value?.trim();
}

export interface PictureFont {
	readonly data: Buffer;
	readonly name: string;
	readonly style: "italic" | "normal";
	readonly weight: Weight;
}

function weightOf(rules: string): Weight {
	const named = ruleOf(rules, "font-weight");
	return WEIGHTS.find((weight) => `${weight}` === named) ?? (named === "bold" ? 700 : 400);
}

export const fileIn = Effect.fn("Build.fileIn")(function* (outDir: string, address: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const file = path.join(outDir, address);
	return address.startsWith("/") && (yield* fs.exists(file)) ? Option.some(yield* fs.readFile(file)) : Option.none();
});

// A font comes in one file per alphabet, and satori keeps one file per name and weight, so every file but the Latin one gets a name of its own. A letter that the asked font lacks is taken from any other.
const appFonts = Effect.fn("Build.appFonts")(function* (outDir: string, styles: string) {
	const faces = [...styles.matchAll(FONT_FACE)].map(({ groups }) => groups?.rules ?? "");
	const fonts = yield* Effect.forEach(faces, (rules, index) => {
		const latin = /^(?:U\+0+-|$)/iu.test(ruleOf(rules, "unicode-range") ?? "");
		const family = (ruleOf(rules, "font-family") ?? "").replaceAll(/["']/gu, "");
		return Effect.map(fileIn(outDir, /url\(["']?(?<file>[^"')]+)/iu.exec(rules)?.groups?.file ?? ""), (file) =>
			Option.toArray(file).map(
				(data): PictureFont => ({
					data: Buffer.from(data),
					name: latin ? family : `${family} ${index}`,
					style: ruleOf(rules, "font-style") === "italic" ? "italic" : "normal",
					weight: weightOf(rules),
				}),
			),
		);
	});
	return fonts.flat();
});

const ownFonts = Effect.fn("Build.ownFonts")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* path.fromFileUrl(new URL("../fonts/", import.meta.url));
	return yield* Effect.forEach(
		(["latin", "latin-ext"] as const).flatMap((letters) => ([400, 700] as const).map((weight) => ({ letters, weight }))),
		({ letters, weight }) =>
			Effect.map(
				fs.readFile(path.join(folder, `inter-${letters}-${weight}-normal.woff2`)),
				(data): PictureFont => ({ data: Buffer.from(data), name: `build-inter-${letters}`, style: "normal", weight }),
			),
	);
});

const markOf = Effect.fn("Build.markOf")(function* (outDir: string, template: string) {
	for (const address of linked(template, "icon")) {
		const type = MARK_TYPES.find(([ending]) => address.endsWith(ending))?.[1];
		const file = yield* fileIn(outDir, address);
		if (type !== undefined && Option.isSome(file)) {
			return `data:${type};base64,${Base64.encode(file.value)}`;
		}
	}
	return undefined;
});

export const appLook = Effect.fn("Build.appLook")(function* (outDir: string, template: string) {
	const sheets = yield* Effect.forEach(linked(template, "stylesheet"), (address) => fileIn(outDir, address));
	const styles = sheets
		.flatMap(Option.toArray)
		.map((sheet) => new TextDecoder().decode(sheet))
		.join("\n")
		.replaceAll(BROWSER_COLOR, "");
	const theme = /<html\b[^>]*\bdata-theme=["']dark["']/iu.test(template) ? "dark" : "light";
	return {
		dressed: (content: PictureElement): PictureElement => ({
			key: null,
			props: {
				children: [
					{ props: { children: { props: { children: styles }, type: "style" } }, type: "head" },
					{ props: { children: content, style: { display: "flex", flexGrow: 1, fontSynthesisWeight: "auto", margin: 0 } }, type: "body" },
				],
				className: theme,
				style: { display: "flex", height: "100%", width: "100%" },
			},
			type: "html",
		}),
		fonts: [...(yield* appFonts(outDir, styles)), ...(yield* ownFonts())],
		mark: yield* markOf(outDir, template),
		picture: yield* fileIn(outDir, "/share.png"),
	};
});

export type AppLook = Effect.Success<ReturnType<typeof appLook>>;
