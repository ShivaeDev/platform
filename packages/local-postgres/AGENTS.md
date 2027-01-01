# @shivaedev/local-postgres

You are changing the utility that makes one persistent local PostgreSQL service available to development and integration tests. It runs on machines that already hold useful data, so it prepares what is missing and stops when the existing data does not fit.

When goals conflict, they win in this order:

1. **Protect existing data.** Never turn a failed readiness check or a version mismatch into permission to replace a container, remove a volume or reset a database. An explicit failure beats a convenient destructive repair.
2. **Keep setup local.** Validate the database destination and the Docker endpoint before acting.
3. **Leave application policy with the application.** It owns its database names, schemas, migrations, seeds and test cleanup.
4. **Keep the utility small.** Prefer the existing Node and PostgreSQL tools over another process manager, database client or runtime abstraction. Runtime SQL belongs to `sql`, and remote provisioning is out of scope.
