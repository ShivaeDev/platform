# @shivaedev/service

This package defines Effect services, for Platform's packages and for every application built on it. `defineService` is the one path for services: a native Context service and a native Layer, with ordinary Effect operations.

## The service model

Every service follows this model. When one cannot, the model is missing a service or pattern; add it rather than an exemption.

1. **Requirements are declared once.** `requires` lists every service the operations use, and the Layer binds them. Callers never provide a service's dependencies per call.
2. **Dependencies come from the environment.** Operations `yield*` repositories, `SqlClient`, HTTP clients, config and other services. A dependency never arrives as a parameter, a closure capture or a bundle.
3. **The caller comes from the environment, and operations ask for them.** The host provides who asked (`SessionUser`, `Subject`, `Identity`) and their credentials for each call. An application operation yields the caller, and so does an `Effect.fn` that such operations share. Nobody passes on who is acting, and no payload names them; a target id, such as the account an administrator acts on, is an ordinary argument. A service does not know who asked: it gets the values it works with, such as the address a mail goes to.
4. **A Layer is the lifetime.** The host builds a service once and every call shares it. A service holds what outlives a call: a cache, a connection, a port. Work that holds nothing is a function.
5. **`initialize` holds only state the service owns for its lifetime:** caches, refs and locks. State never holds a dependency.
6. **A factory that reaches a dependency marks a gap.** When reaching a dependency seems to need a closure or factory, add the missing service or pattern instead.
7. **Transactions wrap only writes that must commit together.** A write and the job it enqueues are such a case, because jobs' `enqueue` joins the open SQL transaction on the same connection.
8. **One operation per file.** Each operation is an `Effect.fn("Service.operation")` export in the service's folder, beside its `service.ts`.

## Which way to lean

For a change to `defineService` itself. When goals conflict, they win in this order:

1. **Effect owns the semantics.** What `initialize` opens belongs to the Layer's scope, and what an operation opens to the caller's. Success, failure and remaining requirements stay visible in public types.
2. **The model holds.** A change that makes a dependency easier to pass than to yield is the wrong change, however convenient.
3. **The declaration tells the truth.** Initialization and operations use the listed services, and a caller cannot replace them. Context capture stays inside `defineService`. Reject an unsupported signature instead of widening it until it appears to fit, and keep a compiler fixture for each definition that must be refused.
4. **Keep the helper small.** It adds no retries, scheduling or domain behavior to every operation.
