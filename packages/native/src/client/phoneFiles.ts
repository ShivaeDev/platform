import { Effect, Layer } from "effect";
import { Base64 } from "effect/encoding";
import { HtmlFiles } from "effect/ui/html";
import { call } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { NO_SHEET } from "#client/share.ts";
import { NATIVE_PAGE } from "#nativePage.ts";

function isClosed(cause: unknown) {
	return cause instanceof DOMException && cause.name === "AbortError";
}

// A page inside an app can't download: the WebView drops it without a word. So the file goes to the phone's share sheet, from which a person saves
// it, opens it in Excel or sends it on. Only Android needs the plugin for it, because its WebView has no navigator.share.
export const phoneFiles = Layer.effect(
	HtmlFiles.Files,
	Effect.gen(function* () {
		const { page, platform } = yield* PhonePlugins;
		const plugin = platform.PluginHeaders?.find(({ name }) => name === NATIVE_PAGE);
		const hasPlugin = plugin?.methods.some(({ name }) => name === "shareFile") === true;
		function opensSheet(file: File) {
			return hasPlugin
				? Effect.flatMap(HtmlFiles.readAsBytes(file), (bytes) =>
						call(NO_SHEET, () => page.shareFile({ base64: Base64.encode(bytes), name: file.name, type: file.type })),
					)
				: call(NO_SHEET, () => navigator.share({ files: [file] }));
		}
		return {
			...(yield* HtmlFiles.Files),
			download: (file) =>
				opensSheet(file).pipe(
					Effect.catchIf(
						({ cause }) => isClosed(cause),
						() => Effect.void,
					),
					Effect.catchCause((cause) => Effect.logError("The phone did not take the file", cause)),
				),
		};
	}),
);
