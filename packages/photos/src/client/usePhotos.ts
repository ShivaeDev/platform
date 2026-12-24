import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { type ChosenPhoto, photoDraft } from "#client/photoDraft.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

// `upload` belongs into the command that saves the entry, so its button is also the second try after a lost connection.
export function usePhotos() {
	const [draft] = useState(photoDraft);
	const chosen: readonly ChosenPhoto[] = useAtomValue(draft.photos);
	const set = useAtomSet(draft.photos);
	const add = useAction(draft.add);
	return {
		add: add.dispatch,
		chosen,
		clear: () => set([]),
		problem: Option.isSome(add.cause) ? unreadablePhoto.message : undefined,
		remove: (key: number) => set((held) => held.filter((photo) => photo.key !== key)),
		upload: draft.upload,
	};
}
