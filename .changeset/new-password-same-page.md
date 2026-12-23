---
"@shivaedev/contract": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/contract`: a live query that the server refused with `Unauthorized` asks again after the client has opened a new connection for the session.
- `@shivaedev/react`: a page that is open while the person gets a new session, such as after a new password, goes on without a reload. Before, the page kept its old connection: every save was refused, changes made elsewhere did not arrive, and the next click showed the sign-in page. Now, when the server refuses a call and the session check still finds the same person, the client opens a new connection. The page they clicked opens, open lists update by themselves, and a refused save keeps what they wrote and works when they press Save again. The sign-in page shows once the session has ended, or when the server refuses the page a second time.
