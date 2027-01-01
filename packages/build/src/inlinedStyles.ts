import { Effect, Option } from "effect";
import { fileIn } from "#appLook.ts";

// As Vite writes the link to what it built. A link that the app wrote itself may say when it counts, such as on paper, so it stays.
const BUILT_LINK = /<link rel="stylesheet" crossorigin href="(?<address>[^"]+)">/gu;

// Whoever opens a finished page mostly has nothing of the app yet. With its styles inside, it shows as soon as it arrives and does not wait for a second request.
export const inlinedStyles = Effect.fn("Build.inlinedStyles")(function* (outDir: string, template: string) {
	const sheets = yield* Effect.forEach([...template.matchAll(BUILT_LINK)], ([link, address = ""]) =>
		Effect.map(fileIn(outDir, address), (file) => ({
			link,
			style: Option.match(file, {
				onNone: () => link,
				onSome: (css) => `<style>${new TextDecoder().decode(css).replaceAll("</style", "<\\/style")}</style>`,
			}),
		})),
	);
	return (html: string) => sheets.reduce((page, { link, style }) => page.replace(link, () => style), html);
});
