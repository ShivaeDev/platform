# Connect pages, feedback and photos on Effect UI

What an app writes. All three find the app's contracts by themselves; `sessionApp` refuses an app that did not name them in `connect({ … })`.

## `mcp`: a person connects a program

```ts
// AppRoute.ts                      // app.ts, among `pages`
...programRoutes,                   ...programPages({ can: ["read your lists", "add to them"] }),
```
`can` says in the person's words what a program can do; without it the page says only that it uses the app's tools as them. Contract: `connectedClients: ConnectedClients`. Parts for the app's own pages: `ConnectedPrograms(h)`, the server's address and what is connected, and `PersonalTokensPanel(h)` (contract `personalTokens`).

## `feedback`

```ts
sessionApp(AppRoute, { …, parts: [feedbackPart] })        // asks by itself: below a page that broke, and once after presses that do nothing
SendFeedback(h, ListRow(h, "Send feedback", { icon }))    // opens the form from any button, list row or menu row
withAdmin(api, { ...feedbackPages, … })                   // the inbox, and beside each error what people wrote about it
...feedbackRoutes                                         // AppRoute.ts
```
Contracts: `feedback: Feedback`, `inbox: Inbox`.

## `photos`

A command takes a `PhotoId`; the server shows people a `PhotoRef` (`id`, `width`, `height`). The command saves its row and then runs `keepPhotos(user.id, ids)` in the same transaction: it refuses a photo that somebody else added, which `PhotoId` cannot tell.

```ts
Photo(h, "The lake at noon", entry.photo); // its own shape, or .class("size-16"); loaded when somebody comes near it

form(api.items.save, (item, { save }) => [
	// photoId: optionalKey(NullOr(PhotoId))
	item.title("Title"),
	item.photoId.draw("Photo", photoPicker), // also for a list: entry.photoIds.draw("Photos", photoPicker)
	save("Save"),
]);
ItemForm(h, { props: { id, photoId: photo?.id ?? null, title } });

Button(h, "Add a photo", { icon, runs: takesPhoto((photoId) => send(api.evenings.setPhoto, { itemId, photoId })) });
Button(h, "Take the front", { onDone: (photo) => TookFront({ photo }), runs: takesPhoto() }); // Photo(h, "The front", photo)
```
A picked photo has its id at once, so a form saves like any other, also when somebody leaves the page: each command waits until the photos that it names have arrived. One that did not arrive offers Retry, a save tries it again, and it stays on the device beside the form's text for when the app opens the next time. A field that may be absent and `null` is sent only when it changed. The app's own look, which may hold other fields:

```ts
message.photoId.draw(
	"Photo",
	(field) =>
		photoPicker(field, (h, { adds, count, photos }) =>
			h.div(
				photos, // the chosen ones, each with Remove, its progress and Retry
				message.body("Message", { enter: "saves", label: "hidden" }),
				adds(IconButton(h, "Add photo", { disabled: count > 0, icon })),
				save("Send"),
			),
		),
	{ label: "hidden" },
);
```
Everything is in `@shivaedev/<package>/client/ui/<Name>.ts`.
