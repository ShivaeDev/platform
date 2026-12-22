# Database faults

For someone whose story takes the database away from a running app. `disconnectProxy` stands between the two. Give the proxy's `url` to the app's client:

```ts
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";

const line = yield* disconnectProxy(Redacted.value(database.url));
```

| The story says                          | Write                                                                                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The connections break                   | `line.disconnect()`. The app may connect again at once                                                                                                                         |
| The database is down                    | `line.setReachable(false)`, which also refuses new connections                                                                                                                 |
| The database does not answer            | `line.setResponsive(false)`. Traffic waits until `true`                                                                                                                        |
| A notification gets lost                | The option `{ dropNotifications: true }`. `line.dropped` completes at the first one                                                                                            |
| The app waits for its database to close | The option `{ holdDisconnects: true }`. `line.disconnecting` completes at the first connection that ends, `line.allHeld` when all have, and `line.release()` lets the app know |

A signal that has already happened completes at once, so the story may wait for it before or after the act.
