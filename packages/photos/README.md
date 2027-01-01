# @shivaedev/photos

Lets the people who use an app add photos to what they write, taken with the camera or chosen from the phone. A photo is made small on the page, loses the place where it was taken, lives in your own PostgreSQL and is shown only to those who may see it.

**On [Effect UI](https://effect.website),** a photo is [one line in a form, a button or a page](https://github.com/ShivaeDev/platform/blob/main/packages/photos/docs/effect-ui.md). The forms and pages below are React; the server's side is the same for both.

A form with a photo:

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

`attachments: { photos }` puts the photos under the rules of the form's text. A save removes the ones it sent. When somebody leaves the form or closes the app, the photos that are not sent yet are there again beside the text. That is why it only goes together with `keepText: true`. They wait on the device for as long as [the text does](https://github.com/ShivaeDev/platform/tree/main/packages/form#what-survives-a-reload), and nobody else who signs in there sees them. `useEditor` takes `attachments` too.

## Set it up

1. **Make the tables.** The photos get a numbered migration of your app, and a later one points a table of yours at them. Take the next free numbers:

   ```ts
   // src/server/migrations/0005_photos.ts
   import { photosMigration } from "@shivaedev/photos/server/photosMigration.ts";
   import { AppAuth } from "#server/AppAuth.ts";

   export default photosMigration(AppAuth);
   ```

   ```ts
   // src/server/migrations/0006_diary_photos.ts
   import { Effect } from "effect";
   import { SqlClient } from "effect/sql";

   export default Effect.gen(function* () {
   	const sql = yield* SqlClient.SqlClient;
   	yield* sql`create table diary_photos (
   		entry_id integer not null references diary (id) on delete cascade,
   		photo_id uuid not null references photos (id) on delete cascade,
   		primary key (entry_id, photo_id)
   	)`;
   	yield* sql`create index diary_photos_photo_id_idx on diary_photos (photo_id)`;
   });
   ```

   An entry with one photo needs no table of its own: a column `photo_id uuid references photos (id) on delete set null` does it.

2. **Say who else may see a photo,** and serve the photos beside your sign-in:

   ```ts
   // src/server/diaryPhotos.ts
   import { Effect, Schema } from "effect";
   import { SessionUser } from "@shivaedev/identity/identity.ts";
   import { photoRoutes } from "@shivaedev/photos/server/photoRoutes.ts";
   import { readSql } from "@shivaedev/sql/readSql.ts";

   const Shown = Schema.Struct({ entryId: Schema.Int });

   export const diaryPhotos = photoRoutes(
   	Effect.fnUntraced(function* ({ id }) {
   		const reader = yield* SessionUser;
   		const entries = yield* readSql(Shown)`select entry_id from diary_photos join diary on diary.id = entry_id
   			where photo_id = ${id} and shown_to = ${reader.id}`;
   		return entries.length > 0;
   	}),
   );
   ```

   In `src/server/web.ts`, return `routes: Layer.merge(routes, diaryPhotos)` in place of `routes`.

   For photos that nobody but their owner sees, write `photoRoutes(() => Effect.succeed(false))`.

   A visitor who is not signed in sees none of them. If your app has public pages, say beside the rule which photos are for everybody:

   ```ts
   export const diaryPhotos = photoRoutes(maySee, {
   	forEverybody: Effect.fnUntraced(function* ({ id }) {
   		const entries = yield* readSql(Shown)`select entry_id from diary_photos join diary on diary.id = entry_id where photo_id = ${id} and published`;
   		return entries.length > 0;
   	}),
   });
   ```

3. **Register it.** Your app finds the registration by itself, and your worker then removes the photos that no entry has any more:

   ```ts
   // src/server/photosRegistration.ts
   import { photos } from "@shivaedev/photos/server/photos.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const photosRegistration = photos() satisfies AppModule;
   ```

## Save an entry with its photos

```ts
import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { command } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { PhotoId } from "@shivaedev/photos/PhotoId.ts";
import { keepPhotos } from "@shivaedev/photos/server/keepPhotos.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { Entries } from "#modules/diary/server/Entries.ts";

export const Write = command("write", {
	payload: { photoIds: Schema.Array(PhotoId), text: Schema.String },
	*run({ photoIds, text }) {
		const { id: userId } = yield* SessionUser;
		const entries = yield* Entries;
		const sql = yield* SqlClient.SqlClient;
		yield* Effect.gen(function* () {
			const { id } = yield* entries.insert({ shownTo: null, text, userId });
			yield* Effect.forEach(photoIds, (photoId) => sql`insert into diary_photos (entry_id, photo_id) values (${id}, ${photoId})`);
			yield* keepPhotos(userId, photoIds);
		}).pipe(transact());
	},
});
```

`keepPhotos` comes after your rows and in the same transaction. It refuses a photo that somebody else added, so nobody can put a photo that they once saw into an entry of their own.

| A photo                           | Who sees it                          | How long it stays                                   |
| --------------------------------- | ------------------------------------ | --------------------------------------------------- |
| is sent, and no entry has it yet  | Nobody else                          | Eight days, because a draft waits for a week        |
| belongs to an entry               | Its owner, and whom your rule allows | As long as a row of yours points at it              |
| belonged to an entry that is gone | Its owner                            | At most an hour                                     |
| of an account that is deleted     | Nobody                               | It goes with the account, also from others' entries |

A person can add 100 photos at once, and all people behind one internet address together 300. The limits then fill again evenly, over an hour for the person and over a day for the address. [Guests](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) can add none, so leave the button out for them. Their photos are in the [copy of their data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md).

## Show a photo

Give the page a `PhotoRef`, which is the photo's `id`, `width` and `height`. A query reads it from the table `photos`:

```ts
const photos = yield* readSql(PhotoRef)`select id, width, height from photos join diary_photos on photo_id = id where entry_id = ${entryId}`;
```

```tsx
<Photo alt="The lake in the evening" className="w-full rounded-xl" photo={photo} />;
```

`PhotoRef` is in `@shivaedev/photos/PhotoRef.ts` and `Photo` in `@shivaedev/photos/client/Photo.ts`. The place on the page has the photo's shape from the start, so nothing jumps, and the photo loads when somebody comes near it. Places that show the same photo at the same time share one load. Once none shows it, it is forgotten and asked for anew, and a photo from the server is never stored on the device. When it cannot be loaded, a button in its place tries again.

Code on the server that needs the picture itself, for example to show it to an assistant, reads `bytes` from `StoredPhotos` in `@shivaedev/photos/server/StoredPhotos.ts`. It is a JPEG of at most 2,576 pixels on its long side.

## In a phone app

**An iPhone app closes when somebody takes a photo and it has no text for Apple's question.** Give your [native app](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) the purpose `NSCameraUsageDescription` before you release it with photos.

On Android a button for a photo offers the camera beside the photos on the phone, and your app declares nothing for it.

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/photos effect
```
