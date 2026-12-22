---
"@shivaedev/server": minor
---

### Breaking

- A host without a database serves every contract's `$changes` stream itself, as a host with a database already did. It no longer uses a `$changes` handler that the application passes. Remove that handler and pass the handlers of `Api.application`. An application that must answer `$changes` itself serves the contract on its own RPC server.
