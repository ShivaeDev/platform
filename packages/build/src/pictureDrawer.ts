import { Effect, Option, Predicate } from "effect";
import { Digest } from "effect/crypto";
import { drawn } from "#adapters/drawn.ts";
import type { AppLook } from "#appLook.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { defaultPicture, type PictureComponent, type PictureElement } from "#defaultPicture.ts";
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

function isComponent(value: unknown): value is PictureComponent {
	return typeof value === "function";
}

// An app on Effect UI draws its own with an Effect.
function isDrawing(value: unknown): value is (words: ReturnType<typeof headlineOf>) => Effect.Effect<PictureElement, unknown> {
	return typeof value === "function";
}

export const pictureDrawer = Effect.fn("Build.pictureDrawer")(function* (template: string, look: AppLook) {
	const digest = yield* Digest.Digest;
	const app = templateWords(template);
	return Effect.fn("Build.drawPicture")(function* (page: string, share: SharedWords) {
		const words = headlineOf(share, app);
		const standard: PictureElement = isComponent(share.picture)
			? { key: null, props: words, type: share.picture }
			: defaultPicture({ ...words, mark: look.mark, name: app.name });
		const content = isDrawing(share.draws) ? share.draws(words) : Effect.succeed(standard);
		const drawing = content.pipe(
			Effect.flatMap((element) => drawn(look.dressed(element), { ...PICTURE_SIZE, fonts: look.fonts })),
			Effect.map((picture) => picture.png),
			Effect.mapError((failure) => {
				const reason = Predicate.isError(failure) ? failure.message : String(failure);
				return new BuildFailure({ message: `the share picture of ${page} could not be drawn: ${reason}` });
			}),
		);
		const png = page === "/" && Option.isSome(look.picture) ? look.picture.value : yield* drawing;
		const hash = (yield* digest.digestHex(Digest.sha256, png)).slice(0, 12);
		return { alt: words.title, file: `${PICTURES_FOLDER}/share-${hash}.png`, png } satisfies PagePicture & { readonly png: Uint8Array };
	});
});
