import type { PubSub } from "effect";
import type { ClientDatabase } from "#server/ClientDatabase.ts";

// One cached pg-boss database serves every PgBoss value built on it and outlives each of their scopes, so its local changes are keyed by the database rather than held in a scoped service.
export const localInspectionChanges = new WeakMap<ClientDatabase, PubSub.PubSub<{ readonly queue: string; readonly schema: string }>>();
