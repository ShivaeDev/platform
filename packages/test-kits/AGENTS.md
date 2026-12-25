# @shivaedev/test-kits

This package gives application story kits reusable preconditions and observations without making production packages ship test infrastructure. Email delivery, signed-in identities, SQL change coverage and native contract subscriptions use their real runtime owners; this package supplies only the test composition.

Preserve native Effect scope, clocks, failures and transaction ownership first. Keep the real runtime engine running next: fake only the outside provider boundary, and let specs assert on observations. Keep each helper under its runtime domain so applications import only the building blocks their local kit needs. Test runners and PostgreSQL isolation stay in test-story and test-sql.

The jobs controller composes jobs' public client and inspection service with pg-boss controls. Its PostgreSQL stories run in the jobs package on that package's story kit, which starts the real jobs runtime; keep no second jobs kit here.
