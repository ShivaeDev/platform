# What a link to a page shows in a chat

Somebody pastes the link to an event into a chat. The chat shows your app's name, because it does not run your app and so never reads the event. `linkPreview` gives such a page a name and a description of its own:

```ts
import { Effect, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { linkPreview } from "@shivaedev/server/linkPreview.ts";

export const eventPreview = linkPreview(
	"/events/:id",
	Effect.gen(function* () {
		const { id } = yield* HttpRouter.schemaPathParams(Schema.Struct({ id: Schema.FiniteFromString }));
		const event = yield* publishedEvent(id);
		return { description: event.place, title: event.title };
	}),
);
```

`publishedEvent` is your function. For an event with a photo, return `picture` too, the address of a picture in your app, such as `` `${PHOTOS_PATH}/${event.photoId}` `` for one of [`@shivaedev/photos`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme). The chat opens it as a visitor, so such a photo must be one of those that `forEverybody` names.

Return `eventPreview` among the `routes`. People still get the app at this address. Give the address a first part of its own, such as `/events/`, because `/:club` would also answer for `/about`, the icons and `/service-worker.js`.

**Everybody with the link sees the preview, signed in or not,** so give one only to a page that everybody may open. If some events at the address are only for members, fail with `NotFound` for those. It stays quiet, while `Forbidden` is logged as an error at each opening. `pnpm dev` does not show it: run `pnpm build`, then `pnpm start`.
