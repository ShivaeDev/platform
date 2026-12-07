---
"@shivaedev/identity": minor
---

### Breaking

- The account module's `identity.account.delete` command now takes `{ password: Redacted<string> }`; the JSON on the wire is unchanged. Clients wrap the typed password with `Redacted.make(password)` from `effect` before they send it. A form built with `useCreate(client.delete, ...)` holds the field as a `Redacted<string>`: start it at `Redacted.make("")`, give the input `Redacted.value(field.value)` and call `field.onChange(Redacted.make(event.target.value))`.
- `AccountDeletion.delete` takes a `Redacted<string>` password, and `MachineTokens.resolve`, returned as `machines` by `localOwner`, takes a `Redacted<string>` token. Wrap the value with `Redacted.make` where it arrives. The password and token are unwrapped only where they are verified or hashed. A deletion with a wrong or correct password puts neither value into a span name, attribute or event, or into a log line.
