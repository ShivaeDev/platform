# Traces

Every request and every job can leave a trace: what it did in the database, the calls it made to others, and what it logged.

## Find out why something is slow

The log does not say how long a call took. Its trace does, with every step and the SQL of each query:

1. **Find the trace.** A call is named after its operation, such as `notes.create`. What an open page shows is in `notes.$changes`, the live queries of the module `notes`. A request to a route of your own is named by the route, as in `GET /orders/:id`.
2. **Look at the spans inside it.** Follow the longest one down, until one has no long span inside it. That is the step that takes the time.

`notes.$changes` itself lasts as long as the page is open and arrives when the page is closed, marked as interrupted. That is normal.

## On your machine

`pnpm dev` writes traces to a file that any SQLite viewer opens, and `pnpm start` does not. The file holds the last five runs. These are the slowest steps, and what happened around one of them:

```sh
DB=node_modules/.cache/@shivaedev/server/traces.db
sqlite3 $DB "SELECT name, trace_id, CAST(data ->> 'durationNanos' AS INTEGER) / 1000000 AS ms FROM spans ORDER BY ms DESC LIMIT 20"
sqlite3 $DB "SELECT name, CAST(data ->> 'durationNanos' AS INTEGER) / 1000000 AS ms, data FROM spans WHERE trace_id = '<trace_id>' ORDER BY started_at_millis"
sqlite3 $DB "SELECT trace_id, data FROM logs ORDER BY at_millis DESC LIMIT 20"
```

To find the trace of one order, look for the attribute in the spans that carry it:

```sh
sqlite3 $DB "SELECT DISTINCT trace_id FROM spans WHERE data ->> '$.attributes.orderId' = 'order-42'"
```

## On Railway

Turn tracing on for each service and deploy again. The [starter's configuration](https://github.com/ShivaeDev/platform/tree/main/examples/starter) does it:

```ts
tracing: { enabled: true, autoInstrumentation: false },
```

On Railway, set no `OTEL_EXPORTER_OTLP_ENDPOINT` of your own, or it no longer passes its address and key to the app.

## What a trace hides

Ids in a request's path, credentials and [marked fields](https://github.com/ShivaeDev/platform/tree/main/packages/server#keep-secrets-out-of-the-logs) are covered before anything leaves the process, and what a person sent with a call is left out whole. In the file on your machine only the secret fields of it are covered, so that you can see what you sent.
