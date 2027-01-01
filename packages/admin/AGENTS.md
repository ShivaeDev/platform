# @shivaedev/admin

This package gives every app the same good admin area: the frame with its menu, the ready pages, and the way a page of the app joins them. Operators need one place to find what an application offers them, and a forgotten permission check must never turn an admin page into a public operation.

A page is a `@shivaedev/contract` module with one permission middleware on every operation, including its generated change subscription. The server serves a page from that module, so the keys and read policies that the host uses are the module's own, and the browser calls it through the generated contract. `pnpm generate` finds the modules and pages of an app. `withAdmin` builds the area from that list, and `adminApp` does it for an app on React.

When goals conflict, they win in this order:

1. **The boundary is closed.** Every operation asks for its page's permission. A page that only reads declares queries and no commands. Two pages at one address, or two operations with one RPC tag, are refused instead of one replacing the other. The one exception is a page of the app at the address of a ready page, which takes its place.
2. **The pieces stay native.** Contracts, Layers and inferred types come before convenience wrappers, and a registration keeps the requirements of its modules visible.
3. **What the browser loads stays free of the server.** Page declarations and route metadata import no React, no storage and no serving.
4. **The host, its look and its session policy belong to the app.** Compose with them instead of adding a transport, a UI framework or a policy here.
