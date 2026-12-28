import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Layer } from "effect";
import { Migrator } from "effect/sql";
import { personalTokenTable } from "@shivaedev/identity/server/personal-tokens/table.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { collectRepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const database = makePostgresTestLayer({
	...clientOptions({ url: testDatabase.url }),
	migrations: { components: [personalTokenTable], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
});
export const postgres = Layer.mergeAll(database, collectRepositoryModels, NodeCrypto.layer);
