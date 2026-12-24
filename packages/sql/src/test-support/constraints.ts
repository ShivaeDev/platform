import { Effect, Result } from "effect";
import { SqlClient } from "effect/sql";
import { raceWithLock } from "@shivaedev/test-sql/server/raceWithLock.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { mapSqlError } from "#mapSqlError.ts";
import { makeRepository } from "#repository.ts";
import { InvalidQuantity, Item, NameTaken, NameTooLong, ParentMissing, ShelfTaken, StorageUnavailable } from "#test/constrainedItemModels.ts";
import { onPostgres } from "#test/engines.ts";
import { endingOf, failureOf } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";
import { transact } from "#transact.ts";

interface ItemInput {
	readonly name: string;
	readonly parentId?: number;
	readonly quantity: number;
	readonly shelf?: number;
}

const constraintEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const table = uniqueTable("items");
	const names = {
		check: `${table}_quantity_check`,
		exclusion: `${table}_shelf_excl`,
		foreign: `${table}_parent_fkey`,
		length: `${table}_name_${"ä".repeat(12)}_length_check`,
		unique: `${table}_name_key`,
	};
	yield* ownTable(
		sql,
		table,
		sql`id integer generated always as identity primary key, name text not null,
			"parentId" integer constraint ${sql(names.foreign)} references ${sql(table)} (id),
			quantity integer not null constraint ${sql(names.check)} check (quantity >= 0), shelf integer,
			constraint ${sql(names.exclusion)} exclude using gist (int4range(shelf, shelf + 2) with &&) where (shelf is not null),
			constraint ${sql(names.unique)} unique (name),
			constraint ${sql(names.length)} check (length(name) <= 40)`,
	);
	return {
		items: yield* makeRepository(Item, { idColumn: "id", spanPrefix: "ConstrainedItem", tableName: table }),
		onSqlError: mapSqlError({
			constraints: {
				[names.check]: () => new InvalidQuantity(),
				[names.exclusion]: () => new ShelfTaken(),
				[names.foreign]: () => new ParentMissing(),
				[names.length]: () => new NameTooLong(),
				[names.unique]: () => new NameTaken(),
			},
			fallback: () => new StorageUnavailable(),
		}),
		sql,
		table,
	};
});

type ConstraintEngine = Effect.Success<ReturnType<typeof constraintEngine>>;

function described(items: readonly ItemInput[]) {
	return items
		.map(({ name, parentId, quantity, shelf }) => {
			const parent = parentId === undefined ? "" : ` under parent ${parentId}`;
			const shelves = shelf === undefined ? "" : ` on shelves ${shelf} and ${shelf + 1}`;
			return `${name} with quantity ${quantity}${parent}${shelves}`;
		})
		.join(", then ");
}

function constraintVerbs({ items, onSqlError, sql, table }: ConstraintEngine, tell: (line: string) => void) {
	function insertAll(inputs: readonly ItemInput[]) {
		return transact(
			Effect.forEach(inputs, (input) => items.insertVoid(input), { discard: true }),
			{ onSqlError },
		);
	}
	return {
		insertItems: (inputs: readonly ItemInput[]) =>
			Effect.suspend(() => {
				tell(`a transaction that maps named constraints inserts ${described(inputs)}`);
				return endingOf(insertAll(inputs));
			}),
		insertItemsWhileNameLocked: (name: string, inputs: readonly ItemInput[]) =>
			Effect.gen(function* () {
				tell(`a transaction inserts ${name} and holds it uncommitted while another transaction inserts ${described(inputs)}, then commits`);
				const [loser] = yield* raceWithLock({
					clock: "test",
					effects: [insertAll(inputs)],
					lock: items.insert({ name, quantity: 1 }),
					release: "commit",
				});
				return loser === undefined
					? "never ran"
					: Result.match(loser, { onFailure: (error) => `failed with ${failureOf(error)}`, onSuccess: () => "succeeded" });
			}),
		insertItemWithoutQuantity: () =>
			Effect.suspend(() => {
				tell("raw SQL inserts an item without a quantity, and its failure goes through the named constraints");
				return endingOf(Effect.mapError(sql`insert into ${sql(table)} (name) values ('Missing quantity')`, onSqlError));
			}),
		storedItems: () =>
			Effect.map(items.findMany({ orderBy: { direction: "asc", field: "id" }, select: ["name", "quantity"] }), (rows) =>
				rows.map(({ name, quantity }) => `${name}: ${quantity}`),
			),
	};
}

export const constraints = storyKit({
	...onPostgres,
	create: constraintEngine,
	name: "PostgreSQL constraint mapping",
	stages: ["rows"],
	verbs: (engine, story) => constraintVerbs(engine, story.tell),
});

export function itemStored(name: string, quantity: number) {
	return constraints.trait("rows", `item ${name} with quantity ${quantity} is stored`, ({ items }) => items.insertVoid({ name, quantity }));
}
