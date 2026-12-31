# How a session lives and ends

For an engineer who changes `SessionBoundary` or the query atoms. If you write an app, read [The session](./session.md) instead.

When Ada signs out and Ben signs in on the same laptop, nothing of hers may show, not even for one frame. So a session owns one Effect registry and one client, and React's whole tree below `SessionBoundary` belongs to it. When the person changes, all of it goes: query values, forms, connections. To replace only the registry is not enough, because React components keep forms and state of their own.

## What makes a new one

The key is the person's id. A new password gives Ada a new session with the same id, so her screen and her half-written note stay. After signing out and in again she gets a new tree even with the same id.

`connect` runs for each key, so what it captures stays the same for that key. Credentials do not go in there: the client reads them each time it connects. React's StrictMode can call `connect` twice, so it must do nothing but build the client.

**The sign-in page goes first.** When she has signed in, the boundary unmounts the signed-out router, then puts the address that she wanted into the browser, and only then mounts the new tree. Otherwise the old router would follow the new address.

**The connection stays open for the whole session,** also on a page that reads nothing. So the next page or save waits for no handshake.

**On a full page load the connection comes before the app.** The page that the host sends to a signed-in person asks for the session and opens the socket at once. The client takes that socket over when it first connects.

## When it ends

- **The registry closes one microtask after the effects unmount.** StrictMode unmounts and mounts every effect once, and a registry that closed at once would be dead on the second mount.
- **A tree hidden by `<Activity>`** unmounts its effects and keeps its state. Its registry closes. When it shows again, the same client gets a new registry: drafts are still there, and the queries are read again.
- **To close a registry undoes nothing on the server.** A write that has arrived there goes on.

`Unauthorized` from a query or an action ends nothing by itself. The boundary asks `recheck`, and only the owner of the session decides that it is over. Ten queries that are refused at once make one check. Until then the last value stays, since the cause may be a server that was away for a moment.

If the check still finds the same person, such as after a new password, the server only knew the old connection by a session that has ended. So the client opens a new connection for the new session, and a page that was refused loads once more. The client, its queries and the drafts stay.

## How long a value stays

A query's value stays for five minutes after the last screen has left it, and a session keeps at most 100 such values; the one left longest ago goes first. The client has one atom per operation, payload and subject, which is the person she acts for. So make the client once per session, never in a render. The same values are kept on the device.

These atoms are not safe to share on a server that renders for several people.

What is on the device belongs to the person too: her stored answers, her remembered session and her drafts. A sign-out removes all three, and so does somebody else who signs in. While nobody knows yet who is signed in, nothing is removed.

## When she comes back to the tab

The tab becomes visible, or the browser is online again: the client opens its queries again, and the server answers each with the current value. `authSession` checks the session on the same events. Both get them from `ResumeSource` in `@shivaedev/contract/resume.ts`. A phone has more such events, and [native](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) adds them there.
