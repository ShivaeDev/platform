# @shivaedev/photos

Lets the people who use an app add photos to what they write, taken with the camera or chosen from the phone. A photo is made small on the page, loses the place where it was taken, lives in your own PostgreSQL and is shown only to those who may see it.

A form asks for a photo with `photoPicker`. It is the same for one photo and for a list:

```ts
import { photoPicker } from "@shivaedev/photos/client/ui/photoPicker.ts";

const EntryForm = form(api.diary.save, (entry, { save }) => [entry.text("Today"), entry.photoIds.draw("Photos", photoPicker), save("Save")]);

EntryForm(h, { props: { ...entry, photoIds: entry.photos.map(({ id }) => id) } });
```

A form that starts from a record has to be told its photos, or it does not compile: it would look as if there were none, and a save would take them away. For one photo that is `photoId: item.photo?.id ?? null`. A new entry leaves the field out, so that the form is empty again after a save.

A chosen photo has its id at once and is sent while the person goes on writing.

| What happens                             | What the person sees                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| They save while a photo is on its way    | The save waits for it, also when they leave the page                                                 |
| The connection drops                     | Why, below the photos, and Retry on the photo. Saving again tries it once more.                      |
| They close the app before it has arrived | The photo is there again beside their text, and goes on                                              |
| The phone cannot read the file           | That it cannot, on the photo. They remove it and choose another.                                     |
| They come back to a draft after a week   | "This photo is no longer there. Remove it and add it again.", because the server keeps it eight days |

First [set it up](#set-it-up). An app whose screens are React has [other fields and pages](https://github.com/ShivaeDev/platform/blob/main/packages/photos/docs/react.md).

## Lay it out yourself

Give `photoPicker` a view of your own. It may hold other fields of the form, as in a message box whose photo stands above the text:

```ts
const MessageForm = form(api.chat.send, (message, { save }) => {
	const beside = [message.body("Message", { enter: "saves", label: "hidden" }), save("Send")];
	return [
		message.photoId.draw(
			"Photo",
			(field) =>
				photoPicker(field, (h, { adds, count, photos }) =>
					Stack(h).children(photos, Row(h).children(beside, adds(IconButton(h, "Add photo", { disabled: count > 0, icon: CameraIcon })))),
				),
			{ label: "hidden" },
		),
	];
});
```

`photos` is what is chosen, each with Remove, its progress and Retry. `adds` goes around the button that opens the camera or the photos. A view that leaves one of them out does not compile.

## Send a photo with one press

`takesPhoto` asks for a photo and then sends the command that you make from it. The button waits, fails and retries like for any other command:

```ts
import { takesPhoto } from "@shivaedev/photos/client/ui/takesPhoto.ts";

Button(h, "Add a photo", { icon: CameraIcon, runs: takesPhoto((photoId) => send(api.evenings.setPhoto, { eveningId, photoId })) });
```

Without a command it hands you the photo, for example to take two and read them together:

```ts
Button(h, "Take the front", { onDone: (photo) => Message.TookFront({ photo }), runs: takesPhoto() });

// in `update`: keep the photo and run the command, in one line
TookBack: ($, { photo }) => $.set({ ...$.model, back: photo }).run(read({ back: photo.id, front })),
```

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

```ts
import { Photo } from "@shivaedev/photos/client/ui/Photo.ts";

Photo(h, "The lake at noon", entry.photo);
Photo(h, "The lake at noon", entry.photo).class("size-16 rounded-md");
```

`PhotoRef` is in `@shivaedev/photos/PhotoRef.ts`. The place on the page has the photo's shape from the start, or the one that your class gives it, so nothing jumps, and the photo loads when somebody comes near it. A photo that is still on its way shows at once, and a photo from the server is never stored on the device. When it cannot be loaded, a button in its place tries again.

Code on the server that needs the picture itself, for example to show it to an assistant, reads `bytes` from `StoredPhotos` in `@shivaedev/photos/server/StoredPhotos.ts`. It is a JPEG of at most 2,576 pixels on its long side.

## In a phone app

**An iPhone app closes when somebody takes a photo and it has no text for Apple's question.** Give your [native app](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) the purpose `NSCameraUsageDescription` before you release it with photos.

On Android a button for a photo offers the camera beside the photos on the phone, and your app declares nothing for it.

## Install

An application on `@shivaedev/platform` already has it. Any other adds it with:

```sh
pnpm add @shivaedev/photos effect
```
