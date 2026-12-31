// Both, the photo of an evening: src/modules/verdicts/client/EveningPhotoButton.tsx. One press picks a file, uploads it and then says whose it is.
import { Effect } from "effect";
import { HtmlFiles } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";
import { uploads } from "#test/uses/uploads.ts";

const addPhoto = Effect.fnUntraced(function* () {
	const { files } = yield* HtmlFiles.Files.use(({ pick }) => pick({ accept: ["image/*"] }));
	const [file] = files;
	if (file === undefined) {
		return;
	}
	yield* api.verdicts.setEveningPhoto.run({ photoId: yield* uploads(file) });
});

export const EveningPage = page("/evening", {
	queries: () => ({ entry: api.verdicts.history.query() }),
	title: "Your evening",
	view: (h, { entry, sending, title }) => {
		const words = entry.photo === null ? "Add a photo" : "Choose another photo";
		return h.main(
			h.h1(title),
			entry.photo !== null && h.p(`Photo ${entry.photo}`),
			Button(h, sending(addPhoto) ? "Adding…" : words, {
				runs: send(addPhoto, {}),
			}),
			entry.photo !== null && Button(h, "Remove the photo", { runs: send(api.verdicts.setEveningPhoto, { photoId: null }) }),
		);
	},
	who: "signedIn",
});
