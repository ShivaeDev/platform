# What is safe, and what stays yours

A new app is closed: nothing answers a call until your code says who may make it. This page says what is done for you, and the few things that only you can know.

## Done for you

| Against                                             | What happens                                                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| A module that does not say who may call it          | The app does not compile. An admin page without a permission does not compile either.                                                       |
| A page of another site that uses a person's sign-in | It gets 403 before any of your code runs. Nobody can show your pages inside theirs.                                                         |
| Guessing passwords                                  | After a few wrong ones in a row, the address that they come from has to wait.                                                               |
| Stolen cookies                                      | Scripts cannot read the session cookie, and on `https` it never travels without encryption.                                                 |
| Huge requests                                       | A call or a body above 1 MiB is refused.                                                                                                    |
| Somebody loses access while a page is open          | Every live list asks again before it sends the next change.                                                                                 |
| Passwords and keys in the log                       | Fields with names such as `apiKey` or `token` are hidden. What you write into the sentence of a log line is not.                            |
| Errors that say too much                            | The person reads "Something went wrong. Try again." The cause is in your log and on the Errors page.                                        |
| A private column that reaches the browser           | `pnpm generate` refuses a query that returns a field marked [`serverOnly` or `encrypted`](../../sql/docs/private-fields.md).                |
| Text from a person inside SQL                       | `` sql`… ${value}` `` sends the value apart from the statement. The lint refuses `sql.unsafe` with a text that isn't written out beside it. |
| An uploaded text that a browser runs as a script    | The browser is told what each file is and that it must not guess. It also stays on `https`, and other sites don't see the full address.     |
| Your own SQL on the sign-in tables                  | The lint refuses it and names what to use instead.                                                                                          |

## Yours

Nothing stops you here, so look at each of these when you add a feature.

**Whose rows a list shows.** Every read, change and delete of a table with an `owner` or a [`sharedWith`](./share-with-a-group.md) column names the person or the group, or says `anyone`, and does not compile without. That the name is the right one is up to you. Take the person from `SessionUser`, and a group from the membership of that person, never from the payload. Give no fallback: `userId: found ?? anyone` shows everything when the id got lost.

In this list Ada sees hers:

```ts
const { id: userId } = yield* SessionUser;
return yield* repository.findMany({ select: ["id", "title"], where: { userId } });
```

Then write the story in which Bob looks and does not find what Alice added.

**Who may change something.** A query has a `readPolicy`, and a command has none. A command that not everybody may use [checks it in `run`](../../contract/README.md#write-a-command), or with [a permission](../../identity/README.md#let-only-some-people-do-something).

**What a route for anybody shows.** [A route of your own](../../server/README.md#add-a-route-of-your-own) says who may call it: `"signedIn"`, a permission or `"anybody"`. For anybody means without a check, so a private link checks its code in the handler. For a webhook, take [webhooks](../../webhooks/README.md), which checks the signature.

**What costs money or reaches strangers.** A call that sends a mail, asks an AI or uses a paid API gets a [`rateLimit`](../../rate-limit/README.md) for each person. So does whatever a visitor without an account can write, there [for each address](../../rate-limit/README.md#limit-people-without-an-account). In a mail to somebody who has no account, write the words yourself. With the sender's own text in it, anybody with an account can send spam in your name.

**Addresses that people type.** When your server opens an address from the browser, such as for a link preview, it also reaches what only your server can see. Allow the hosts that you mean.

**Codes in links.** An invitation or a private link needs [a code that nobody can guess](../../server/README.md#make-a-code-that-nobody-can-guess).
