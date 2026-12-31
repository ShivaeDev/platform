# @shivaedev/account

You are changing the page on which people look after their account, in every app on Effect UI. They come here rarely, often worried, and some of what they do cannot be undone.

When goals conflict, they win in this order:

1. **Nobody loses their account by mistake, or locks themselves out.** The server decides what is allowed. The page says it before the press: the last way to sign in, what a deletion takes along, that other devices are signed out.
2. **They know what happens next.** Much of it goes on in a mailbox or at Google, so the dialog stays open to say where. Whoever comes back finds the page, or the dialog, that they left.
3. **An app writes one call.** It gives its account client, its `auth` and the words of the deletion. What the server offers and which actions exist decide which lines there are, so an option that only hides a line is a second way.
4. **It is put together from the others.** A question is a `form`, its look is `kit`, and the session belongs to `client`. What a second page would need as well moves there.

The stories run a real host with PostgreSQL, a fake Google and a real mail queue, and use the page as a person does. They skip without `TEST_DATABASE_URL`. happy-dom draws nothing, so look at a change in a browser at 390 and 1280 pixels, light and dark.
