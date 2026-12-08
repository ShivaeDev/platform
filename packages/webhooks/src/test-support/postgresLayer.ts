import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { emptyPostgres } from "@shivaedev/test-sql/server/emptyPostgres.ts";

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");
const { url } = testDatabase;

export const postgresLayer = emptyPostgres(url);
