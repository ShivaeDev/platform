import { postgresStartCommand } from "#railway/postgresStartCommand.ts";

// @ts-expect-error The page-cache trim runs with one fixed threshold and interval.
void postgresStartCommand({ thresholdBytes: 100 });
