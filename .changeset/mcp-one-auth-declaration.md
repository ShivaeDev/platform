---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
---

### Breaking

- `@shivaedev/mcp`: An app with an endpoint for AI clients declares its auth once. `mcpProvider()` and `betterAuthMcp` take no `resource`: the endpoint is `/mcp` under `PUBLIC_URL`.

  ```ts
  // Before
  export const AppAuth = defineAuth({ defaultRole: "member", options: {}, roles: AppAccess });
  export const mcpAuth = (resource: string) => ({ ...AppAuth, options: { ...AppAuth.options, plugins: [jwt(), mcpProvider({ resource })] } });
  export const DeclaredAuth = mcpAuth("https://app.example.com/mcp");

  const mounted = yield* betterAuthMount(mcpAuth(resource), { emails });
  const mcp = yield* betterAuthMcp({ audiences, mounted, name: "Notes", resource, version: "1" });

  // After
  export const AppAuth = defineAuth({ defaultRole: "member", options: { plugins: [jwt(), mcpProvider()] }, roles: AppAccess });

  const mounted = yield* betterAuthMount(AppAuth, { emails });
  const mcp = yield* betterAuthMcp({ audiences, mounted, name: "Notes", version: "1" });
  ```

  Write `AppAuth` wherever `DeclaredAuth` stood. If your endpoint had another path, people connect their client again at `/mcp`. If an old migration of yours calls `migrateBetterAuth(AppAuth)`, give it a copy of the declaration without the new plugins, or a new database gets their tables twice.
- `@shivaedev/identity`: `betterAuthOauthProvider` takes `resourcePath`, such as `"/mcp"`, instead of `resource`. `betterAuthMount` puts your address in front of it.
