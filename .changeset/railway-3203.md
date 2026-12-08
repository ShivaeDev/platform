---
"@shivaedev/deploy": minor
---

### Breaking

- The `railway` peer moves from 3.20.1 to 3.20.3. Install `railway@3.20.3`. The `railway/iac` builders that `@shivaedev/deploy` uses keep their behaviour; `database()` and its engine helpers such as `postgres()` gain an optional `volume` for the database's own data volume.
