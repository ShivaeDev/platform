---
"@shivaedev/http": minor
---

### Breaking

- `makeApiClient` makes one client for the whole API, and each call names the Schema of its answer. Move `schema` from the options into the calls: `makeApiClient({ source, bodyLimit })`, then `client.read(request, Food)` and `client.write(request, Food)`. `send(request)` stays as it is, and a client that only sends needs no schema. Clients that differed only in their schema become one; give it the largest `bodyLimit` of them. With `cacheFor`, keep the schema in a constant, because an answer is kept per request and schema. The type is now `ApiClient<TError>`, and a schema whose decoding needs an Effect service is no longer accepted.
