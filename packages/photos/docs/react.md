# Photos in a React app

The [server's side](https://github.com/ShivaeDev/platform/tree/main/packages/photos#set-it-up) is the same as for Effect UI.

## Ask for a photo in a form

```tsx
import { Effect, Schema } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { PhotoInput } from "@shivaedev/photos/client/PhotoInput.ts";
import { usePhotos } from "@shivaedev/photos/client/usePhotos.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Diary } from "#generated/modules/diary/Diary.ts";

const Written = Schema.Struct({ text: Schema.String });

export function WriteEntry() {
	const { write } = useClient(Diary);
	const photos = usePhotos();
	const entry = useCreate(
		{
			...write,
			payload: Written,
			run: ({ text }: typeof Written.Type) => Effect.flatMap(photos.upload, (photoIds) => write.run({ photoIds, text })),
		},
		{ attachments: { photos }, initialValues: { text: "" }, keepText: true },
	);
	const today = useField(entry.form, "text");
	return (
		<form method="post" onSubmit={entry.save}>
			<textarea aria-label="Today" onChange={(event) => today.onChange(event.target.value)} value={today.value} />
			<PhotoInput multiple onPick={photos.add}>
				Add photos
			</PhotoInput>
			<p role="alert">{photos.problem}</p>
			{photos.chosen.map(({ key, preview }) => (
				<button key={key} onClick={() => photos.remove(key)} type="button">
					<img alt="Remove" src={preview} />
				</button>
			))}
			<button disabled={entry.saving} type="submit">
				Save
			</button>
		</form>
	);
}
```

`PhotoInput` is a plain `label`. Give it the `className` of your buttons, such as `buttonVariants({ variant: "outline" })`, so everybody sees that it can be pressed.

`photos.upload` sends the photos and gives their ids to your command. When the connection drops, the save fails like any other, and pressing Save again sends only the photos that have not arrived.

`attachments: { photos }` puts the photos under the rules of the form's text. A save removes the ones it sent. When somebody leaves the form or closes the app, the photos that are not sent yet are there again beside the text. That is why it only goes together with `keepText: true`. They wait on the device for as long as [the text does](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/react.md#what-survives-a-reload), and nobody else who signs in there sees them. `useEditor` takes `attachments` too.

## Show a photo

```tsx
<Photo alt="The lake in the evening" className="w-full rounded-xl" photo={photo} />;
```

`PhotoRef` is in `@shivaedev/photos/PhotoRef.ts` and `Photo` in `@shivaedev/photos/client/Photo.ts`. The place on the page has the photo's shape from the start, so nothing jumps, and the photo loads when somebody comes near it. Places that show the same photo at the same time share one load. Once none shows it, it is forgotten and asked for anew, and a photo from the server is never stored on the device. When it cannot be loaded, a button in its place tries again.
