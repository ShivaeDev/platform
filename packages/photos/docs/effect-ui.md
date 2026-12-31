# Photos on Effect UI

The [server's side](https://github.com/ShivaeDev/platform/tree/main/packages/photos#set-it-up) is the same as for React. A command takes a `PhotoId`, and a query gives the page a `PhotoRef`, which is the photo's `id`, `width` and `height`.

## Ask for a photo in a form

Draw the field with `photoPicker`. It is the same for one photo and for a list:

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

## Show a photo

```ts
import { Photo } from "@shivaedev/photos/client/ui/Photo.ts";

Photo(h, "The lake at noon", entry.photo);
Photo(h, "The lake at noon", entry.photo).class("size-16 rounded-md");
```

It has the photo's own shape from the start, or the one that your class gives it, and loads when somebody comes near it. A photo that is still on its way shows at once.

Your command saves its rows and then runs [`keepPhotos`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#save-an-entry-with-its-photos) in the same transaction, as in every app.
