import type { Schema } from "effect";
import { expectTypeOf } from "vitest";
import { role } from "#role.ts";
import type { User } from "#roleSet.ts";
import { roleSet } from "#roleSet.ts";
import { Access, Guest, Manager, Reader, ReadUsers } from "#test/policy.ts";

expectTypeOf<typeof Access.Role.Type>().toEqualTypeOf<"reader" | "manager" | "guest">();
expectTypeOf<typeof Access.Role.Encoded>().toEqualTypeOf<"reader" | "manager" | "guest">();
expectTypeOf<User<typeof Access.Role.Type>["role"]>().toEqualTypeOf<"reader" | "manager" | "guest">();
expectTypeOf<typeof Access.Role>().toExtend<Schema.Schema<"reader" | "manager" | "guest">>();

// @ts-expect-error Callers must decode untrusted role strings before using them.
Access.grants("unknown");

// @ts-expect-error Role sets refuse a role name declared twice.
roleSet(Reader, Manager, role("reader", []));

// @ts-expect-error A repeated name is refused wherever it appears in the list.
roleSet(Reader, Manager, Guest, role("manager", [ReadUsers]));
