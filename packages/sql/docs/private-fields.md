# Private fields

Three marks for columns that hold more than ordinary data: a value that must not leave the server, a value that must not be readable in the database, and the person a row belongs to.

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";

class Connection extends Model.Class<Connection>("Connection")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	userId: owner(Schema.String),
	webhookSecret: serverOnly(Schema.String),
	accessToken: encrypted(Schema.String),
}) {}
```

| Who looks                                  | sees `webhookSecret` | sees `accessToken` |
| ------------------------------------------ | -------------------- | ------------------ |
| Your server code, with `Redacted.value(…)` | the value            | the value          |
| A log or an error report                   | `<redacted>`         | `<redacted>`       |
| A client, even if you return the whole row | an error instead     | an error instead   |
| Somebody with a copy of the database       | **the value**        | unreadable bytes   |

You write both with `Redacted.make(value)`.

## Keep a value on the server

`serverOnly` needs an ordinary column. You can still look a row up by it: `where: { webhookSecret: Redacted.make(given) }`. It cannot be the id or a [bucket](https://github.com/ShivaeDev/platform/tree/main/packages/changes#readme), because those are announced to other processes.

Return your own object from an operation, not the row, and the question of what a client gets does not come up.

`Model.Sensitive` from Effect is not enough here. It leaves the field out of the JSON, but a contract that sends the class still sends the value. For something the person may see and a log may not, use [`sensitive`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme).

## Encrypt a value in the database

`encrypted` is for what people entrust to you, such as the token to their calendar. It protects a backup or a dump that gets out, and against somebody who can read the tables. It does not protect against somebody who took over the running server, because that has the key.

1. Make the column `bytea`.
2. Make a key with `openssl rand -base64 32` and set it as `COLUMN_ENCRYPTION_KEY` for the server and the worker. Without it neither starts.

**Whoever loses the key loses the values.** There is one key, and a new one does not open what the old one closed. Keep a copy where you keep your other secrets, and never in the database.

You cannot filter by such a field, because the same value is stored differently each time. To encrypt a column that already holds plain values, add a new column, write each value again through the repository, and drop the old one.

Outside an app host, provide `ColumnKey.fromConfig` from `@shivaedev/sql/ColumnKey.ts` and `NodeCrypto.layer`. In a test, use [`columnKeyTestLayer`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme).

## Say whose row it is

`owner` marks the column that holds a person's user id. [Export and erasure](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) of an account find the rows by this mark, so a new table is covered as soon as its model has one. A model has one owner at most, and it may be empty.

It gives nobody access and takes none away. Which rows a person may read is still up to your `where`.

When only that person may touch a row, put the column into the key with `idColumn: ["id", "userId"]`. `findById({ id, userId })`, `update` and `delete` then need the person's id too, so code that takes an id from the browser and forgets whose row it is does not compile. The database's own key can stay `id`.
