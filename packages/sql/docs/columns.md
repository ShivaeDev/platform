# Columns

Which schema to give a column that is more than plain text or a small number. What counts is the value that arrives from the database, and that is sometimes not what the name of the column suggests.

## Numbers

| The column       | You write                     | You get                                 |
| ---------------- | ----------------------------- | --------------------------------------- |
| `integer`        | `Schema.Int`                  | A `number`                              |
| `float8`         | `Schema.Number`               | A `number`                              |
| `bigint`         | `int8(Schema.BigInt)`         | A `bigint`, exact at any size           |
| `numeric(12, 2)` | `Schema.BigDecimalFromString` | A `BigDecimal`, exact to the last digit |

`int8` is in `@shivaedev/sql/int8.ts`.

**Do not read money through a `number`.** It cannot hold every amount, so 0.1 + 0.2 is not 0.3. Use `numeric`, or count the cents in an `integer`.

## Dates and times

| The column    | You write                                     | You get                                                             |
| ------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| `timestamptz` | `Schema.Date` or `Schema.DateTimeUtcFromDate` | A moment, as a `Date` or a `DateTime.Utc`                           |
| `date`        | `Day` of `@shivaedev/identity/day.ts`         | A day as `"2026-09-30"`. No time zone can move it to the day before |
| `timestamp`   | `Schema.Date`                                 | A moment, if everybody who writes the column writes UTC             |

Take `timestamptz` for a moment. Times arrive with milliseconds, although PostgreSQL stores microseconds. To compare or continue from the exact time, read it [as text](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md#read-a-list-page-by-page).

**Let the app's clock write and compare every moment.** `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` do this for a row. In a query, give the time as a value instead of `now()`:

```ts
const now = yield* DateTime.nowAsDate;
const open = yield* sql`select id from invitations where expires_at > ${now}`;
```

`now()` and a column with `default now()` read the database's clock, which a story cannot move. A story starts on a fixed day, so to the database an invitation from that story has long expired. This query does not notice when an invitation expires while a page is open; for that, ask [`isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) for each row that it returns.

When a table already has a column that the database fills, leave the field out of the writes:

```ts
const createdAt = Model.Field({ select: Schema.Date, json: Schema.DateFromString });
```

## Lists and JSON

| The column            | You write                                                 | You get                                                                          |
| --------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `integer[]`, `text[]` | `Schema.Array(Schema.Int)`, `Schema.Array(Schema.String)` | An array. A filter compares the whole array                                      |
| `jsonb`               | `jsonb(Details)`                                          | The value, checked by `Details`. Object keys may change their order              |
| `json`                | `json(Details)`                                           | The same, with the keys in the order they were written. It cannot be filtered by |

The JSON sent to a client needs no `jsonb`, so a field has both:

```ts
details: Model.Field({ select: jsonb(Details), insert: jsonb(Details), update: jsonb(Details), json: Details }),
```

For a column that may be empty write `jsonb(Schema.NullOr(Details))`. A value that no longer fits `Details` makes the read fail with a `SchemaError`, so give new keys a default, or change the stored rows in the same migration.

Take `json` only when somebody else depends on the order of the keys. It does not keep the exact text either: spaces go, and keys such as `"1"` move to the front. For that, store text.

## What an app sends to its client

The third variant, `json`, is what leaves the server. A `Date` or a `bigint` has no JSON of its own, so give it one: `json: Schema.DateFromString`, `json: Schema.BigIntFromString`.
