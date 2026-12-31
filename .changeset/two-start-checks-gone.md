---
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: `UndeclaredDefaultRole` and `DelegationRuleMissing` are gone, because the compiler refuses both mistakes: `defineAuth` takes only a role that `roles` has, and `appCommands` names a delegation rule that no registration provides. If your code catches one of them, delete that.
