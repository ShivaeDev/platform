import { Effect } from "effect";
import { Digest } from "effect/crypto";
import { pngOf } from "#adapters/pngOf.ts";
import { appLook } from "#appLook.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { defaultPicture, type PictureElement } from "#defaultPicture.ts";
import type { PagePicture, RenderedPage } from "#prerenderedDocuments.ts";
import { templateWords } from "#prerenderedHead.ts";
import { PICTURE_SIZE } from "#shareTags.ts";

export const PICTURES_FOLDER = "assets";

type SharedWords = NonNullable<RenderedPage["share"]>;

// A chat already shows the app's name beside the picture, so its headline is what this page says and never the name alone.
function headlineOf(share: SharedWords, app: ReturnType<typeof templateWords>) {
	const title = share.title ?? app.name;
	const own = [` · ${app.name}`, ` | ${app.name}`].reduce((text, ending) => (text.endsWith(ending) ? text.slice(0, -ending.length) : text), title);
	const description = share.description ?? app.description;
	return own === app.name && description !== undefined ? { description: undefined, title: description } : { description, title: own };
}

export const pictureDrawer = Effect.fn("Build.pictureDrawer")(function* (outDir: string, template: string) {
	const digest = yield* Digest.Digest;
	const app = templateWords(template);
	const look = yield* appLook(outDir, template);
	return Effect.fn("Build.drawPicture")(function* (page: string, share: SharedWords) {
		const words = headlineOf(share, app);
		const content: PictureElement =
			share.picture === undefined ? defaultPicture({ ...words, mark: look.mark, name: app.name }) : { key: null, props: words, type: share.picture };
		const png = yield* pngOf(look.dressed(content), { ...PICTURE_SIZE, fonts: look.fonts }).pipe(
			Effect.mapError((failure) => new BuildFailure({ message: `the share picture of ${page} could not be drawn: ${failure.message}` })),
		);
		const hash = (yield* digest.digestHex(Digest.sha256, png)).slice(0, 12);
		return { alt: words.title, file: `${PICTURES_FOLDER}/share-${hash}.png`, png } satisfies PagePicture & { readonly png: Uint8Array };
	});
});
