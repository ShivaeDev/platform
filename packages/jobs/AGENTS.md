# @shivaedev/jobs

You are changing the jobs boundary between native Effect applications and pg-boss. Producers and workers must agree on durable payloads, workers must reach the application's services, and a running queue client needs an owner that closes it. Keep one object Schema for the payload boundary and one scoped Layer for the client and its registrations.

## Which way to lean

When goals conflict, use this order:

1. **Effect's contracts survive pg-boss's callbacks:** service requirements, typed failures, scope ownership and interruption. A shorter API is not worth losing them.
2. **One contract per durable payload.** The same Schema describes what a producer encodes and a worker decodes. Validate before domain code runs; do not introduce a separate worker payload model.
3. **pg-boss is the engine.** Keep its queue, worker and schedule options recognizable, and leave scheduling and retrying to it.
4. **The client has an explicit owner.** Acquisition failures and scope release must clean up resources. One `pgBossLayer` provided to a Layer graph is its one client; environment and deployment policy stay with the application.
5. **A registration proves only that a setting was supplied.** Whether a cron or a retry runs is proven against real PostgreSQL.

Applications own authorization, domain side effects, external-provider policy and transaction/outbox choices. Do not settle those policies here merely because a worker needs them.
