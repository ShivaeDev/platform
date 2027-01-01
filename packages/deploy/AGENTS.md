# @shivaedev/deploy

Apps describe what is theirs when they deploy: service names, variables and resource limits. This package holds the Railway conventions for a web server, a worker and a database that they would otherwise copy, so the defaults have one owner. Topology, credentials and running a deployment belong to the app.

When goals conflict, an explicit choice of the app wins over a default, Railway's own service options win over a second configuration language, and convenience comes last.

`databaseService` replaces the start command of Railway's PostgreSQL image, so `postgresStartCommand.ts` has to repeat that image's own entry point and command. `checkPostgresImage` refuses an image whose start has changed; then both have to follow the new image.
