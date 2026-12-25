# Long lists

For tables that are too long to read at once: page by page, a few rows of each group, numbers per group, many pairs in one query, and deleting what is old.

## Read a list page by page

A list that continues after the last row it showed stays right when rows are added in the meantime, and page 500 is as fast as page 1:

```ts
import { Effect, Schema } from "effect";
import { keysetPage } from "@shivaedev/sql/keysetPage.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

export const Cursor = Schema.Struct({ at: Schema.String, id: Schema.Int });
const Row = Schema.Struct({ id: Schema.Int, title: Schema.String, exactAt: Schema.String });

export const newestBooks = Effect.fn("Books.newest")(function* (after?: typeof Cursor.Type) {
	return yield* keysetPage({
		limit: 20,
		after,
		orderBy: [{ column: "added_at", direction: "desc", value: (cursor: typeof Cursor.Type) => cursor.at }],
		tieBreaker: { column: "id", direction: "desc", value: (cursor) => cursor.id },
		cursorFor: (row: typeof Row.Type) => ({ at: row.exactAt, id: row.id }),
		read: ({ seek, orderBy, limit }) =>
			readSql(Row)`select id, title, to_json(added_at) #>> '{}' as exact_at from books
				where pages > 0 and ${seek} order by ${orderBy} limit ${limit}`,
	});
});
```

You get `{ rows, next }`. Send `next` back as `after` for the next page; it is `Option.none()` on the last one.

- `tieBreaker` has to be unique, or books with the same time are shown twice or not at all.
- **Read a time for the cursor as text,** as `exact_at` here. A `Date` has no microseconds, and rows would go missing between two pages.
- The columns you order by must not be empty.

## The newest few of each group

The three newest loans of each reader, in one query:

```ts
const recent = yield* loans.latestPerGroup({
	partitionBy: ["reader"],
	orderBy: [
		{ field: "lentAt", direction: "desc" },
		{ field: "id", direction: "desc" },
	],
	limit: 3,
	where: { reader: { in: ["alice", "bob"] } },
});
```

End the order with something unique, or rows of the same moment change places. It is fast on a large table when `where` names the groups, as here, and an index starts with the group and continues with the order: `(reader, lent_at desc, id desc)`. Otherwise it reads every matching row.

## Numbers for each group

```ts
const busiest = yield* loans.aggregate({
	groupBy: ["reader"],
	aggregates: { loans: { count: "*" }, last: { max: "lentAt" } },
	orderBy: [{ field: "loans", direction: "desc" }],
	limit: 10,
});
```

This gives `{ reader, loans, last }` for each reader. There are `count`, `min` and `max`; for sums and averages [write the SQL yourself](https://github.com/ShivaeDev/platform/tree/main/packages/sql#write-the-sql-yourself).

## Many pairs at once

`{ reader: { in: … }, bookId: { in: … } }` finds every combination. For these pairs and no others:

```ts
import { tupleIn } from "@shivaedev/sql/tupleIn.ts";

const found = yield* loans.findMany({
	where: tupleIn(Loan, ["reader", "bookId"], [["alice", 1], ["bob", 2]], { reader: "text", bookId: "int4" }),
});
```

The last argument names the types of the columns in the database.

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

Run it from a [schedule](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme).
