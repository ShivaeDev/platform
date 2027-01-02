# Changelog

## 0.29.0 - 2027-01-02

### Added

- A tool reads which connected program or personal token is calling from `CallingProgram`, by a stable `id` and its `name`.

### Breaking

- `client/consentPage.ts`, `client/connectedAppsPage.ts` and the React views are gone. The pages come from `client/ui`.

## 0.28.11 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/form` from 0.38.0 to 0.39.0.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.
- Update `@shivaedev/react` from 0.110.2 to 0.110.3.

## 0.28.10 - 2027-01-02

### Changed

- Update `@shivaedev/access` from 0.11.2 to 0.11.3.
- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/form` from 0.37.0 to 0.38.0.
- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.
- Update `@shivaedev/react` from 0.110.1 to 0.110.2.

## 0.28.9 - 2027-01-02

### Changed

- The page at `/connected-apps` is called "Connected programs". Give the link in your menu the same words.

## 0.28.8 - 2027-01-01

### Fixed

- A new personal token is marked that way.
- The panel of personal tokens says that a new password ends them too.

## 0.28.7 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.1 to 0.11.2.
- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/form` from 0.36.2 to 0.36.3.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.
- Update `@shivaedev/react` from 0.109.6 to 0.109.7.

## 0.28.6 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.10.0 to 0.11.0.
- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/form` from 0.36.1 to 0.36.2.
- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/kit` from 0.8.0 to 0.8.1.
- Update `@shivaedev/react` from 0.109.5 to 0.109.6.

## 0.28.5 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/form` from 0.36.0 to 0.36.1.
- Update `@shivaedev/identity` from 0.88.1 to 0.89.0.
- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.
- Update `@shivaedev/react` from 0.109.4 to 0.109.5.

## 0.28.4 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.0 to 0.11.1.
- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/form` from 0.35.1 to 0.36.0.
- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/kit` from 0.7.1 to 0.7.2.
- Update `@shivaedev/react` from 0.109.3 to 0.109.4.

## 0.28.3 - 2027-01-01

### Fixed

- A story of the page that connects a program no longer fails when another story ran before it in the same process. The page asked the host of that earlier story.

## 0.28.2 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/form` from 0.34.1 to 0.35.0.
- Update `@shivaedev/http` from 0.28.0 to 0.29.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.
- Update `@shivaedev/kit` from 0.6.0 to 0.7.0.
- Update `@shivaedev/react` from 0.109.1 to 0.109.2.

## 0.28.1 - 2027-01-01

### Fixed

- Where the browser refuses to copy a token, it stands there selected.

## 0.28.0 - 2027-01-01

### Added

- The pages where a person connects a program, for apps on Effect UI. `...programRoutes` and `...programPages({ can: ["read your lists"] })` bring both, and `ConnectedPrograms(h)` and `PersonalTokensPanel(h)` go into pages of your own.

### Fixed

- On Effect UI the pages for connected programs have their column, headings and bullets in an app with Tailwind, as they had with React. The text stood at the edge of the window, and headings looked like the lines below them.

## 0.27.4 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.4.0 to 0.5.0.
- Update `@shivaedev/form` from 0.33.1 to 0.33.2.
- Update `@shivaedev/identity` from 0.85.0 to 0.85.1.
- Update `@shivaedev/react` from 0.108.1 to 0.108.2.

## 0.27.3 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.6 to 0.10.7.
- Update `@shivaedev/client` from 0.3.0 to 0.4.0.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/form` from 0.33.0 to 0.33.1.
- Update `@shivaedev/http` from 0.27.0 to 0.27.1.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/react` from 0.108.0 to 0.108.1.

## 0.27.2 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.2.0 to 0.3.0.
- Update `@shivaedev/form` from 0.32.0 to 0.33.0.
- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.
- Update `@shivaedev/react` from 0.107.0 to 0.108.0.

## 0.27.1 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.1.0 to 0.2.0.
- Update `@shivaedev/form` from 0.31.3 to 0.32.0.
- Update `@shivaedev/identity` from 0.83.0 to 0.84.0.
- Update `@shivaedev/react` from 0.106.0 to 0.107.0.

## 0.27.0 - 2026-12-31

### Changed

- `@shivaedev/client` is a peer beside `@shivaedev/react`.
- What a tool logs carries the `userId` of its caller, as the operations of the app do.

### Fixed

- The pages for connected apps and personal tokens say in the same notice that a copy failed.

### Breaking

- Tools read a person's accounts from `LinkedAccounts` in place of `SessionUserWithProviderAccounts`.

## 0.26.6 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.
- Update `@shivaedev/identity` from 0.81.0 to 0.82.0.
- Update `@shivaedev/react` from 0.105.5 to 0.105.6.

## 0.26.5 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.5 to 0.10.6.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/form` from 0.31.2 to 0.31.3.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/react` from 0.105.4 to 0.105.5.

## 0.26.4 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/react` from 0.105.3 to 0.105.4.

## 0.26.3 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.
- Update `@shivaedev/react` from 0.105.2 to 0.105.3.

## 0.26.2 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.
- Update `@shivaedev/react` from 0.105.1 to 0.105.2.

## 0.26.1 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.4 to 0.10.5.
- Update `@shivaedev/environment` from 0.4.0 to 0.4.1.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/form` from 0.31.1 to 0.31.2.
- Update `@shivaedev/http` from 0.26.1 to 0.26.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/react` from 0.105.0 to 0.105.1.

## 0.26.0 - 2026-12-31

### Fixed

- A new personal token no longer says "Copied." because the person copied an earlier one.

### Breaking

- `mcpTools(toolkit, handlers)` from `@shivaedev/mcp/mcpTools.ts` replaces `toolHandlers`. It registers the tools too, and takes the services that the handlers use from their types. Write `mcpTools(NoteTools, handlers)` for `McpServer.toolkit(NoteTools).pipe(Layer.provide(toolHandlers(NoteTools, handlers)))`, and delete `dependencies` from each `Tool.make` that only MCP serves. Handlers that an Effect builds go through `Layer.unwrap`.

## 0.25.3 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.
- Update `@shivaedev/react` from 0.104.0 to 0.104.1.

## 0.25.2 - 2026-12-31

### Changed

- Update `@shivaedev/react` from 0.103.3 to 0.104.0.

## 0.25.1 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.3 to 0.10.4.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/form` from 0.31.0 to 0.31.1.
- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.
- Update `@shivaedev/react` from 0.103.2 to 0.103.3.

## 0.25.0 - 2026-12-28

### Added

- Take a personal token as the bearer at `/mcp`, beside OAuth, in an app that registers `personalTokens`.
- Show `PersonalTokensPanel`, where a person makes, copies and removes their tokens.

### Breaking

- Rename `CopiedAddress` to `CopiedText`; import `@shivaedev/mcp/client/CopiedText.ts` and pass `text` instead of `address`.

## 0.24.3 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.
- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.
- Update `@shivaedev/react` from 0.103.0 to 0.103.1.

## 0.24.2 - 2026-12-26

### Changed

- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.
- Update `@shivaedev/react` from 0.102.1 to 0.103.0.

## 0.24.1 - 2026-12-25

### Changed

- Update `@shivaedev/react` from 0.102.0 to 0.102.1.

## 0.24.0 - 2026-12-25

### Breaking

- An app with an endpoint for AI clients declares its auth once. `mcpProvider()` and `betterAuthMcp` take no `resource`: the endpoint is `/mcp` under `PUBLIC_URL`.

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

## 0.23.6 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.74.0 to 0.75.0.
- Update `@shivaedev/react` from 0.100.0 to 0.101.0.

## 0.23.5 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.24.0 to 0.25.0.
- Update `@shivaedev/identity` from 0.73.0 to 0.74.0.
- Update `@shivaedev/react` from 0.99.0 to 0.100.0.

## 0.23.4 - 2026-12-25

### Changed

- Update `@shivaedev/identity` from 0.72.4 to 0.73.0.
- Update `@shivaedev/react` from 0.98.0 to 0.99.0.

## 0.23.3 - 2026-12-25

### Changed

- Update `@shivaedev/access` from 0.10.2 to 0.10.3.
- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.
- Update `@shivaedev/identity` from 0.72.3 to 0.72.4.
- Update `@shivaedev/react` from 0.97.0 to 0.98.0.

## 0.23.2 - 2026-12-25

### Changed

- Update `@shivaedev/react` from 0.96.0 to 0.97.0.

## 0.23.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.
- Update `@shivaedev/react` from 0.95.0 to 0.96.0.

## 0.23.0 - 2026-12-24

### Added

- `consentPage` takes `can`, your own short lines for what a connected program reads and changes. They stand under "It can", so an app that wrote its own `/consent` route to say this can delete it.
- `betterAuthMcp` takes `instructions`, the rules for the model that hold across your tools. A client gets them when it connects.

### Changed

- The connected apps page is as wide as an account page, 42rem, instead of a narrow strip in a wide window.
- The page also says that what a program reads goes to whoever runs it.

## 0.22.4 - 2026-12-24

### Changed

- A guest who opens the page of `consentPage` reads that connecting a program needs an account of their own. An app that refused guests itself can delete that code.

## 0.22.3 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.
- Update `@shivaedev/react` from 0.93.2 to 0.94.0.

## 0.22.2 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.
- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/react` from 0.93.1 to 0.93.2.

## 0.22.1 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.1 to 0.10.2.
- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/http` from 0.22.1 to 0.22.2.
- Update `@shivaedev/identity` from 0.71.1 to 0.71.2.
- Update `@shivaedev/react` from 0.93.0 to 0.93.1.

## 0.22.0 - 2026-12-24

### Added

- A tool can use `SessionUserWithProviderAccounts`, so an access check that asks for a person's GitHub account works in tools as it does on your pages.

## 0.21.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.70.0 to 0.71.0.
- Update `@shivaedev/react` from 0.91.0 to 0.92.0.

## 0.21.0 - 2026-12-24

### Added

- A ready page at `/connected-apps` gives people the address to add to their assistant and lists the programs they connected, each with Disconnect. Add `connectedAppsPage({ app })` from `@shivaedev/mcp/client/connectedAppsPage.ts` to your client modules, and delete a page of your own that does this.
- Codex and other clients that speak MCP `2025-03-26`, `2025-06-18` or `2025-11-25` can use an app's tools. They signed in and then got a `400`. Such a client works in a session that the next deploy ends: Codex starts a new one by itself, and in a client that does not, people connect again without a new sign-in.

### Changed

- The page that asks whether a program may connect has its own name in the browser tab.

### Fixed

- Two audiences whose tools use different services compile in one `audiences` list.

## 0.20.6 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.
- Update `@shivaedev/react` from 0.90.0 to 0.90.1.

## 0.20.5 - 2026-12-24

### Changed

- Update `@shivaedev/react` from 0.89.1 to 0.90.0.

## 0.20.4 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.
- Update `@shivaedev/react` from 0.89.0 to 0.89.1.

## 0.20.3 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.0 to 0.10.1.
- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/identity` from 0.67.0 to 0.67.1.
- Update `@shivaedev/react` from 0.88.1 to 0.89.0.

## 0.20.2 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.
- Update `@shivaedev/react` from 0.88.0 to 0.88.1.

## 0.20.1 - 2026-12-23

### Fixed

- Quality's `code/unused` accepts `@better-auth/oauth-provider` in an app that imports `@shivaedev/mcp/server/adapters/betterAuth.ts`. The app has to list that package, but with `consentPage` no file of the app imports it any more, so the rule asked to remove it, and removing it stopped the server.

## 0.20.0 - 2026-12-23

### Added

- `consentPage({ app: "Notes" })` from `@shivaedev/mcp/client/consentPage.ts` is the page at `/consent` that asks a person whether a program may use the app as them. It shows no Allow for a request that has expired or that somebody changed.

### Breaking

- `mcpProvider` takes only `resource` and `schema`. Delete `loginPage`, `consentPage`, `scopes`, `allowDynamicClientRegistration` and `allowUnauthenticatedClientRegistration`; they are fixed now, with the sign-in page at `/sign-in` and the question at `/consent`. Delete your own consent page with `answerConsent.ts`, and `oauthProviderClient()` in your auth client, and add `consentPage({ app: "Notes" })` to your client modules.
- Import `mcpProvider` and `betterAuthMcp` from `@shivaedev/mcp/server/adapters/betterAuth.ts` instead of `@shivaedev/mcp/adapters/betterAuth.ts`, and `mcpRoutes` and the type `Audience` from `@shivaedev/mcp/server/routes.ts` instead of `@shivaedev/mcp/routes.ts`. `audienceTools.ts` moved to `@shivaedev/mcp/server/audienceTools.ts` too.

## 0.19.6 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.

## 0.19.5 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.

## 0.19.4 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.

## 0.19.3 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.

## 0.19.2 - 2026-12-23

### Changed

- Update `@shivaedev/access` from 0.9.0 to 0.10.0.
- Update `@shivaedev/identity` from 0.63.1 to 0.64.0.

## 0.19.1 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.

## 0.19.0 - 2026-12-23

### Breaking

- `betterAuthMcp` takes your tools and returns the whole endpoint. Pass it `audiences`, `name` and `version`, and drop your calls of `betterAuthOauthGrants` and `mcpRoutes`. Its `routes` now hold everything, and its `grants` are the Layer for the `services` of your host. The endpoint is served at the path of `resource`. Write `const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", resource, version: "1" })`, then `routes: Layer.mergeAll(mounted.routes, mcp.routes)` and `services: mcp.grants`.

## 0.18.1 - 2026-12-23

### Changed

- The guide tests a tool through `aiClient`, and `audienceTools.ts` registers a list of audiences on any MCP server.

## 0.18.0 - 2026-12-22

### Breaking

- `betterAuthMcp` takes only `mounted` and `resource`. It reads the roles from the mount, so an app that forgot `roles` no longer hides its permission-gated tools from everybody. It also reads the signing keys from the mount instead of fetching the app's own public address over HTTP. Remove `roles` and `jwks` from the call.

## 0.17.0 - 2026-12-22

### Fixed

- A bearer token whose header cannot be read, such as `a.b.c`, answers `401` with the sign-in challenge instead of `503`.

### Breaking

- `mcpRoutes` no longer takes `allowedOrigins`, and the endpoint refuses every request that names an Origin. Remove the option; clients outside a browser are not affected.
- `betterAuthMcp` no longer returns `authenticate`, and `@shivaedev/mcp/InvalidTokenClaim.ts` is gone. Test token refusals over HTTP and read the claim from the logged warning.

## 0.16.3 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.

## 0.16.2 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.
- Update `@shivaedev/identity` from 0.57.1 to 0.58.0.

## 0.16.1 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.

## 0.16.0 - 2026-12-22

### Breaking

- The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.

## 0.15.12 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.

## 0.15.11 - 2026-12-21

### Fixed

- `mcpStdio` writes the redacted cause of a tool's unexpected failure to stderr instead of dropping it, and keeps passing it to any `ErrorReporter` the application provides. Remove an application-installed stderr reporter, which would now print each cause twice.

## 0.15.10 - 2026-12-21

### Changed

- Update `@shivaedev/access` from 0.8.1 to 0.8.2.
- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.
- Update `@shivaedev/identity` from 0.55.8 to 0.56.0.

## 0.15.9 - 2026-12-16

### Changed

- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.

## 0.15.8 - 2026-12-15

### Changed

- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.

## 0.15.7 - 2026-12-15

### Changed

- Update `@shivaedev/identity` from 0.55.5 to 0.55.6.

## 0.15.6 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.

## 0.15.5 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.3 to 0.55.4.

## 0.15.4 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.2 to 0.55.3.

## 0.15.3 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.1 to 0.55.2.

## 0.15.2 - 2026-12-13

### Changed

- Update `@shivaedev/access` from 0.8.0 to 0.8.1.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.

## 0.15.1 - 2026-12-10

### Changed

- Update `@shivaedev/identity` from 0.54.0 to 0.55.0.

## 0.15.0 - 2026-12-09

### Breaking

- `betterAuthMcp` takes the whole mount as `mounted` instead of `auth` and `origin`, and its OAuth endpoints admit the mount's `sessions.origin`. Replace `betterAuthMcp({ auth: mounted.auth, origin, resource })` with `betterAuthMcp({ mounted, resource })` and move any origins you passed as `origin` into the mount's `origin` options.

## 0.14.3 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.53.0 to 0.53.1.

## 0.14.2 - 2026-12-08

### Changed

- `toolHandlers` answers an unexpected failure with `InternalServerError` worded `Something went wrong. Try again.` unless the application gives `appModules` its own `wording.message`, as RPC handlers do.

## 0.14.1 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.51.0 to 0.52.0.

## 0.14.0 - 2026-12-08

### Added

- `toolHandlers(toolkit, handlers)` from `@shivaedev/mcp/toolHandlers.ts` returns a toolkit's native handler Layer with each handler behind the same error boundary as RPC handlers. A retryable infrastructure failure answers as `ServiceUnavailable` and anything else undeclared, defects included, as `InternalServerError`, worded by the application's `BoundaryWording` instead of the failure's own message. Use it in place of `toolkit.toLayer(handlers)`, passing the handler record itself: `toolkit.toLayer(Effect.succeed(Tools.of({ ... })))` becomes `toolHandlers(toolkit, { ... })`. Every tool's failure schema must include both `ServiceUnavailable` and `InternalServerError`, as in `failure: Schema.Union([YourError, ServiceUnavailable, InternalServerError])`; `toolHandlers` does not compile for a tool that leaves either out. A hand-written wrapper that turned infrastructure failures into `ServiceUnavailable` can go.

### Changed

- `betterAuthMcp`'s OAuth authorization server metadata route is served through `fetchRoute`, so it runs under an `Http.fetchRoute` span instead of `Mcp.authorizationMetadata`.

### Breaking

- the `@shivaedev/mcp/adapters/bearer.ts` module is gone, with its `bearer` verifier and `JwksSource` type. Call `authenticate(token)` from the result of `betterAuthMcp` instead: it verifies the token like `bearer` did and also resolves the token's current OAuth grant, so a revoked consent, a banned user or a user the sign-in policy refuses returns `Option.none()`. It returns `Option.some({ user })` instead of the token claims, and fails with the same `InvalidTokenClaim` and `AuthUnavailable`. Pass a custom JWKS source as the `jwks` option of `betterAuthMcp`.

## 0.13.2 - 2026-12-08

### Changed

- Update `@shivaedev/identity` from 0.49.0 to 0.50.0.

## 0.13.1 - 2026-12-08

### Fixed

- The OAuth discovery documents that `betterAuthMcp` serves, `/.well-known/oauth-protected-resource/<path>` and `/.well-known/oauth-authorization-server/<issuer path>`, now answer with `cache-control: no-store`, so applications no longer add that header themselves.

## 0.13.0 - 2026-12-07

### Breaking

- `mcpStdio` returns the server as an Effect instead of a Layer and writes its logs to stderr for the whole run, including toolkit Layer construction. A Layer that fails at startup logs its failure on stderr and fails with `StdioServerFailed`, so `NodeRuntime.runMain` exits with code 1 and no longer prints the failure on stdout, the JSON-RPC stream. Drop `Layer.launch` and `Effect.provideService(Logger.LogToStderr, true)` from the entry point: `mcpStdio(options).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain)`.

## 0.12.4 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.46.0 to 0.47.0.

## 0.12.3 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.12.2 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.45.3 to 0.45.4.

## 0.12.1 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.

## 0.12.0 - 2026-12-07

### Changed

- 401, 403 and 503 refusals answer with problem bodies; a 401 keeps its `WWW-Authenticate` challenge.

### Breaking

- `mcpRoutes` serves every request from one Effect `McpServer` per endpoint and hides each permission-gated audience with `McpServer.visibility`, instead of building a server per request. Toolkit Layers are now built once when the endpoint starts, not on every request, so their services and resources are shared across requests. Supply the application services a toolkit Layer needs with `Layer.provide` on the toolkit or on `mcpRoutes` rather than `HttpRouter.provideRequest`; request-level tool `dependencies` such as `Identity` and `SessionUser` still come from the current request. Because the audiences share one registry, an endpoint where two audiences register a tool, prompt, resource or resource template under the same name or URI now dies when it starts with `DuplicateRegistration` (from `@shivaedev/mcp/DuplicateRegistration.ts`), naming the registration and both audiences; rename one of them.

## 0.11.1 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.2 to 0.7.3.
- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/identity` from 0.45.0 to 0.45.1.

## 0.11.0 - 2026-12-07

### Breaking

- The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.

## 0.10.15 - 2026-12-06

### Changed

- Update `@shivaedev/access` from 0.7.1 to 0.7.2.
- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/identity` from 0.44.4 to 0.44.5.

## 0.10.14 - 2026-11-22

### Changed

- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.

## 0.10.13 - 2026-11-22

### Changed

- Update `@shivaedev/identity` from 0.44.2 to 0.44.3.

## 0.10.12 - 2026-11-21

### Changed

- Update `@shivaedev/access` from 0.7.0 to 0.7.1.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.

## 0.10.11 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.

## 0.10.10 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.

## 0.10.9 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.42.0 to 0.43.0.

## 0.10.8 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.

## 0.10.7 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.40.0 to 0.41.0.

## 0.10.6 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.

## 0.10.5 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.3 to 0.39.0.

## 0.10.4 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.2 to 0.38.3.

## 0.10.3 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.

## 0.10.2 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.38.0 to 0.38.1.

## 0.10.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.37.0 to 0.38.0.

## 0.10.0 - 2026-11-21

### Breaking

- import from `@shivaedev/mcp/InvalidTokenClaim.ts` instead of `@shivaedev/mcp/adapters/InvalidTokenClaim.ts`, which moved out of `adapters/`.

## 0.9.24 - 2026-11-20

### Changed

- Update `@shivaedev/access` from 0.6.6 to 0.7.0.
- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.
- Update `@shivaedev/identity` from 0.35.0 to 0.36.0.

## 0.9.23 - 2026-11-20

### Changed

- Update `@shivaedev/identity` from 0.34.2 to 0.35.0.

## 0.9.22 - 2026-11-20

### Changed

- Update `@shivaedev/identity` from 0.34.1 to 0.34.2.

## 0.9.21 - 2026-11-20

### Changed

- Update `@shivaedev/access` from 0.6.5 to 0.6.6.
- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/identity` from 0.34.0 to 0.34.1.

## 0.9.20 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- a stdio server whose client closes its input interrupts in-flight tools, releases their resources and exits with code 0 instead of 130. An invalid numeric tool argument is reported against Effect 4.1.4's JSON number codec, such as `Expected "Infinity" | "-Infinity" | "NaN"`, instead of `Expected number`.

## 0.9.19 - 2026-11-19

### Changed

- Update `@shivaedev/access` from 0.6.3 to 0.6.4.
- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/identity` from 0.32.3 to 0.33.0.

## 0.9.18 - 2026-11-18

### Changed

- Update `@shivaedev/identity` from 0.32.2 to 0.32.3.

## 0.9.17 - 2026-11-18

### Changed

- Update `@shivaedev/identity` from 0.32.1 to 0.32.2.

## 0.9.16 - 2026-11-18

### Changed

- Update `@shivaedev/identity` from 0.32.0 to 0.32.1.

## 0.9.15 - 2026-11-11

### Changed

- Update `@shivaedev/identity` from 0.31.2 to 0.32.0.

## 0.9.14 - 2026-11-11

### Changed

- Update `@shivaedev/access` from 0.6.2 to 0.6.3.
- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.
- Update `@shivaedev/identity` from 0.31.1 to 0.31.2.

## 0.9.13 - 2026-11-10

### Changed

- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.

## 0.9.12 - 2026-11-08

### Changed

- Update `@shivaedev/access` from 0.6.1 to 0.6.2.
- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.
- Update `@shivaedev/identity` from 0.30.6 to 0.31.0.

## 0.9.11 - 2026-11-08

### Changed

- Update `@shivaedev/identity` from 0.30.5 to 0.30.6.

## 0.9.10 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.4 to 0.30.5.

## 0.9.9 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.3 to 0.30.4.

## 0.9.8 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.

## 0.9.7 - 2026-11-07

### Changed

- Update `@shivaedev/access` from 0.6.0 to 0.6.1.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.

## 0.9.6 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.0 to 0.30.1.

## 0.9.5 - 2026-11-06

### Changed

- Update `@shivaedev/identity` from 0.29.2 to 0.30.0.

## 0.9.4 - 2026-11-06

### Changed

- Update `@shivaedev/identity` from 0.29.1 to 0.29.2.

## 0.9.3 - 2026-11-06

### Changed

- Update `@shivaedev/identity` from 0.29.0 to 0.29.1.

## 0.9.2 - 2026-11-06

### Changed

- Update `@shivaedev/identity` from 0.28.0 to 0.29.0.

## 0.9.1 - 2026-11-05

### Changed

- Update `@shivaedev/identity` from 0.27.0 to 0.28.0.

## 0.9.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. A tool's `dependencies` are request-level in Effect 4.1.0, so `Layer.provide` of the service no longer satisfies them. Supply them through `McpServer.middleware<{ provides: Service }>()((effect) => Effect.provideService(effect, Service, value)).layer` provided to the tools layer.

## 0.8.5 - 2026-11-05

### Changed

- Update `@shivaedev/identity` from 0.26.2 to 0.26.3.

## 0.8.4 - 2026-11-05

### Changed

- Update `@shivaedev/identity` from 0.26.1 to 0.26.2.

## 0.8.3 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.26.0 to 0.26.1.

## 0.8.2 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.8.1 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.24.0 to 0.25.0.

## 0.8.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.7.1 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.23.0 to 0.23.1.

## 0.7.0 - 2026-11-04

### Added

- Serve native Effect toolkit layers over stdio with `mcpStdio` from `@shivaedev/mcp/stdio.ts`. The server scope owns the transport and tool handlers, including cancellation and resource cleanup.

## 0.6.3 - 2026-11-03

### Changed

- Update `@shivaedev/identity` from 0.22.0 to 0.22.1.

## 0.6.2 - 2026-11-03

### Changed

- Update `@shivaedev/identity` from 0.21.0 to 0.22.0.

## 0.6.1 - 2026-11-03

### Changed

- Update `@shivaedev/access` from 0.4.0 to 0.4.1.
- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.
- Update `@shivaedev/identity` from 0.20.0 to 0.21.0.

## 0.6.0 - 2026-11-03

### Added

- Expose `authenticate` from `betterAuthMcp` so applications can distinguish an `InvalidTokenClaim` failure, with its claim name, from a refused OAuth grant. Missing or malformed required claims produce a claim diagnostic; MCP HTTP requests keep their unauthorized resource challenge.

### Fixed

- Admit a member's MCP client once their temporary ban expires, including before they sign in on the web again.
- Revoked MCP tokens stay refused after new consent. Removing `mcp` from a live grant’s scopes refuses its tokens on the next request.

### Breaking

- The MCP OAuth session policy refuses requests carrying a Cookie header, including those with a valid bearer token. Send MCP bearer credentials without cookies; keep browser cookies on cookie-authenticated RPC routes.
- The exported `bearer` verifier now fails with `InvalidTokenClaim` for missing or invalid claims instead of returning `Option.none()`. Consumers of this verifier must handle the typed failure and can read its `claim` field. The session Layer continues to answer these tokens with the unauthorized resource challenge.
- MCP tokens now carry a `grant_id` that references the exact Better Auth `oauthConsent` row. Tokens issued before this change lack that reference and are refused; clients must authorize again to obtain new access tokens. Existing refresh tokens can obtain grant-bound access tokens while their consent remains live.

## 0.5.0 - 2026-11-02

### Breaking

- MCP no longer returns `revokeClient` or `revokeAllClients` from `betterAuthMcp`. Read `OauthGrants` from `@shivaedev/identity/server/oauthGrants.ts` in an Effect and call those methods on the service. Provide `betterAuthOauthGrants({ auth: mounted.auth, admitsUser: mounted.admitsUser })` to that Effect and to `betterAuthMcp`; remove the latter's `admitsUser` option. Applications continue to authorize grant management operations.

## 0.4.0 - 2026-11-02

### Added

- Identity mounts expose `admitsUser(userId)` to check the current sign-in policy for authenticated users on other transports, without caching rule verdicts.

### Fixed

- Serve OAuth discovery at the configured issuer's discovery path, including custom and root issuers.
- Keep OAuth metadata rejections in the typed `AuthUnavailable` channel and retain the original cause of configuration, metadata and grant failures.
- Accept case-insensitive bearer authorization schemes.
- Identity checks with a zero recheck interval start an independent rule lookup even while another check for the same account is pending.

### Breaking

- MCP's `betterAuthMcp` requires `admitsUser`. Pass `admitsUser: mounted.admitsUser` from `betterAuthMount` alongside `auth: mounted.auth`. Each MCP request refuses users denied by the identity sign-in policy; existing tokens follow admission changes on the next request.

## 0.3.0 - 2026-11-01

### Changed

- Identity operation spans use the `Identity` prefix, including `Identity.resolveSession` and `Identity.betterAuthSession`. Adjust trace queries that used `Platform` or `PlatformRpc` names.

### Breaking

- Identity reads `SessionPolicy` from the Effect environment. Import the service from `@shivaedev/identity/server/SessionPolicy.ts` and construct one `Layer.succeed(SessionPolicy, { origin, provider, roles, streamRevalidationInterval })`, omitting optional fields as needed. Replace `SessionPolicy<TSession>` annotations with `SessionPolicy["Service"]`; provider-specific types remain on `SessionProvider<TSession>`. Remove policy arguments from session middleware constructors, `resolveSession`, `withSessionUser`, `permissionLayer`, `permissionRoute`, session lookup, rechecks and stream revalidation; provide the policy Layer to the composed readers. Profiles and provider accounts are decoded at their middleware boundaries from the shared provider.
- Server's `appHost` `sessions` option accepts that Layer and supplies it to middleware, application routes, sockets and change subscriptions. Wrap the previous policy object in `Layer.succeed(SessionPolicy, policy)`. Remove the session-shape generic from host option and factory types, and remove the policy argument from `hostChanges` and `bearerSocketRpc`.
- Admin uses identity's `SessionPolicy` directly. Replace `AdminSessions` imports and Layers with the identity service, and provide the policy once through the host instead of separately to admin handlers and documents.
- MCP's `mcpRoutes` reads `SessionPolicy` from the environment. Remove its `sessions` option and the session-shape generic from `McpOptions`; `betterAuthMcp` now returns `sessions` as a policy Layer, which can be passed to the host or supplied to MCP routes with `HttpRouter.provideRequest(oauth.sessions)` when the host also serves cookie-authenticated RPC.

## 0.2.4 - 2026-11-01

### Changed

- Update `@shivaedev/access` from 0.3.4 to 0.3.5.
- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.
- Update `@shivaedev/identity` from 0.15.0 to 0.16.0.

## 0.2.3 - 2026-11-01

### Changed

- Update `@shivaedev/identity` from 0.14.0 to 0.15.0.

## 0.2.2 - 2026-10-31

### Changed

- Update `@shivaedev/identity` from 0.13.0 to 0.14.0.

## 0.2.1 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.3 to 0.3.4.
- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.
- Update `@shivaedev/identity` from 0.12.0 to 0.13.0.

## 0.2.0 - 2026-10-31

### Added

- Return `revokeClient(userId, clientId)` and `revokeAllClients(userId)` Effects from `betterAuthMcp` to delete consent and stored access and refresh tokens.
- Allow provider `scopes`, including `offline_access`, and an in-process `jwks` source for token verification.

### Fixed

- Refuse banned users and access tokens whose client consent no longer exists with the MCP unauthorized resource challenge.

### Breaking

- Custom Better Auth wrappers passed to `betterAuthMcp` must expose the native context's adapter as well as its user lookup. Pass the full Better Auth instance. Custom signed tokens must identify their OAuth client and have stored consent for that user and client.

## 0.1.11 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.2 to 0.3.3.
- Update `@shivaedev/errors` from 0.2.0 to 0.3.0.
- Update `@shivaedev/identity` from 0.11.0 to 0.11.1.

## 0.1.10 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.1 to 0.3.2.
- Update `@shivaedev/errors` from 0.1.3 to 0.2.0.
- Update `@shivaedev/identity` from 0.10.1 to 0.11.0.

## 0.1.9 - 2026-10-31

### Changed

- Update `@shivaedev/identity` from 0.10.0 to 0.10.1.

## 0.1.8 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.1.7 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.6 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.5 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.4 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.3 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.1.1 - 2026-10-30

### Fixed

- Return 503 without an OAuth restart challenge when bearer verification cannot reach the JWKS service, and log verification failures with secrets redacted. Invalid and expired tokens still receive 401.

## 0.1.0 - 2026-10-30

### Added

- Serve native Effect toolkits on the application host with request identity and permission-based audiences through `@shivaedev/mcp`.
- Connect MCP clients through Better Auth OAuth, with protected-resource discovery and authorization challenges. Install the optional OAuth provider peer to use the edge adapter.

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.
