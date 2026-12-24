import { Effect } from "effect";
import { Digest } from "effect/crypto";
import { drawn } from "#adapters/drawn.ts";
import { type AppLook, linked } from "#appLook.ts";
import { PICTURES_FOLDER } from "#pictureDrawer.ts";
import { PRERENDERED_FOLDER } from "#prerenderedDocuments.ts";
import { templateWords } from "#prerenderedHead.ts";

const TOUCH = 180;
const LAUNCHER = [192, 512];

// A home screen takes no SVG and shows black behind one that is drawn on nothing, so the app's icon is drawn on a ground.
export const appIcons = Effect.fn("Build.appIcons")(function* (template: string, look: AppLook) {
	const { mark } = look;
	if (mark?.startsWith("data:image/svg") !== true) {
		return { files: [], tags: "" };
	}
	const digest = yield* Digest.Digest;
	const named = Effect.fnUntraced(function* (name: string, ending: string, content: Uint8Array) {
		const file = `${PICTURES_FOLDER}/${name}-${(yield* digest.digestHex(Digest.sha256, content)).slice(0, 12)}.${ending}`;
		return { address: `/${PRERENDERED_FOLDER}/${file}`, content, file };
	});
	function draw(size: number, color: string) {
		const icon = { key: null, props: { height: size, src: mark, width: size }, type: "img" };
		const props = { children: icon, style: { background: color, display: "flex", height: "100%", width: "100%" } };
		return drawn(look.dressed({ key: null, props, type: "div" }), { fonts: look.fonts, height: size, width: size });
	}
	const { colorAt } = yield* draw(TOUCH, "var(--background, #fff)");
	const background = colorAt(0, 0);
	// An icon that is a rounded tile fills its corners with its own color, or a phone's rounder cut shows the app's background there.
	const [edge = background, ...edges] = [colorAt(0.5, 0), colorAt(1, 0.5), colorAt(0.5, 1), colorAt(0, 0.5)];
	const ground = edges.every((color) => color === edge) ? edge : background;
	const icon = Effect.fnUntraced(function* (size: number) {
		const { png } = yield* draw(size, ground);
		return { ...(yield* named(`icon-${size}`, "png", png)), size };
	});
	const touch = linked(template, "apple-touch-icon").length > 0 ? [] : [yield* icon(TOUCH)];
	const launcher = linked(template, "manifest").length > 0 ? [] : yield* Effect.forEach(LAUNCHER, icon);
	const manifests = yield* Effect.forEach(launcher.slice(0, 1), () =>
		named(
			"app",
			"webmanifest",
			new TextEncoder().encode(
				JSON.stringify({
					"background_color": background,
					icons: launcher.map(({ address, size }) => ({ sizes: `${size}x${size}`, src: address, type: "image/png" })),
					name: templateWords(template).name,
					"start_url": "/",
					"theme_color": background,
				}),
			),
		),
	);
	return {
		files: [...touch, ...launcher, ...manifests],
		tags: [
			...touch.map(({ address }) => `<link href="${address}" rel="apple-touch-icon"/>`),
			...manifests.map(({ address }) => `<link href="${address}" rel="manifest"/>`),
		].join(""),
	};
});
