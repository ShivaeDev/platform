# Traces

Every request can leave a trace: the call, what it did in the database, the calls it made to others, and what it logged. The web process and the worker both record.

## Find out why something is slow

The log does not say how long a call took. Its trace does, with every step and the SQL of each query:

1. **Find the trace.** A call is named after its operation, such as `notes.create`. What an open page shows is in `notes.$changes`, the live queries of the module `notes`. A request to a route of your own is named by the route, as in `GET /orders/:id`.
2. **Look at the spans inside it.** Follow the longest one down, until one has no long span inside it. That is the step that takes the time.

`notes.$changes` itself lasts as long as the page is open and arrives when the page is closed, marked as interrupted. That is normal. The queries inside it arrive as each one ends.

If the app runs outside Railway and sends its traces nowhere yet, name a [collector](#somewhere-else), start the app again and wait until it is slow again.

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

If a viewer keeps the file locked for more than a second, the app goes on and logs that it dropped some spans.

## On Railway

Turn tracing on for each service and deploy again. The [starter's configuration](https://github.com/ShivaeDev/platform/tree/main/examples/starter) does it:

```ts
tracing: { enabled: true, autoInstrumentation: false },
```

On Railway, set no `OTEL_EXPORTER_OTLP_ENDPOINT` of your own, or it no longer passes its address and key to the app.

## Somewhere else

**Without a collector, a deployed app keeps no traces, and nothing says so.** Name any service or program that takes OTLP over HTTP, such as Jaeger or Grafana Tempo:

| Variable                      | What to put there                                                       |
| ----------------------------- | ----------------------------------------------------------------------- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | The collector's address, without `/v1/traces`                           |
| `OTEL_EXPORTER_OTLP_HEADERS`  | Its key, such as `authorization=Bearer%20…`, with the value URL-encoded |
| `OTEL_SERVICE_NAME`           | The name you want to see, one for each process                          |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/json`, if it does not read `http/protobuf`                        |

`OTEL_EXPORTER_OTLP_TIMEOUT` and the [standard variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/) that name the service's version and attributes work too. The variables that are for traces alone do not, and neither does gRPC.

A collector that is down costs no request its answer. The app logs it once, and again only after it has worked in between.

## What a trace hides

Ids in a request's path, credentials and [marked fields](https://github.com/ShivaeDev/platform/tree/main/packages/server#keep-secrets-out-of-the-logs) are covered before anything leaves the process, and what a person sent with a call is left out whole. In the file on your machine only the secret fields of it are covered, so that you can see what you sent.

Spans from people's browsers come through the app, are covered in the same way and use the app's own key, so the browser never holds it.
