import type { ClientDatabase } from "#server/ClientDatabase.ts";
import type { JobAttempt } from "#server/engine.ts";
import { quotedSchema } from "#server/storedRows.ts";

// pg-boss fails a job for good only when no retry is left, and its `fail` takes no option to skip them.
export function giveUpRetries(database: ClientDatabase, schema: string) {
	return (job: JobAttempt) =>
		database.executeSql(
			`UPDATE ${quotedSchema(schema)}.job SET retry_limit = retry_count WHERE name = $1 AND id = $2 AND state = 'active' AND retry_count = $3`,
			[job.name, job.id, job.retryCount],
		);
}
