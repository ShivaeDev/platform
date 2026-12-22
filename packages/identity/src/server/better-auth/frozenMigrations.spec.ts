import { expect } from "vitest";
import { frozenAuthMigrations, liveReferencingHistory, referencingHistory } from "#test/better-auth/frozenMigrations.ts";

frozenAuthMigrations.it(
	"with only Effect installed the frozen first migration builds the same schema after current options add a role",
	[],
	function* ({ generateFirst, migrate, storedSchema, declareUserFields, replayOnFreshDatabase }) {
		yield* generateFirst();
		yield* migrate();
		const before = yield* storedSchema();
		expect(before.columns.filter(({ table, column }) => table === "user" && ["email", "role"].includes(column))).toStrictEqual([
			{ column: "email", default: null, nullable: "NO", table: "user", type: "text" },
		]);

		yield* declareUserFields({ role: { defaultValue: "member", required: true, type: "string" } });

		expect(yield* replayOnFreshDatabase()).toStrictEqual(before);
	},
);

frozenAuthMigrations.it(
	"schema drift accepts the integer references of an auth schema using serial IDs",
	[],
	function* ({ useSerialIds, generateFirst, migrate, checkSchema }) {
		yield* useSerialIds();
		yield* generateFirst();

		yield* migrate();

		expect(yield* checkSchema()).toBe("current");
	},
);

frozenAuthMigrations.it(
	"the schema guard names a new field and a changed role default until the next frozen migration covers them",
	[],
	function* ({ generateFirst, migrate, checkSchema, declareUserFields, generateNext }) {
		yield* generateFirst("guest");
		yield* migrate();
		expect(yield* checkSchema("guest")).toBe("current");

		yield* declareUserFields({ nickname: { required: false, type: "string" } });

		expect(yield* checkSchema("member")).toBe("Auth schema needs a new migration:\ncolumn user.nickname\ncolumn user.role requires DEFAULT 'member'");
		yield* generateNext("member");
		yield* migrate();
		expect(yield* checkSchema("member")).toBe("current");
	},
);

frozenAuthMigrations.it(
	"the schema guard names every column whose type or nullability no longer matches the options",
	[],
	function* ({ generateFirst, migrate, checkSchema, declareUserFields }) {
		yield* declareUserFields({
			age: { required: true, type: "string" },
			bio: { required: true, type: "string" },
			nickname: { required: false, type: "string" },
		});
		yield* generateFirst();
		yield* migrate();
		expect(yield* checkSchema()).toBe("current");

		yield* declareUserFields({
			age: { required: true, type: "number" },
			bio: { required: false, type: "string" },
			nickname: { required: true, type: "string" },
		});

		expect(yield* checkSchema()).toBe(
			`Auth schema needs a new migration:
column user.age requires type number (found text)
column user.bio requires DROP NOT NULL
column user.nickname requires NOT NULL`,
		);
	},
);

frozenAuthMigrations.it(
	"live auth DDL also uses the migration transaction after a user foreign key",
	[liveReferencingHistory],
	function* ({ migrateLiveRoles, storedRoleColumn }) {
		yield* migrateLiveRoles();

		expect(yield* storedRoleColumn()).toStrictEqual([{ default: "'member'::text", nullable: "NO", type: "text" }]);
	},
);

frozenAuthMigrations.it(
	"a fresh migration transaction adds roles after an earlier migration references users without waiting on another pool",
	[referencingHistory],
	function* ({ migrate, storedColumns }) {
		yield* migrate();

		expect(yield* storedColumns()).toContainEqual({ column: "role", nullable: "NO", table: "user", type: "text" });
	},
);
