# Long lists

For tables that are too long to read at once. Each of these replaces SQL that is easy to get wrong.

## Read a list page by page

A list that continues after the last row it showed stays right when rows are added in the meantime, and page 500 is as fast as page 1:

```ts
import { Effect, Schema } from "effect";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

export const Cursor = Schema.Struct({ at: Schema.String, id: Schema.Int });
const Row = Schema.Struct({ exactAt: Schema.String, id: Schema.Int, title: Schema.String });

export const newestBooks = Effect.fn("Books.newestBooks")(function* (after?: typeof Cursor.Type) {
	return yield* keysetPage({
		after,
		cursorFor: (row: typeof Row.Type) => ({ at: row.exactAt, id: row.id }),
		limit: 20,
		orderBy: [{ column: "added_at", direction: "desc", value: (cursor: typeof Cursor.Type) => cursor.at }],
		read: ({ seek, orderBy, limit }) =>
			readSql(Row)`select id, title, to_json(added_at) #>> '{}' as exact_at from books
				where pages > 0 and ${seek} order by ${orderBy} limit ${limit}`,
		tieBreaker: { column: "id", direction: "desc", value: (cursor) => cursor.id },
	});
});
```

You get `{ rows, next }`. Send `next` back as `after` for the next page; it is `Option.none()` on the last one.

Three mistakes lose or repeat rows without an error:

- a `tieBreaker` that is not unique
- a time in the cursor that is not read as text, as `exact_at` is here, because a `Date` has no microseconds
- a column in the order that may be empty

## The newest few of each group

The three newest loans of each reader, in one query:

```ts
const recent = yield* loans.latestPerGroup({
	limit: 3,
	orderBy: [
		{ direction: "desc", field: "lentAt" },
		{ direction: "desc", field: "id" },
	],
	partitionBy: ["reader"],
	where: { reader: { in: ["alice", "bob"] } },
});
```

End the order with something unique, or rows of the same moment change places. It is fast on a large table when `where` names the groups, as here, and an index starts with the group and continues with the order: `(reader, lent_at desc, id desc)`. Otherwise it reads every matching row.

## Numbers for each group

```ts
const busiest = yield* loans.aggregate({
	aggregates: { last: { max: "lentAt" }, loans: { count: "*" } },
	groupBy: ["reader"],
	limit: 10,
	orderBy: [{ direction: "desc", field: "loans" }],
});
```

There are `count`, `min` and `max`; for sums and averages [write the SQL yourself](https://github.com/ShivaeDev/platform/tree/main/packages/sql#write-the-sql-yourself).

## Many pairs at once

`{ reader: { in: … }, bookId: { in: … } }` finds every combination. For certain pairs and no others, take `tupleIn` from `@shivaedev/sql/tupleIn.ts`. Its last argument names the types of the columns in the database:

```ts
const found = yield* loans.findMany({
	where: tupleIn(Loan, ["reader", "bookId"], [["alice", 1], ["bob", 2]], { bookId: "int4", reader: "text" }),
});
```

## Delete old rows

`delete({ lentAt: { lt: monthAgo } })` reads back every row that it deletes and announces each one. For many rows, write the SQL and announce the table once:

```ts
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";

const deleteOld = Effect.fn("Loans.deleteOld")(function* (before: Date) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from loans where lent_at < ${before}`;
	yield* invalidateOnCommit([loans.list]);
}, transact());
```

Run it from a [schedule](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#run-something-at-fixed-times).
