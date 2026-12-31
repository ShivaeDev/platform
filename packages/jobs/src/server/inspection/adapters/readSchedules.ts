import { callPgBoss } from "#server/adapters/callPgBoss.ts";

export const readSchedules = callPgBoss("inspect", undefined, (client) => client.getSchedules());
