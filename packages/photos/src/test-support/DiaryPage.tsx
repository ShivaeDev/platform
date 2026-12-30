import { Effect, Option, Schema } from "effect";
import { useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { useFailureWords } from "@shivaedev/react/client/useFailureWords.ts";
import { Photo } from "#client/Photo.ts";
import { PhotoInput } from "#client/PhotoInput.ts";
import { usePhotos } from "#client/usePhotos.ts";
import { Diary } from "#generated/test-support/Diary.ts";

const Written = Schema.Struct({ title: Schema.String });

export function DiaryPage() {
	const [writing, write] = useState(true);
	return (
		<main>
			<button onClick={() => write(!writing)} type="button">
				{writing ? "Leave the form" : "Write"}
			</button>
			<WriteEntry writing={writing} />
			<Entries />
		</main>
	);
}

function WriteEntry({ writing }: { readonly writing: boolean }) {
	if (!writing) {
		return null;
	}
	return <EntryForm />;
}

function EntryForm() {
	const { write } = useClient(Diary);
	const photos = usePhotos();
	const entry = useCreate(
		{
			...write,
			run: (written: typeof Written.Type) =>
				Effect.flatMap(photos.upload, (photoIds) => write.run({ ...written, photoIds, published: false, shownTo: null })),
		},
		{ attachments: { photos }, fields: Written, initialValues: { title: "" }, keepText: true, silent: true },
	);
	const title = useField(entry.form, "title");
	const failure = useFailureWords(entry.cause);
	return (
		<form method="post" onSubmit={entry.save}>
			<label>
				Title
				<input onChange={(event) => title.onChange(event.target.value)} value={title.value} />
			</label>
			<PhotoInput multiple onPick={photos.add}>
				Add photos
			</PhotoInput>
			<ul aria-label="Chosen">
				{photos.chosen.map(({ key, preview }, at) => (
					<button key={key} onClick={() => photos.remove(key)} type="button">
						<img alt={`Remove number ${at + 1}`} src={preview} />
					</button>
				))}
			</ul>
			<p role="alert">{photos.problem ?? failure}</p>
			<button disabled={entry.saving} type="submit">
				Save
			</button>
		</form>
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
