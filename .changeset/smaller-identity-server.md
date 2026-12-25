---
"@shivaedev/identity": minor
---

### Breaking

- Remove `revokeAllClients` from `OauthGrants`. End each connection with `revokeClient(userId, clientId)` for the clients that `list(userId)` names. A new password still ends all of them.
- Remove `loopbackOnly` from `server/adapters/local.ts`. The guards of the RPC and sign-in routes refuse other hosts as before.
- `AuthFailureCode` no longer lists the codes of Better Auth that no form can act on, such as `USER_ALREADY_HAS_PASSWORD`. The client reports those as `UNKNOWN`, with the original in `cause`.
