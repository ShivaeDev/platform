---
"@shivaedev/local-postgres": minor
---

### Breaking

- `sql`, `startPostgres` and `prepareDatabases` read the password only from the user part of the URL. Move the password from `?password=<password>` to `postgresql://<user>:<password>@127.0.0.1:55432/<database>`; PostgreSQL's client still understands the parameter, but then the password is visible in the process list.
- The `docker` function no longer fails when its `env` option sets another `DOCKER_HOST` or `DOCKER_CONTEXT` than its first argument. It ignores the option; select the endpoint in the first argument.
