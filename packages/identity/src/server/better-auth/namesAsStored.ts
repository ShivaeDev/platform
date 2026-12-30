import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The app's client writes createdAt as created_at. Better Auth's columns keep the names that its options give them.
export const namesAsStored = Effect.updateService(SqlClient.SqlClient, (sql) => sql.withoutTransforms());
