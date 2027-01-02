# Columns

Which schema to give a column that is more than plain text or a small number. The value that arrives from the database is sometimes not what the name of the column suggests.

| The column                | You write                                                                                                | You get                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `bigint`                  | `int8(Schema.BigInt)` from `@shivaedev/sql/int8.ts`                                                      | A `bigint`, exact at any size                                                                       |
| `double precision`        | `Cents` from [`@shivaedev/money`](https://github.com/ShivaeDev/platform/tree/main/packages/money#readme) | An amount of money in whole cents                                                                   |
| `numeric(12, 2)`          | `Schema.BigDecimalFromString`                                                                            | A `BigDecimal`, exact to the last digit                                                             |
| `timestamptz`             | `Schema.Date` or `Schema.DateTimeUtcFromDate`                                                            | A moment                                                                                            |
| `date`                    | `Day` from `@shivaedev/identity/day.ts`                                                                  | A day as `"2026-09-30"`, which no time zone can move to the day before                              |
| `daterange`               | `daterange(Days)` from `@shivaedev/sql/daterange.ts`                                                     | `{ from, to }`, with both days included                                                             |
| `integer[]`, `text[]`     | `Schema.Array(Schema.Int)`, `Schema.Array(Schema.String)`                                                | An array. A filter compares the whole array                                                         |
| `jsonb`                   | `jsonb(Details)` from `@shivaedev/sql/jsonb.ts`                                                          | The value, checked by `Details`                                                                     |
| `json`                    | `json(Details)` from `@shivaedev/sql/json.ts`                                                            | The same, with its keys in the order they were written. Only for somebody who depends on that order |
| `jsonb` that may be empty | `jsonb(Schema.NullOr(Details))`                                                                          | The value or `null`                                                                                 |

**Do not keep 12.50 euros as the number 12.5.** 0.1 + 0.2 is not 0.3. Count the cents with `Cents`.

**A stored JSON value that no longer fits its schema makes every read of its row fail.** So give a new key a default, or change the stored rows in the same migration.

## Use the app's clock

`Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` take the time from the app. In a query, give the time as a value instead of `now()`:

```ts
const now = yield* DateTime.nowAsDate;
const open = yield* sql`select id from invitations where expires_at > ${now}`;
```

`now()` and a column with `default now()` read the database's clock, which a story cannot move. A story starts on a fixed day, so to the database an invitation from that story has long expired. This query also does not notice when an invitation expires while a page is open; for that, ask [`isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) for each row that it returns.

When a table already has a column that the database fills, leave the field out of the writes:

```ts
const createdAt = Model.Field({ json: Schema.DateFromString, select: Schema.Date });
```

Times arrive with milliseconds, although PostgreSQL stores microseconds. To continue a list from the exact time, read it [as text](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md#read-a-list-page-by-page).
