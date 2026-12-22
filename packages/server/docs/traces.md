# Traces

Every request leaves a trace: the call, what it did in the database, the calls it made to others, and what it logged. The web process and the worker both record.

## On your machine

`pnpm dev` writes traces to a file that any SQLite viewer opens. It holds the last five runs.

```sh
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT name, trace_id, data FROM spans ORDER BY started_at_millis DESC LIMIT 20"
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT trace_id, data FROM logs ORDER BY at_millis DESC LIMIT 20"
```

To find the trace of one order, name the attribute before you start the app, and look for its value:

```sh
PLATFORM_TRACE_INDEXED_ATTRIBUTES=orderId pnpm dev
sqlite3 node_modules/.cache/@shivaedev/server/traces.db "SELECT span_id FROM span_attributes WHERE key = 'orderId' AND value = 'order-42'"
```

`PLATFORM_TRACE_STORE` names another file. If a viewer keeps the file locked for more than a second, the app goes on and logs that it dropped some spans.

## On Railway

Turn tracing on for each service and deploy again. The [starter's configuration](https://github.com/ShivaeDev/platform/tree/main/examples/starter) does it:

```ts
tracing: { enabled: true, autoInstrumentation: false },
```

Set no `OTEL_EXPORTER_OTLP_ENDPOINT` of your own there, or Railway no longer passes its address and key to the app.

## Somewhere else

Name a collector that takes OTLP over HTTP:

| Variable                      | What to put there                                                       |
| ----------------------------- | ----------------------------------------------------------------------- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | The collector's address, without `/v1/traces`                           |
| `OTEL_EXPORTER_OTLP_HEADERS`  | Its key, such as `authorization=Bearer%20…`, with the value URL-encoded |
| `OTEL_SERVICE_NAME`           | The name you want to see, one for each process                          |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/json`, if it does not read `http/protobuf`                        |

The other [standard variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/) for the endpoint, headers, protocol and timeout of traces work too. gRPC does not. Without a collector, nothing is exported.

A collector that is down costs no request its answer. The app logs it once, and again only after it has worked in between.

## What a trace shows

A request is named by its route, as in `GET /orders/:id`. Ids in its path, credentials and [marked fields](https://github.com/ShivaeDev/platform/tree/main/packages/server#keep-secrets-out-of-the-logs) are covered before anything leaves the process, and what a person sent with a call is left out whole. In the file on your machine only the secret fields of it are covered, so that you can see what you sent.

Spans from people's browsers come through the app, are covered in the same way and use the app's own key, so the browser never holds it.
