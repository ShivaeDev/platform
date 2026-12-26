import { Effect, Option } from "effect";
import { useAttachments } from "@shivaedev/react/client/useAttachments.ts";
import { shrinkPhoto } from "#client/adapters/shrinkPhoto.ts";
import { sendPhoto } from "#client/sendPhoto.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

const EMPTY_PICTURE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

// `upload` belongs into the command that saves the entry, so its button is also the second try after a lost connection.
export function usePhotos() {
	const { add, attached, cause, chosen, clear, files, remove } = useAttachments(shrinkPhoto);
	return {
		add,
		attached,
		chosen: chosen.map(({ key, url }) => ({ key, preview: url ?? EMPTY_PICTURE })),
		clear,
		problem: Option.isSome(cause) ? unreadablePhoto.message : undefined,
		remove,
		// Each is sent to its end, also when another has failed meanwhile, so the next Save sends only the missing ones.
		upload: Effect.gen(function* () {
			const sent = yield* Effect.forEach(yield* files, ({ file }) => Effect.exit(Effect.flatMap(file, sendPhoto)), { concurrency: 3 });
			return yield* Effect.all(sent);
		}),
	};
}
