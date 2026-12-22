---
"@shivaedev/admin": minor
---

### Breaking

- `adminApp` no longer takes `roleNames`. Before, an app wrote `adminApp({ modules, roleNames, shell })`. Now it writes `adminApp({ modules, shell })` and puts `<RoleNamesContext.Provider value={roleNames}>` from `@shivaedev/admin/client/RoleNamesContext.ts` around its `UsersView`. An app that never passed `roleNames` changes nothing.
