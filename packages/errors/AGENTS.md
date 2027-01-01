# @shivaedev/errors

This package names the failures every Effect application expects and keeps secrets out of the failures it does not expect. Contracts, servers, clients and integrations all import the same tagged classes, so a `Conflict` from a handler is the `Conflict` a form reads. The redaction helpers sit beside them because a log line, a trace and an RPC reply need the same answer to "which values are secret". The retry backoff sits beside the transient-failure marker because whoever decides that a failure may pass also decides how long to wait before asking again.

When goals conflict, browser safety comes first: nothing here reaches a transport, a database or Node. Then comes one shared class per expected failure over per-feature copies, then masking too much over masking too little.

A new failure class belongs here only when several packages or applications need to agree on it. A feature's own rejection stays in that feature.
