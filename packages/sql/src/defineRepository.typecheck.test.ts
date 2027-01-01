import { type Context, type Layer, Schema } from "effect";
import { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { expectTypeOf } from "vitest";
import type { ColumnKey } from "#ColumnKey.ts";
import { defineRepository } from "#defineRepository.ts";
import { encrypted } from "#encrypted.ts";

class Recipe extends Model.Class<Recipe>("Recipe")({ id: Schema.String, title: Schema.String }) {}
class Secret extends Model.Class<Secret>("Secret")({ id: Schema.String, text: encrypted(Schema.String) }) {}

const Recipes = defineRepository(Recipe, { table: "recipes" });
const Secrets = defineRepository(Secret, { table: "secrets" });

expectTypeOf<Layer.Success<typeof Recipes.layer>>().toEqualTypeOf<"table recipes">();
expectTypeOf<Layer.Services<typeof Recipes.layer>>().toEqualTypeOf<SqlClient.SqlClient>();
expectTypeOf<Layer.Services<typeof Secrets.layer>>().toEqualTypeOf<ColumnKey | SqlClient.SqlClient>();
expectTypeOf<Layer.Error<typeof Recipes.layer>>().toEqualTypeOf<never>();
expectTypeOf<Context.Service.Shape<typeof Recipes>["upsert"]>().toBeFunction();
