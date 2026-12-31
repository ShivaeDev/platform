---
"@shivaedev/server": minor
---

### Breaking

- A module of an app with sessions says who may call it, with a `middleware` or a `subject`. Without one its commands were open to everybody, and `webHost` is now a type error that names the calls. Add `middleware: AuthenticatedUser`, or `middleware: MaybeAuthenticated` where a visitor may call too. An app with `policy: "loopback"` changes nothing.
