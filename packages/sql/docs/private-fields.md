# Private fields

Two marks for columns that hold more than ordinary data: a value that must not leave the server, and a value that must not be readable in the database.

```ts
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";

class Connection extends Model.Class<Connection>("Connection")({
	accessToken: encrypted(Schema.String),
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	userId: owner(Schema.String),
	webhookSecret: serverOnly(Schema.String),
}) {}
```

| Who looks                                  | sees `webhookSecret` | sees `accessToken` |
| ------------------------------------------ | -------------------- | ------------------ |
| Your server code, with `Redacted.value(…)` | the value            | the value          |
| A log or an error report                   | `<redacted>`         | `<redacted>`       |
| A client, even if you return the whole row | an error instead     | an error instead   |
| Somebody with a copy of the database       | **the value**        | unreadable bytes   |

You write both with `Redacted.make(value)`, and can look a row up by a `serverOnly` field in the same way.

`Model.Sensitive` from Effect is not enough here. It leaves the field out of the JSON, but a contract that sends the class still sends the value. For something the person may see and a log may not, annotate the field as [`sensitive`](https://github.com/ShivaeDev/platform/tree/main/packages/server#keep-secrets-out-of-the-logs).

## Encrypt a value in the database

`encrypted` is for what people entrust to you, such as the token to their calendar. It protects a backup or a dump that gets out. It does not protect against somebody who took over the running server, because that has the key.

Make the column `bytea`. Make a key with `openssl rand -base64 32` and set it as `COLUMN_ENCRYPTION_KEY` for the server and the worker, which do not start without it.

**Whoever loses the key loses the values.** There is one key, and a new one does not open what the old one closed. Keep a copy where you keep your other secrets, and never in the database.

You cannot filter by such a field, because the same value is stored differently each time. To encrypt a column that already holds plain values, add a new column, write each value again through the repository, and drop the old one.

In a test, use [`columnKeyTestLayer`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#encrypted-columns).
