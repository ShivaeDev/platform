import { Effect, Option } from "effect";
import { type SubmitEvent, useState } from "react";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { useFailureLayout } from "@shivaedev/react/client/useFailureLayout.ts";
import { Photo } from "#client/Photo.tsx";
import { PhotoInput } from "#client/PhotoInput.tsx";
import { usePhotos } from "#client/usePhotos.ts";
import { Diary } from "#generated/test-support/Diary.ts";

export function DiaryPage() {
	const { write } = useClient(Diary);
	const photos = usePhotos();
	const [title, setTitle] = useState("");
	const layoutOf = useFailureLayout();
	const save = useAction(
		{
			...write,
			run: () => Effect.flatMap(photos.upload, (photoIds) => write.run({ photoIds, shownTo: null, title })),
		},
		{ onSuccess: photos.clear, silent: true },
	);
	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		save.dispatch(undefined);
	}
	const failure = Option.map(save.cause, (cause) => layoutOf({ cause, retry: undefined, retrying: false }).message);
	return (
		<main>
			<form onSubmit={handleSubmit}>
				<label>
					Title
					<input onChange={(event) => setTitle(event.target.value)} value={title} />
				</label>
				<PhotoInput multiple onPick={photos.add}>
					Add photos
				</PhotoInput>
				<ul aria-label="Chosen">
					{photos.chosen.map(({ key, preview }) => (
						<img alt="Chosen" key={key} src={preview} />
					))}
				</ul>
				<p role="alert">{photos.problem ?? Option.getOrNull(failure)}</p>
				<button disabled={save.pending} type="submit">
					Save
				</button>
			</form>
			<Entries />
		</main>
	);
}

function Entries() {
	const { data } = useQuery(useClient(Diary).list.query());
	const entries = Option.getOrElse(data, () => []).map((entry) => (
		<li key={entry.title}>
			{entry.title}
			{entry.photos.map((photo) => (
				<Photo alt={entry.title} key={photo.id} photo={photo} />
			))}
		</li>
	));
	return <ul aria-label="Entries">{entries}</ul>;
}
