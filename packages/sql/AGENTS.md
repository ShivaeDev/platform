# @shivaedev/sql

You are changing Platform's persistence and migration path. A feature should describe its row once with an Effect model, get ordinary repository operations from it, and use native SQL for the query that needs more.

When goals conflict, they win in this order:

1. **Whose rows are meant is never a guess.** A marked table is read and written only with whose rows are meant, in the types and again at run time, because types get lost. Whether that is the right person or group remains with the application.
2. **Native Effect owns the database lifecycle.** Keep `SqlClient`, model variants, scopes, interruption, transactions and savepoints visible. Do not create a second pool, transaction engine or migration engine, and keep the native Migrator's `MigrationError` instead of a failure of our own.
3. **Changes follow the committing database.** Keep one change owner per native client. Announce keys after its outermost commit, discard rolled-back keys, and refuse a transaction whose commit cannot be observed. A publication failure must not make a committed write look safe to retry.
4. **One model and one SQL path.** Derive inputs, filters and results from the model's schemas. Add a repository helper only for repeated application work. The package does not infer SQL schemas, generate migrations, load relations or ship a migration CLI.
5. **A codec claim has database evidence.** Match the values the driver actually returns. A type test does not prove runtime behavior.

A read records its keys before its statement is sent, so that a write between the two is not missed. Keep that order in every new read.
