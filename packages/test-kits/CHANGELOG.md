# Changelog

## 0.74.0 - 2027-01-02

### Added

- `aiClient` takes the calling program as a third argument, and is Claude without it.

### Breaking

- `installedPhone` takes no `client`. Give it `start`, a function that answers a Layer which opens the app. `react/adapters/openedApp.ts` is gone; `openedApp` comes from `ui/openedApp.ts`.

## 0.73.4 - 2027-01-02

### Changed

- Update `@shivaedev/admin` from 0.58.10 to 0.58.11.
- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/email` from 0.22.11 to 0.22.12.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/mcp` from 0.28.10 to 0.28.11.
- Update `@shivaedev/native` from 0.30.0 to 0.31.0.
- Update `@shivaedev/photos` from 0.4.10 to 0.4.11.
- Update `@shivaedev/react` from 0.110.2 to 0.110.3.
- Update `@shivaedev/server` from 0.89.1 to 0.89.2.
- Update `@shivaedev/test-story` from 0.81.14 to 0.81.15.
- Update `@shivaedev/webhooks` from 0.19.14 to 0.19.15.

## 0.73.3 - 2027-01-02

### Changed

- Update `@shivaedev/admin` from 0.58.9 to 0.58.10.
- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/discord` from 0.12.10 to 0.12.11.
- Update `@shivaedev/email` from 0.22.10 to 0.22.11.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/files` from 0.1.9 to 0.1.10.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.
- Update `@shivaedev/mcp` from 0.28.9 to 0.28.10.
- Update `@shivaedev/native` from 0.29.7 to 0.30.0.
- Update `@shivaedev/photos` from 0.4.9 to 0.4.10.
- Update `@shivaedev/react` from 0.110.1 to 0.110.2.
- Update `@shivaedev/server` from 0.89.0 to 0.89.1.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.
- Update `@shivaedev/test-sql` from 0.38.10 to 0.38.11.
- Update `@shivaedev/test-story` from 0.81.13 to 0.81.14.
- Update `@shivaedev/webhooks` from 0.19.13 to 0.19.14.

## 0.73.2 - 2027-01-02

### Changed

- The guides run the jobs of a story with `host.jobs`.
- The stories of an app don't start when a table has both `owner` and `sharedWith`, such as the members of a flat, and no registration says with `beforeAccountDeletion` what becomes of the group when an account is deleted. An app where nothing has to happen writes `beforeAccountDeletion: () => Effect.void`.
- `unreadableColors` checks that new color of a main button, so white words on a green such as `#0f766e` pass. Dark words on a middling color may now be refused in light mode, and white words in dark mode.
- `unreadableColors` no longer checks words on a tint of `--input` in light mode, where no control draws one, so `--input` may be dark enough for an edge that everybody sees.

## 0.73.1 - 2027-01-01

### Changed

- Update `@shivaedev/admin` from 0.58.7 to 0.58.8.
- Update `@shivaedev/client` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/email` from 0.22.8 to 0.22.9.
- Update `@shivaedev/identity` from 0.90.0 to 0.91.0.
- Update `@shivaedev/jobs` from 0.69.8 to 0.69.9.
- Update `@shivaedev/mcp` from 0.28.7 to 0.28.8.
- Update `@shivaedev/native` from 0.29.5 to 0.29.6.
- Update `@shivaedev/photos` from 0.4.7 to 0.4.8.
- Update `@shivaedev/react` from 0.109.7 to 0.110.0.
- Update `@shivaedev/server` from 0.88.0 to 0.88.1.
- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.
- Update `@shivaedev/test-sql` from 0.38.8 to 0.38.9.
- Update `@shivaedev/test-story` from 0.81.11 to 0.81.12.
- Update `@shivaedev/webhooks` from 0.19.11 to 0.19.12.

## 0.73.0 - 2027-01-01

### Changed

- `installedPhone` starts the `startPhone` of an app on Effect UI as it is, and waits for its client by itself: leave `client` out and write `start: startPhone`. Before, a story had to build the Layer and give back an `unmount` that did nothing. An app on React changes nothing.
- `startedHost` checks once in each test worker that an account can be deleted, instead of at the start of every story.

### Fixed

- A screen story waits until a dialog has closed and the focus has found its new place. Both take some frames, and a story on a fast page could read the page before them. A page has now also noticed a lost connection by the time the story goes on, so what is sent after it fails with "Could not reach …" instead of "The connection broke before the answer came."
- A screen story no longer waits until its time is over when the last thing that the app did was to load code for later. On a phone every story of a visitor could end that way.

### Breaking

- `liveHost` of `contract/liveMemoryProtocol.ts` returns the group and its handlers and no Effect. Where a test kit wrote `Layer.unwrap(Effect.map(liveHost(…), (host) => …))`, it writes `const host = liveHost(…)`.

## 0.72.1 - 2027-01-01

### Fixed

- A story that waits for its screen while the person's session ends no longer fails now and then with "All fibers interrupted without error".

## 0.72.0 - 2027-01-01

### Added

- A test that starts your app with `startedHost` fails when no unique constraint backs the key of a repository or its `conflictColumns`, and when two models describe one table. It names the table, the constraints it has and the repair.
- A test that starts your app with `startedHost` fails when a table has a column named like the owner of another table, such as `user_id`, but neither an `owner` mark nor a foreign key. Until now its rows stayed when the person deleted their account, and nothing told you.

## 0.71.0 - 2027-01-01

### Added

- A test that starts your app with `startedHost` fails when a column points at a person and deleting their account would not reach it. It names the column and the repair. Until now only an app with a story of its own for this learned of it, so delete that story.
- `appTestDatabase` fails when your migrations lack a column that the sign-in needs.

### Fixed

- Photos and whatever else waits until it is on the screen now show in the stories of an Effect UI app. An app that removed `IntersectionObserver` in its own kit can delete that.

## 0.70.0 - 2027-01-01

### Added

- The `user` of `host.signedIn` has the role and the permissions of the person, so `aiClient` answers a tool that asks for a permission.

### Fixed

- `host.timePasses` also runs the schedules and jobs that came due in the story's worker.

## 0.69.0 - 2027-01-01

### Added

- A page that `openedApp` opens on Effect UI can hold back an answer of the server with `holds`, as one on React can.
- `fakeCamera` gives a story a camera and what stands in front of it.

### Fixed

- On Effect UI, a page goes on while a story holds back the answer to a command, instead of waiting until the story times out.
- `installedPhone` works in an app on Effect UI whose install still holds `react` as the peer of another package.
- On Effect UI, a phone that `installedPhone` opens waits until the page's own components are done, as `openedApp` does.
- The theme story no longer asks that `--ring` stays readable at half its strength. Every control draws a solid outline in that colour, so a colour of your own passes as soon as the outline itself stands out.
- On Effect UI, "back" works in a story after `page.visits(…)`.
- `installedPhone`, `phoneSteps` and `pickFiles` no longer need React in an app on Effect UI.

## 0.68.0 - 2027-01-01

### Added

- `host.signedIn("alice", { timezone: "Asia/Tokyo" })` says where somebody lives. Without it they live by UTC, so a story that asks for a day no longer depends on the zone of the computer that runs it.
- `fakeMicrophone` gives a story a microphone, and `fakeHaptics` counts the vibrations.
- `fakeClipboard` shows a story what was copied.
- `themeStory` from `theme/adapters/story.ts` is the story kit that checks an app's colors. Delete your own `themeStyles.ts` or `theme.ts`, and write `themeStory(new URL("./main.css", import.meta.url))` in `themes.spec.ts`. Your own text colors go into `unreadableColors(["highlight"])`, and `contrast` measures one pair.

### Fixed

- `appTestDatabase` no longer asks for an index on the job queue's own tables in an app that gives the queue a schema of another name.
- `sync()` on the page of a second person waits for what somebody else has written. It returned at once, so a story could look too early.

## 0.67.0 - 2027-01-01

### Added

- `installedPhone` has `signInPage()` and `leavesSignInPage(link?)`, for a story in which somebody goes to a provider's page and comes back.

### Fixed

- `settle()` waits for the queries of a page that a visitor sees, and a second window in one story no longer shares the ids of its fields with the first.
- A story may call `settle()` while a question of `asks` is open. The title of the question no longer counts as a second `h1` of the page.
- The photo picker of a story may be closed without a photo.
- `personSets("unasked")` makes the phone a new one that never asked, and `personAnswers` waits for the question.

### Breaking

- `appTestDatabase` fails when a table has a foreign key with `on delete cascade` and no index that starts with that column. Add a migration with the `create index` line of the message. Without the index PostgreSQL reads the whole table for each person's list: in a load test with 60,000 notes it used a full processor for 300 open pages, and 6 % with the index.

## 0.66.0 - 2026-12-31

### Breaking

- A story of an app on Effect UI stops where a page does not have one `main` and one `h1`, or several unnamed menus, and says what to write.

## 0.65.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.56.1 to 0.56.2.
- Update `@shivaedev/client` from 0.3.0 to 0.4.0.
- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/discord` from 0.12.5 to 0.12.6.
- Update `@shivaedev/email` from 0.20.3 to 0.21.0.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/files` from 0.1.4 to 0.1.5.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/jobs` from 0.69.0 to 0.69.1.
- Update `@shivaedev/mcp` from 0.27.2 to 0.27.3.
- Update `@shivaedev/native` from 0.25.1 to 0.25.2.
- Update `@shivaedev/photos` from 0.3.15 to 0.3.16.
- Update `@shivaedev/react` from 0.108.0 to 0.108.1.
- Update `@shivaedev/server` from 0.84.1 to 0.84.2.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.
- Update `@shivaedev/test-sql` from 0.38.0 to 0.38.1.
- Update `@shivaedev/test-story` from 0.81.1 to 0.81.2.
- Update `@shivaedev/webhooks` from 0.19.2 to 0.19.3.

## 0.65.0 - 2026-12-31

### Added

- `openedApp` from `ui/openedApp.ts` opens a whole app on Effect UI in a story, against a running host.

### Fixed

- A story whose session ends while the screen syncs goes on with the page that follows. `sync()` failed there with "All fibers interrupted without error" when the page left before the sync was answered.

## 0.64.0 - 2026-12-31

### Added

- `mountedApp` opens an app on Effect UI at an address in the page of a story.

## 0.63.4 - 2026-12-31

### Changed

- `@shivaedev/client` is a peer beside `@shivaedev/react`.
- Learn an app's queues from that read.
- It no longer depends on `@shivaedev/test`.

## 0.63.3 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.8 to 0.55.0.
- Update `@shivaedev/discord` from 0.12.4 to 0.12.5.
- Update `@shivaedev/email` from 0.19.14 to 0.20.0.
- Update `@shivaedev/files` from 0.1.3 to 0.1.4.
- Update `@shivaedev/identity` from 0.81.0 to 0.82.0.
- Update `@shivaedev/jobs` from 0.67.2 to 0.68.0.
- Update `@shivaedev/mcp` from 0.26.5 to 0.26.6.
- Update `@shivaedev/native` from 0.24.7 to 0.24.8.
- Update `@shivaedev/photos` from 0.3.11 to 0.3.12.
- Update `@shivaedev/react` from 0.105.5 to 0.105.6.
- Update `@shivaedev/server` from 0.81.4 to 0.82.0.
- Update `@shivaedev/sql` from 0.78.0 to 0.78.1.
- Update `@shivaedev/test-sql` from 0.37.2 to 0.37.3.
- Update `@shivaedev/test-story` from 0.79.11 to 0.79.12.
- Update `@shivaedev/webhooks` from 0.18.8 to 0.19.0.

## 0.63.2 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.7 to 0.54.8.
- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/discord` from 0.12.3 to 0.12.4.
- Update `@shivaedev/email` from 0.19.13 to 0.19.14.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/files` from 0.1.2 to 0.1.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.
- Update `@shivaedev/mcp` from 0.26.4 to 0.26.5.
- Update `@shivaedev/native` from 0.24.6 to 0.24.7.
- Update `@shivaedev/photos` from 0.3.10 to 0.3.11.
- Update `@shivaedev/react` from 0.105.4 to 0.105.5.
- Update `@shivaedev/server` from 0.81.3 to 0.81.4.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.
- Update `@shivaedev/test-sql` from 0.37.1 to 0.37.2.
- Update `@shivaedev/test-story` from 0.79.10 to 0.79.11.
- Update `@shivaedev/webhooks` from 0.18.7 to 0.18.8.

## 0.63.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.6 to 0.54.7.
- Update `@shivaedev/email` from 0.19.12 to 0.19.13.
- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.
- Update `@shivaedev/mcp` from 0.26.3 to 0.26.4.
- Update `@shivaedev/native` from 0.24.5 to 0.24.6.
- Update `@shivaedev/photos` from 0.3.9 to 0.3.10.
- Update `@shivaedev/react` from 0.105.3 to 0.105.4.
- Update `@shivaedev/server` from 0.81.2 to 0.81.3.
- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.
- Update `@shivaedev/test-sql` from 0.37.0 to 0.37.1.
- Update `@shivaedev/test-story` from 0.79.9 to 0.79.10.
- Update `@shivaedev/webhooks` from 0.18.6 to 0.18.7.

## 0.63.0 - 2026-12-31

### Changed

- `host.signedIn("alice")` gives the same person every time a story asks for her, so a kit no longer keeps a list of who is signed in. The second call used to fail, because her address was taken.

### Breaking

- `openedApp` takes the host's `origin` in place of its `baseUrl`. A host from `startedHost` has both, so only a host of your own needs the field. A page of an app with `behindProxy` is now signed in.

## 0.62.2 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.4 to 0.54.5.
- Update `@shivaedev/email` from 0.19.10 to 0.19.11.
- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.
- Update `@shivaedev/mcp` from 0.26.1 to 0.26.2.
- Update `@shivaedev/native` from 0.24.3 to 0.24.4.
- Update `@shivaedev/photos` from 0.3.7 to 0.3.8.
- Update `@shivaedev/react` from 0.105.1 to 0.105.2.
- Update `@shivaedev/server` from 0.81.0 to 0.81.1.

## 0.62.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.3 to 0.54.4.
- Update `@shivaedev/changes` from 0.20.0 to 0.20.1.
- Update `@shivaedev/contract` from 0.84.1 to 0.84.2.
- Update `@shivaedev/discord` from 0.12.2 to 0.12.3.
- Update `@shivaedev/email` from 0.19.9 to 0.19.10.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/files` from 0.1.1 to 0.1.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/jobs` from 0.66.3 to 0.67.0.
- Update `@shivaedev/mcp` from 0.26.0 to 0.26.1.
- Update `@shivaedev/native` from 0.24.2 to 0.24.3.
- Update `@shivaedev/photos` from 0.3.6 to 0.3.7.
- Update `@shivaedev/react` from 0.105.0 to 0.105.1.
- Update `@shivaedev/server` from 0.80.10 to 0.81.0.
- Update `@shivaedev/sql` from 0.77.0 to 0.77.1.
- Update `@shivaedev/test` from 0.23.0 to 0.23.1.
- Update `@shivaedev/test-sql` from 0.36.15 to 0.36.16.
- Update `@shivaedev/test-story` from 0.79.7 to 0.79.8.
- Update `@shivaedev/webhooks` from 0.18.5 to 0.18.6.

## 0.62.0 - 2026-12-31

### Added

- `openedApp({ App, host, modules, route, visitor })` from `@shivaedev/test-kits/react/adapters/openedApp.ts` opens the whole app in a story as one visitor's browser, with a driver that settles and syncs, and with replies that the story can hold. Delete the kit code that connects `domFetch`, `makeAuth`, `clientApp`, `connectionActivity` and `render`. The page's timers follow the story's clock, so a story that waited in real time for a search box or a retry now lets the time pass with `TestClock.adjust`.
- `startedHost` opens few database connections and takes `replacements`. Delete the copy of your app with a lower `maxConnections` and the code that puts the replacements in.
- `startedWorker(app, { env, replacements })` from `@shivaedev/test-kits/host/startedWorker.ts` starts the app's worker in a story. With `replacements: mail.mailerLayer` from `inbox()` it sends its emails to the story, so a story no longer builds a worker by hand or acts as a deployment to read them.
- `untilLogged` of a started host or worker waits for something it logs.

### Breaking

- `startedHost` takes the app and its web options instead of a composed host, and reads the sign-in from the app. Write `startedHost(app, web, { behindProxy, env })` for `startedHost(webHost(app, web), { auth, behindProxy, env })`. A host that migrated its database as it started runs `storyMigration(app, url)` from `@shivaedev/test-kits/host/storyMigration.ts` first, or uses `appTestDatabase(app)`.

## 0.61.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.1 to 0.54.2.
- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.
- Update `@shivaedev/email` from 0.19.7 to 0.19.8.
- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.
- Update `@shivaedev/mcp` from 0.25.2 to 0.25.3.
- Update `@shivaedev/native` from 0.24.0 to 0.24.1.
- Update `@shivaedev/photos` from 0.3.4 to 0.3.5.
- Update `@shivaedev/server` from 0.80.8 to 0.80.9.
- Update `@shivaedev/test-story` from 0.79.5 to 0.79.6.

## 0.61.0 - 2026-12-31

### Added

- `fakePush` says what Android's settings list with `kindsInSettings` and how often the app opened them with `settingsOpened`. `opensSettings: false` is an older store build.

## 0.60.4 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.0 to 0.54.1.
- Update `@shivaedev/mcp` from 0.25.1 to 0.25.2.
- Update `@shivaedev/native` from 0.22.0 to 0.23.0.
- Update `@shivaedev/photos` from 0.3.3 to 0.3.4.
- Update `@shivaedev/server` from 0.80.7 to 0.80.8.

## 0.60.3 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.53.6 to 0.54.0.
- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/discord` from 0.12.1 to 0.12.2.
- Update `@shivaedev/email` from 0.19.6 to 0.19.7.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/files` from 0.1.0 to 0.1.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.
- Update `@shivaedev/jobs` from 0.66.2 to 0.66.3.
- Update `@shivaedev/mcp` from 0.25.0 to 0.25.1.
- Update `@shivaedev/native` from 0.21.0 to 0.22.0.
- Update `@shivaedev/photos` from 0.3.2 to 0.3.3.
- Update `@shivaedev/server` from 0.80.6 to 0.80.7.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.
- Update `@shivaedev/test-sql` from 0.36.14 to 0.36.15.
- Update `@shivaedev/test-story` from 0.79.4 to 0.79.5.
- Update `@shivaedev/webhooks` from 0.18.4 to 0.18.5.

## 0.60.2 - 2026-12-30

### Changed

- Update `@shivaedev/email` from 0.19.5 to 0.19.6.
- Update `@shivaedev/native` from 0.20.5 to 0.21.0.
- Update `@shivaedev/server` from 0.80.5 to 0.80.6.

## 0.60.1 - 2026-12-28

### Changed

- Update `@shivaedev/admin` from 0.53.5 to 0.53.6.
- Update `@shivaedev/email` from 0.19.4 to 0.19.5.
- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.
- Update `@shivaedev/mcp` from 0.24.3 to 0.25.0.
- Update `@shivaedev/native` from 0.20.4 to 0.20.5.
- Update `@shivaedev/photos` from 0.3.1 to 0.3.2.
- Update `@shivaedev/server` from 0.80.4 to 0.80.5.
- Update `@shivaedev/webhooks` from 0.18.3 to 0.18.4.

## 0.60.0 - 2026-12-26

### Added

- Keep an app's files in memory with `memoryFiles()` in place of a bucket.

## 0.59.5 - 2026-12-26

### Changed

- Update `@shivaedev/admin` from 0.53.3 to 0.53.4.
- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/email` from 0.19.2 to 0.19.3.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.
- Update `@shivaedev/mcp` from 0.24.1 to 0.24.2.
- Update `@shivaedev/native` from 0.20.2 to 0.20.3.
- Update `@shivaedev/photos` from 0.2.1 to 0.3.0.
- Update `@shivaedev/server` from 0.80.2 to 0.80.3.
- Update `@shivaedev/test-story` from 0.79.3 to 0.79.4.

## 0.59.4 - 2026-12-26

### Changed

- Update `@shivaedev/server` from 0.80.1 to 0.80.2.

## 0.59.3 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.2 to 0.53.3.
- Update `@shivaedev/mcp` from 0.24.0 to 0.24.1.
- Update `@shivaedev/native` from 0.20.1 to 0.20.2.
- Update `@shivaedev/photos` from 0.2.0 to 0.2.1.
- Update `@shivaedev/server` from 0.80.0 to 0.80.1.

## 0.59.2 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.1 to 0.53.2.
- Update `@shivaedev/changes` from 0.19.0 to 0.20.0.
- Update `@shivaedev/contract` from 0.81.0 to 0.81.1.
- Update `@shivaedev/email` from 0.19.1 to 0.19.2.
- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/jobs` from 0.66.1 to 0.66.2.
- Update `@shivaedev/mcp` from 0.23.6 to 0.24.0.
- Update `@shivaedev/native` from 0.20.0 to 0.20.1.
- Update `@shivaedev/photos` from 0.1.11 to 0.2.0.
- Update `@shivaedev/server` from 0.79.0 to 0.80.0.
- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.
- Update `@shivaedev/test-sql` from 0.36.13 to 0.36.14.
- Update `@shivaedev/test-story` from 0.79.2 to 0.79.3.
- Update `@shivaedev/webhooks` from 0.18.1 to 0.18.2.

## 0.59.1 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.0 to 0.53.1.
- Update `@shivaedev/discord` from 0.11.6 to 0.12.0.
- Update `@shivaedev/email` from 0.19.0 to 0.19.1.
- Update `@shivaedev/identity` from 0.74.0 to 0.75.0.
- Update `@shivaedev/jobs` from 0.66.0 to 0.66.1.
- Update `@shivaedev/mcp` from 0.23.5 to 0.23.6.
- Update `@shivaedev/native` from 0.19.0 to 0.20.0.
- Update `@shivaedev/photos` from 0.1.10 to 0.1.11.
- Update `@shivaedev/server` from 0.78.0 to 0.79.0.
- Update `@shivaedev/sql` from 0.74.0 to 0.75.0.
- Update `@shivaedev/test-sql` from 0.36.12 to 0.36.13.
- Update `@shivaedev/test-story` from 0.79.1 to 0.79.2.
- Update `@shivaedev/webhooks` from 0.18.0 to 0.18.1.

## 0.59.0 - 2026-12-25

### Added

- `fakeStore({ app, country: "DE" })` is an App Store that has the app in that country alone.

### Changed

- stories that wait for jobs run up to a fifth faster. A wait reads all queues with one query and wakes only the workers that have a job to run.

### Breaking

- `fakeGitHubApp` takes no `prefix`. Its routes start at the root, as on GitHub.
- `trigger` needs only the schedule's `name`. Delete `scheduleOptions` from an object you build by hand.
- `fakeStore` no longer has `downloads(share)`, because no screen shows the progress. Remove the call; `personAccepts()` starts the download and `finishesDownload()` ends it.

## 0.58.0 - 2026-12-25

### Breaking

- `fakeGitHubApp` no longer takes `installations`, and no token request has the outcome `"not found"`. Leave the option out: every installation exists. For a story in which one is missing, script the 404 on `github.server` for the route `token`.
- The Discord fake has no `denyGuild`, `outage`, `archiveThread` and `thread` any more. Use `denyChannel` for a refused channel, script a 503 on `discord.server` for an outage, seed an archived thread with `addThread({ archivedAt, … })`, and read a thread through the bot's own request.
- The GitHub fake has no `unsuspend` and no `tokenLifetime` option any more. Call `setTokenLifetime(duration)` in place of the option.

## 0.57.2 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.50.8 to 0.51.0.
- Update `@shivaedev/contract` from 0.79.1 to 0.79.2.
- Update `@shivaedev/discord` from 0.11.4 to 0.11.5.
- Update `@shivaedev/email` from 0.17.9 to 0.18.0.
- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/identity` from 0.72.3 to 0.72.4.
- Update `@shivaedev/jobs` from 0.63.1 to 0.64.0.
- Update `@shivaedev/mcp` from 0.23.2 to 0.23.3.
- Update `@shivaedev/native` from 0.18.6 to 0.18.7.
- Update `@shivaedev/photos` from 0.1.7 to 0.1.8.
- Update `@shivaedev/server` from 0.76.4 to 0.76.5.
- Update `@shivaedev/sql` from 0.72.1 to 0.73.0.
- Update `@shivaedev/test-sql` from 0.36.10 to 0.36.11.
- Update `@shivaedev/test-story` from 0.78.0 to 0.78.1.
- Update `@shivaedev/webhooks` from 0.17.12 to 0.17.13.

## 0.57.1 - 2026-12-25

### Fixed

- `connectedAssistant` answers in a DOM story while the person's page is open. Its calls went through the page and brought the person's session cookie, so the endpoint refused them with `MCP HTTP status 401`.

## 0.57.0 - 2026-12-24

### Added

- Stories about photos have a kit. `photoPicker` chooses photos in a field of the page, `sentPhoto(visitor)` sends one and returns its id, and `samplePhoto` is a real JPEG. An app can delete its own canvas, file picker and upload.

## 0.56.4 - 2026-12-24

### Changed

- Update `@shivaedev/test-story` from 0.77.0 to 0.77.1.

## 0.56.3 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.5 to 0.50.6.
- Update `@shivaedev/email` from 0.17.6 to 0.17.7.
- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.
- Update `@shivaedev/mcp` from 0.22.4 to 0.23.0.
- Update `@shivaedev/native` from 0.18.3 to 0.18.4.
- Update `@shivaedev/server` from 0.76.1 to 0.76.2.
- Update `@shivaedev/test-story` from 0.76.1 to 0.77.0.

## 0.56.2 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.4 to 0.50.5.
- Update `@shivaedev/email` from 0.17.5 to 0.17.6.
- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.
- Update `@shivaedev/mcp` from 0.22.3 to 0.22.4.
- Update `@shivaedev/native` from 0.18.2 to 0.18.3.
- Update `@shivaedev/server` from 0.76.0 to 0.76.1.

## 0.56.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.3 to 0.50.4.
- Update `@shivaedev/email` from 0.17.4 to 0.17.5.
- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.
- Update `@shivaedev/mcp` from 0.22.2 to 0.22.3.
- Update `@shivaedev/native` from 0.18.1 to 0.18.2.
- Update `@shivaedev/server` from 0.75.3 to 0.76.0.
- Update `@shivaedev/test-sql` from 0.36.9 to 0.36.10.
- Update `@shivaedev/test-story` from 0.76.0 to 0.76.1.

## 0.56.0 - 2026-12-24

### Fixed

- `makePgBossTesting().timePasses` no longer waits for a queue that only another runtime works, which ended in `PgBossWaitError` after 20 seconds.

### Breaking

- The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`.
- The jobs of a `startedHost` follow the story's clock, and `host.timePasses` runs those that came due before it returns. It fails with `JobsCrashed` when one of them crashed. A host in a kit's `layer` still runs in real time, because it starts before any story. To move an app:
  - Delete a verb that sends a waiting job again so that it runs now, and call `host.timePasses` with the time the job waits. A story that let more time pass than a job waits now sees what the job did, so let it pass less.
  - Give `clock` to the `makePgBossTesting` of a separate worker in the same story: `makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) })`.
  - Replace a host starter of your own that calls `makePgBossTesting` itself with `startedHost(webHost(app, web), { auth, behindProxy, env })`. Delete its database lookup, `ConfigProvider`, port, sign-in secret, log recorder, address check, `clock` option and proxy headers. Your connection limit and `replacements` go into the app you hand to `webHost`, your settings into `env`, where `undefined` leaves one out, and a `ProcessConfigProvider` goes around the host with `Layer.provide`. Wrap your own `forwardingProxy` around `host.baseUrl` when people reach the app at another address.

## 0.55.0 - 2026-12-24

### Added

- `connectedAssistant(baseUrl, person)` from `mcp/assistant.ts` lets a signed-in person connect Claude to the running app and allow it, and then calls the app's tools over HTTP. `assistantAsks(person)` stops at the consent page and gives its path.
- `sessionLogin(cookies)` from `identity/sessionCookie.ts` reads the login that `installedPhone` takes out of a minted session's cookies.
- `phoneOf(engine)` from `native/adapters/phoneOf.ts` is the phone that a trait installed, and fails the story when there is none.

## 0.54.0 - 2026-12-24

### Added

- `aiClient` accepts a person with `providerAccounts`.
- `host.timePasses(duration)` of `startedHost` moves the story's clock and keeps everybody who is signed in signed in. It needs `auth`.
- `phoneSteps(engine, story.tell)` from `native/phoneSteps.ts` gives a phone story the verbs `pressesBack`, `opensLink`, `tapsTab`, `closesAndReopens`, `resumes`, `hostPublishes` and `restartsIntoNewPage` with their story lines.

### Fixed

- A phone story whose `host` is the app's own origin no longer hangs with "Still busy: transport" when the page sends a request. It now says which address needs a fake.
- The cookie of a minted session has no expiry of its own, so a story's browser keeps it when the clock moves by a month.

### Breaking

- `webViewPreflight` takes the `fetch` it sends with as its first argument, and `preflightGrants` is no longer exported. A story that uses `installedPhone` changes nothing.

## 0.53.0 - 2026-12-24

### Added

- `fakeOauthProvider` also plays Google.

## 0.52.6 - 2026-12-24

### Changed

- The email inbox shows the `replyTo` of a received email.

### Fixed

- `aiClient` takes a list of audiences whose tools use different services.

## 0.52.5 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.47.1 to 0.48.0.
- Update `@shivaedev/contract` from 0.77.0 to 0.77.1.
- Update `@shivaedev/email` from 0.16.3 to 0.16.4.
- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.
- Update `@shivaedev/mcp` from 0.20.5 to 0.20.6.
- Update `@shivaedev/native` from 0.15.12 to 0.15.13.
- Update `@shivaedev/server` from 0.72.1 to 0.73.0.
- Update `@shivaedev/test-story` from 0.74.9 to 0.74.10.

## 0.52.4 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.47.0 to 0.47.1.
- Update `@shivaedev/mcp` from 0.20.4 to 0.20.5.
- Update `@shivaedev/native` from 0.15.11 to 0.15.12.
- Update `@shivaedev/server` from 0.72.0 to 0.72.1.

## 0.52.3 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.46.0 to 0.47.0.
- Update `@shivaedev/email` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.
- Update `@shivaedev/mcp` from 0.20.3 to 0.20.4.
- Update `@shivaedev/native` from 0.15.10 to 0.15.11.
- Update `@shivaedev/server` from 0.71.0 to 0.72.0.

## 0.52.2 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.45.0 to 0.46.0.
- Update `@shivaedev/contract` from 0.76.0 to 0.77.0.
- Update `@shivaedev/discord` from 0.11.1 to 0.11.2.
- Update `@shivaedev/email` from 0.16.1 to 0.16.2.
- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/identity` from 0.67.0 to 0.67.1.
- Update `@shivaedev/jobs` from 0.62.5 to 0.62.6.
- Update `@shivaedev/mcp` from 0.20.2 to 0.20.3.
- Update `@shivaedev/native` from 0.15.9 to 0.15.10.
- Update `@shivaedev/server` from 0.70.0 to 0.71.0.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.
- Update `@shivaedev/test-sql` from 0.36.5 to 0.36.6.
- Update `@shivaedev/test-story` from 0.74.8 to 0.74.9.
- Update `@shivaedev/webhooks` from 0.17.6 to 0.17.7.

## 0.52.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.44.1 to 0.45.0.
- Update `@shivaedev/server` from 0.69.0 to 0.70.0.
- Update `@shivaedev/test-story` from 0.74.7 to 0.74.8.
- Update `@shivaedev/webhooks` from 0.17.5 to 0.17.6.

## 0.52.0 - 2026-12-24

### Breaking

- The stories of `appTestDatabase` start on 14 October 2026 at 12:00 UTC and no longer at the moment of the run, and JavaScript's `Date` follows the story's clock, so a story gives the same result at every hour. Remove a `clock` line and a `withControlledDate` that your kit added for this. A story that expects today's date reads it from the kit's `clock`. A query that compares with SQL's `now()` takes the time from Effect's clock instead.

## 0.51.3 - 2026-12-23

### Changed

- Update `@shivaedev/mcp` from 0.20.0 to 0.20.1.

## 0.51.2 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.43.0 to 0.44.0.
- Update `@shivaedev/email` from 0.15.4 to 0.16.0.
- Update `@shivaedev/identity` from 0.65.0 to 0.66.0.
- Update `@shivaedev/jobs` from 0.62.4 to 0.62.5.
- Update `@shivaedev/mcp` from 0.19.6 to 0.20.0.
- Update `@shivaedev/native` from 0.15.7 to 0.15.8.
- Update `@shivaedev/server` from 0.67.4 to 0.68.0.
- Update `@shivaedev/sql` from 0.69.0 to 0.70.0.
- Update `@shivaedev/test-sql` from 0.36.4 to 0.36.5.
- Update `@shivaedev/test-story` from 0.74.6 to 0.74.7.
- Update `@shivaedev/webhooks` from 0.17.4 to 0.17.5.

## 0.51.1 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.42.1 to 0.43.0.
- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/email` from 0.15.3 to 0.15.4.
- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.
- Update `@shivaedev/jobs` from 0.62.3 to 0.62.4.
- Update `@shivaedev/mcp` from 0.19.5 to 0.19.6.
- Update `@shivaedev/native` from 0.15.6 to 0.15.7.
- Update `@shivaedev/server` from 0.67.3 to 0.67.4.
- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.
- Update `@shivaedev/test-sql` from 0.36.3 to 0.36.4.
- Update `@shivaedev/test-story` from 0.74.5 to 0.74.6.
- Update `@shivaedev/webhooks` from 0.17.3 to 0.17.4.

## 0.51.0 - 2026-12-23

### Added

- `appTestDatabase(app)` also sets the story clock to the present, which Better Auth's sessions need. Remove `clock: Effect.runSync(DateTime.now)` from the kits that spread it. A `clock` that a kit writes after the spread, or that a story passes, still wins.

## 0.50.5 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.3 to 0.42.0.
- Update `@shivaedev/changes` from 0.18.0 to 0.18.1.
- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/email` from 0.15.1 to 0.15.2.
- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.
- Update `@shivaedev/jobs` from 0.62.1 to 0.62.2.
- Update `@shivaedev/mcp` from 0.19.3 to 0.19.4.
- Update `@shivaedev/native` from 0.15.4 to 0.15.5.
- Update `@shivaedev/server` from 0.67.1 to 0.67.2.
- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.
- Update `@shivaedev/test-sql` from 0.36.1 to 0.36.2.
- Update `@shivaedev/test-story` from 0.74.3 to 0.74.4.
- Update `@shivaedev/webhooks` from 0.17.1 to 0.17.2.

## 0.50.4 - 2026-12-23

### Changed

- Update `@shivaedev/native` from 0.15.3 to 0.15.4.

## 0.50.3 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.2 to 0.41.3.
- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.
- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/email` from 0.15.0 to 0.15.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.
- Update `@shivaedev/mcp` from 0.19.2 to 0.19.3.
- Update `@shivaedev/native` from 0.15.2 to 0.15.3.
- Update `@shivaedev/server` from 0.67.0 to 0.67.1.
- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.
- Update `@shivaedev/test-sql` from 0.36.0 to 0.36.1.
- Update `@shivaedev/test-story` from 0.74.2 to 0.74.3.
- Update `@shivaedev/webhooks` from 0.17.0 to 0.17.1.

## 0.50.2 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.1 to 0.41.2.
- Update `@shivaedev/changes` from 0.16.0 to 0.17.0.
- Update `@shivaedev/contract` from 0.74.0 to 0.75.0.
- Update `@shivaedev/email` from 0.14.1 to 0.15.0.
- Update `@shivaedev/identity` from 0.63.1 to 0.64.0.
- Update `@shivaedev/jobs` from 0.61.0 to 0.62.0.
- Update `@shivaedev/mcp` from 0.19.1 to 0.19.2.
- Update `@shivaedev/native` from 0.15.1 to 0.15.2.
- Update `@shivaedev/server` from 0.66.1 to 0.67.0.
- Update `@shivaedev/sql` from 0.67.0 to 0.68.0.
- Update `@shivaedev/test-sql` from 0.35.1 to 0.36.0.
- Update `@shivaedev/test-story` from 0.74.1 to 0.74.2.
- Update `@shivaedev/webhooks` from 0.16.2 to 0.17.0.

## 0.50.1 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.0 to 0.41.1.
- Update `@shivaedev/email` from 0.14.0 to 0.14.1.
- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.
- Update `@shivaedev/mcp` from 0.19.0 to 0.19.1.
- Update `@shivaedev/native` from 0.15.0 to 0.15.1.
- Update `@shivaedev/server` from 0.66.0 to 0.66.1.
- Update `@shivaedev/test-sql` from 0.35.0 to 0.35.1.
- Update `@shivaedev/test-story` from 0.74.0 to 0.74.1.

## 0.50.0 - 2026-12-23

### Added

- `startedHost(webHost(app, web))` from `host/started.ts` starts the app in a story on the story's database, a free port and a test secret for the sign-in. It returns `visitor()`, `baseUrl`, `origin`, `jobs`, `logs` and `context`; what a story runs with `context` is in `logs` too. With `auth: AppAuth`, `host.signedIn("alice", { role })` is a visitor who has an account and is signed in. `env` adds or removes settings, and `behindProxy: true` puts the app behind a proxy at `https://app.example`.
- `mintUser` takes `password` and `emailVerified: false`.

### Changed

- The fake Discord counts the space around an embed's text in its limits. `denyGuild` for a guild that is already denied adds nothing, so one `lift` gives the bot access again.
- `clientFactory` of `makePgBossTesting` returns pg-boss's client with `supervise` and `unschedule`, so a story can refresh the statistics or lose a schedule.
- `opens()` of an installed phone fails with native's `NativeFailed`.
- the in-memory protocol refuses a contract without its `$changes` stream only at compile time.
- `runUntilIdle` and `timePasses` ask the database whether jobs are left, instead of listening for changes.

### Breaking

- `storedProviderAccounts` is gone. Ask your own Better Auth instance in the story kit instead: `const { internalAdapter } = yield* Effect.promise(() => auth.$context)`, then `yield* Effect.promise(() => internalAdapter.findAccounts(userId))`. Return from each account only what the story checks, such as `Boolean(account.accessToken)`, so that no token reaches the test output.
- `liveChannel` is no longer exported, because `liveHost` makes a channel of its own for each host. To share one between hosts, pass each of them the same `channel`: `Layer.fresh(liveServerLayer.pipe(Layer.provideMerge(Reactivity.layer)))`, with `liveServerLayer` from `@shivaedev/contract/live-server/layer.ts`.
- `fakeUpdates` no longer forges an update that is `"dated two days ahead"`, because a phone takes it. Delete the story that used it.
- `start` of `installedPhone` receives no container, because the page has a `#root` that `startClient` finds. Write `start: (client) => startPhone(client)` instead of `start: (container, client) => startPhone(container, client)`.

## 0.49.0 - 2026-12-23

### Added

- `aiClient(audiences, person)` from `mcp/aiClient.ts` lets a story call MCP tools as Claude, connected as that person, without a sign-in. `localAiClient(tools)` does it for a local program. When a tool breaks, the answer also has the `cause` that a client is never told. It needs `@shivaedev/mcp`, an optional peer.
- `publishes` of `fakeUpdates` takes `capacitor`, the major version that the page was built with.
- `runUntilIdle()` and `timePasses()` tell the story about every job whose last attempt failed, so a story about an email that never arrived shows the error that stopped it.
- `appTestDatabase(app)` from `host/appTestDatabase.ts` gives an app's story kits their database: the app's own migrations and column names, a copy per story and the skip without `TEST_DATABASE_URL`. Export it once as `postgres` and write `...postgres` in each kit in place of `around`, `layer` and `runIf`. A kit that takes them one by one reads `postgres.layer` and `postgres.runIf`.

### Breaking

- The Capacitor peers move to `@capacitor/core` 9.2.0, `@capacitor/haptics` 9.0.0, `@capacitor/push-notifications` 9.0.2, `@capawesome/capacitor-app-update` 9.0.0, `@capgo/capacitor-native-navigation` 9.2.2 and `@capgo/capacitor-updater` 9.1.4. Install the ones your app uses.
- `runUntilIdle()` and `timePasses()` fail with `JobsCrashed` when a job crashed, also when it waits for its retry, and `runUntilIdle()` no longer returns the failed jobs. A story that goes red now had a job that crashed unseen: fix the job. A story that expects the crash wraps its verb: `yield* answered(deliver())`, or `Effect.flip(testing.runUntilIdle())`, whose `jobs` are the failed ones. Delete a guard of your own that fails when the returned list is not empty. `FailedJob` moved to `@shivaedev/test-kits/jobs/Crashed.ts`.
- `fakeGitHubApp` no longer takes `suspended`. Call `app.suspend(installationId)` on the fake it returns.
- `fakeGitHubApp` no longer records `repositoryIds` in the token requests and scopes it shows.

## 0.48.0 - 2026-12-22

### Added

- `heldReplies(protocol)` from `contract/heldReplies.ts` holds the reply to a named command, query or live stream until the story delivers it, while the host commits and everything else passes. `connectionActivity(app, network.activity)` lets a screen settle meanwhile, so an app needs no own `holding` flag or socket gate.
- `installedPhone` holds an app on a fake phone for a story. It opens the app, ends its page, starts it again after the phone or an update has loaded another page, and gives the screen driver that waits for the phone, the client and the updates. It replaces the container, the scope and the `act` calls that a kit kept around `fakePhone`.

### Changed

- `unreadableColors` checks what shadcn's components draw today: `destructive` text on its own tint, on every surface and on a hovered dark button, and a hovered primary button at 80%. White text on solid `destructive` and the tab label at 60% are no longer checked, so remove a filter for them. If a danger button is listed now, take the starter's `--destructive: light-dark(#991b1b, #fca5a5)`.
- The testing controller reads jobs through the new read service.

### Breaking

- The `@capgo/capacitor-updater` peer moves from 8.54.3 to 8.54.4. Install `@capgo/capacitor-updater@8.54.4`.
- `mcpBearerToken` is gone with `@shivaedev/test-kits/mcp/adapters/bearerToken.ts`. Let the story sign the MCP client in through the application's own consent and token endpoints.
- `linkedWorkerSpans` is gone from `@shivaedev/test-kits/jobs/testing.ts`. Filter the recorded spans by `kind === "consumer"` and by a link with the sender's `spanId` and `traceId`.
- The type `ReleaseKey` is gone from `@shivaedev/test-kits/native/signedRelease.ts`. Write `Effect.Success<typeof releaseKey>`.
- `contract/settledQueries.ts` is gone. A story reads a mounted query with `AtomRegistry.getResult(registry, query, { suspendOnWaiting: true })`, or waits for its next answer on the `completed` count of `querySignals(query)` from `@shivaedev/contract/querySignals.ts`.
- `fakeUpdates` no longer has `pageScriptInstalls`. Delete the story that called it: the updates part promises nothing about a script that already runs in the page.
- The kit for a host in a process of its own is gone: `hostProcess`, `processChild`, `processReadouts` and `HostProcessError`. A story that needs one starts it with `startCommand` from `@shivaedev/command/runCommand.ts`. `hostTime` stays.
- `withChangeCoverage`, `ChangeCoverage` and `UnannouncedWrites` are gone from `@shivaedev/test-kits/sql/testing.ts`. Use `expectPublished(keys)` from the same module to check which keys a write announced.

## 0.47.1 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.70.0 to 0.71.0.
- Update `@shivaedev/discord` from 0.9.7 to 0.9.8.
- Update `@shivaedev/email` from 0.12.5 to 0.12.6.
- Update `@shivaedev/identity` from 0.59.0 to 0.60.0.
- Update `@shivaedev/jobs` from 0.57.0 to 0.58.0.
- Update `@shivaedev/native` from 0.12.4 to 0.12.5.
- Update `@shivaedev/rate-limit` from 0.9.10 to 0.9.11.
- Update `@shivaedev/server` from 0.62.1 to 0.63.0.
- Update `@shivaedev/sql` from 0.64.0 to 0.65.0.
- Update `@shivaedev/test-sql` from 0.31.6 to 0.32.0.
- Update `@shivaedev/test-story` from 0.70.0 to 0.71.0.
- Update `@shivaedev/webhooks` from 0.15.12 to 0.15.13.

## 0.47.0 - 2026-12-22

### Added

- `unreadableColors(css, accents)` from `@shivaedev/test-kits/theme/unreadableColors.ts` lists the text colors and focus rings of an app's light and dark theme that miss WCAG AA contrast.

## 0.46.1 - 2026-12-22

### Changed

- Update `@shivaedev/email` from 0.12.4 to 0.12.5.
- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.
- Update `@shivaedev/native` from 0.12.2 to 0.12.3.
- Update `@shivaedev/server` from 0.62.0 to 0.62.1.

## 0.46.0 - 2026-12-22

### Fixed

- A jobs test controller with a `clock` runs the jobs that the app enqueues inside its own SQL transaction. They were dated in real time, which the story's clock had not reached, so `runUntilIdle` left them out.

### Breaking

- `makePgBossTesting` keeps the controls a story needs: `runUntilIdle` for work that ran, `timePasses` for time that passed, `failNextSend` for a send that failed, `trigger` and `schedules` for schedules, and the `jobs` readout. The other controls are gone:
  - `untilJob`: call `runUntilIdle()` and read what the app shows, or the stored job with `jobs(queue, { id })`.
  - `runDueNow` and `runDeferredNow`: give the controller a `clock` and call `timePasses` with the delay the app asked for.
  - `deferred`, `revision` and `waitForChange`: show the wait with `timePasses`, once just short of the time and once past it.
  - `expireIn` and `expireAfter`: let the handler hang, move the story's `TestClock` past the queue's `expireInSeconds` and call `runUntilIdle()`, which runs the next attempt.
  - `snapshot`: read what the app shows, or `jobs(queue)`.
  - `refreshQueueStats`: call `refreshQueueStats` of the jobs service.
  - `fetchesPass`, `checkBatchWindow`, `schemaVersion` and `checkSchemaVersion`: delete the call.
- `makePgBossTesting(...).trigger` answers the `Option` of a job id that the jobs service answers.
- `PgBossTestingError` and `PgBossTestingWaitOptions` are gone. The controls fail with the errors of `@shivaedev/jobs/server/error.ts`, and `runUntilIdle` and `timePasses` also with `PgBossWaitError`.

## 0.45.0 - 2026-12-22

### Breaking

- `connectionActivity(app)` returns `activity` as the screen signal itself, with the same wait. Pass `activity` where you called `activity()` or `activity(isClientIdle)`.

## 0.44.0 - 2026-12-22

### Changed

- `expireIn`, `expireAfter` and the controller's expiry no longer refuse to run on a pg-boss schema version they were not written for.

### Fixed

- `fakeUpdates(...).pending` stays busy while the app refuses a forged update, until the app's report leaves for the host, so a story that settles no longer reads the reports too early on a busy machine.

### Breaking

- The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`.
- The `better-auth` peer moves from 1.7.29 to 1.7.30 and the `@capgo/capacitor-updater` peer from 8.54.0 to 8.54.3. Install `better-auth@1.7.30` and `@capgo/capacitor-updater@8.54.3`.
- `fakeUpdates(...).pageScriptInstalls(name)` takes only the name. The script always hands the plugin a seal of its own, so drop the options and expect `"refused"`. No story can replay a page that the host sealed any more.
- `fakeUpdates(...).publishes(name, { forged })` no longer takes `"altered"`. Use `"signed with another key"`, which the app refuses for the same reason.

## 0.43.0 - 2026-12-22

### Added

- there is `fakePush` for `fakePhone`, which stands in for the phone's notifications in an app's stories.

## 0.42.2 - 2026-12-21

### Changed

- Update `@shivaedev/server` from 0.60.1 to 0.60.2.

## 0.42.1 - 2026-12-21

### Changed

- Update `@shivaedev/discord` from 0.9.4 to 0.9.5.
- Update `@shivaedev/email` from 0.12.0 to 0.12.1.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.
- Update `@shivaedev/native` from 0.10.7 to 0.10.8.
- Update `@shivaedev/server` from 0.60.0 to 0.60.1.
- Update `@shivaedev/webhooks` from 0.15.8 to 0.15.9.

## 0.42.0 - 2026-12-21

### Added

- `fakeDiscord()` reads its state back: `messagesIn(channelId)` answers a channel's messages oldest first, `rolesOf(guildId, userId)` a member's role ids and `thread(id)` a thread.
- `fakeDiscord().addMessage` takes a message's `id`, `sentAt`, `type` and `webhookId`, and `addThread` takes the thread's `ownerId`, which a thread reads back as `owner_id`. Message ids are snowflakes.
- `fakeDiscord().denyGuild(guildId)` answers 403 `Missing Access` (50001) on every route of a guild, its channels and its threads until lifted.

### Changed

- `fakeDiscord()` refuses an embed over Discord's limits with 400 `Invalid Form Body` (50035): title, description, fields, footer and author lengths, 25 fields, and 6000 characters over all embeds of a message. It also refuses an embed field without `name` or `value`, a footer without `text` and an author without `name`.

### Fixed

- `fakeDiscord()` keeps the ephemeral flag on a deferred interaction reply, and an edit can no longer change whether a reply is private.

## 0.41.2 - 2026-12-21

### Changed

- Update `@shivaedev/webhooks` from 0.15.7 to 0.15.8.

## 0.41.1 - 2026-12-21

### Changed

- Update `@shivaedev/server` from 0.59.0 to 0.60.0.
- Update `@shivaedev/test-story` from 0.69.2 to 0.69.3.

## 0.41.0 - 2026-12-21

### Added

- `fakeDiscord()` models Discord's refusals. `denyChannel(id)` and `denyMemberList(guildId)` answer 403 `Missing Access` (50001) to a channel, thread or member list until lifted; `refuseDirectMessages(userId)` answers 403 (50007) to a direct message until lifted; opening a DM with a recipient that is not a snowflake answers 400 (50035); `archiveThread(id, archivedAt)` archives a thread, after which an edit there answers 400 (50083), a delete still works and a new message unarchives it; `outage()` answers 503 on every REST route until lifted; and `acceptToken(token)` accepts another bot token.

### Changed

- `discord/replies.ts` no longer exports `botRequest`, and `botRoute(directory, route)` takes the fake's directory first, whose accepted tokens it checks. A fake route of your own passes the directory: `botRoute(directory, { path, reply })`.

## 0.40.2 - 2026-12-16

### Changed

- Update `@shivaedev/email` from 0.11.14 to 0.11.15.
- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.
- Update `@shivaedev/native` from 0.10.5 to 0.10.6.
- Update `@shivaedev/server` from 0.58.8 to 0.58.9.

## 0.40.1 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/email` from 0.11.13 to 0.11.14.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.
- Update `@shivaedev/native` from 0.10.4 to 0.10.5.
- Update `@shivaedev/server` from 0.58.7 to 0.58.8.
- Update `@shivaedev/test-story` from 0.69.0 to 0.69.1.

## 0.40.0 - 2026-12-15

### Added

- `fakeUpdates(...).refusesRestarts(true)` lets the phone refuse to start a page it holds, and a `FakePart`'s `layer` also gets the WebView's history.

### Changed

- `fakeUpdates(...).loadsStartedPage()` changes the history as the updater's plugin does: it adds the start address as a new entry unless the current entry already has it, and on Android it clears the entries before the current one first.

## 0.39.1 - 2026-12-15

### Changed

- `taps(title)` of the fake tab bar reports a tap on the selected tab on Android too, once the page has asked the phone to watch the bar, as the `tabBar` part does.

## 0.39.0 - 2026-12-15

### Added

- on iOS 26 the fake tab bar's `bar()` says in `colors.glass` whether its glass is `"dark"`, `"light"` or still `"the phone's theme"`, and the fake phone takes the theme that the page gives its tab bar.
- `fakePhone` has `goesToBackground()`, which sends the page `visibilitychange` as the WebView does when the person goes to another app, and `fakeUpdates` has `loadsStartedPage()`, which takes the address back to the start of the page that the plugin started.

## 0.38.3 - 2026-12-15

### Changed

- `pressesBack()` of `fakePhone` hands the app Android's view of the history, which leaves out a page that a link left, and the fake phone answers the page's own history as the WebView does.

## 0.38.2 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.9.1 to 0.10.0.

## 0.38.1 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.9.0 to 0.9.1.

## 0.38.0 - 2026-12-15

### Added

- `fakeUpdates` from `native/adapters/fakeUpdates.ts` is the updater and the host's pages for an application's stories, including a page script that installs a page itself.

### Breaking

- `native/brokenUpdates.ts` is gone. A story that needs the store's plugin broken gives `fakeStore` its `broken` option, and the `BrokenPlugin` type comes from `native/brokenCall.ts`.

## 0.37.1 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.8.0 to 0.8.1.

## 0.37.0 - 2026-12-15

### Added

- `fakePhone` has `safeAreaBottom()`, and with `fakeTabBar` an iPhone's page gets iOS 26's safe area, which grows with the bar. `bar()` names the colors of the `badges`, the bar reports its height when the phone turns, and `silences("page")` keeps an iPhone from saying its safe area.

### Changed

- `fakeTabBar` reads `badge: true` as `"a dot"`, or as `"an empty badge"` beside a number, instead of `"a mark"`.

## 0.36.1 - 2026-12-14

### Changed

- Update `@shivaedev/native` from 0.6.0 to 0.7.0.

## 0.36.0 - 2026-12-14

### Added

- `fakePhone` has `barsBackground()`, the color that Android was last given for the area around the page.

## 0.35.0 - 2026-12-14

### Added

- `fakeTabBar` fakes the phone's tab bar, and `fakePhone` opens and closes the keyboard, turns the phone and slows its secure storage.

## 0.34.0 - 2026-12-14

### Added

- `fakePhone` takes `parts`, and `fakeHaptics` and `fakeStore` fake the plugins of both parts.

## 0.33.0 - 2026-12-14

### Added

- `fakePhone` from `@shivaedev/test-kits/native/adapters/fakePhone.ts` runs an application's phone entry in a story with only the phone's plugins faked. It needs `@shivaedev/native` and the Capacitor packages, which are optional peers.

## 0.32.6 - 2026-12-14

### Changed

- Update `@shivaedev/contract` from 0.66.3 to 0.67.0.
- Update `@shivaedev/email` from 0.11.9 to 0.11.10.
- Update `@shivaedev/identity` from 0.55.2 to 0.55.3.
- Update `@shivaedev/server` from 0.58.3 to 0.58.4.
- Update `@shivaedev/test-story` from 0.67.2 to 0.67.3.

## 0.32.5 - 2026-12-14

### Changed

- Update `@shivaedev/server` from 0.58.2 to 0.58.3.
- Update `@shivaedev/test-story` from 0.67.1 to 0.67.2.

## 0.32.4 - 2026-12-14

### Changed

- Update `@shivaedev/email` from 0.11.8 to 0.11.9.
- Update `@shivaedev/identity` from 0.55.1 to 0.55.2.
- Update `@shivaedev/server` from 0.58.1 to 0.58.2.

## 0.32.3 - 2026-12-13

### Changed

- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/discord` from 0.9.2 to 0.9.3.
- Update `@shivaedev/email` from 0.11.7 to 0.11.8.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.
- Update `@shivaedev/jobs` from 0.53.0 to 0.53.1.
- Update `@shivaedev/rate-limit` from 0.9.7 to 0.9.8.
- Update `@shivaedev/server` from 0.58.0 to 0.58.1.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.
- Update `@shivaedev/test-sql` from 0.31.3 to 0.31.4.
- Update `@shivaedev/test-story` from 0.67.0 to 0.67.1.
- Update `@shivaedev/webhooks` from 0.15.5 to 0.15.6.

## 0.32.2 - 2026-12-12

### Changed

- Update `@shivaedev/server` from 0.57.2 to 0.58.0.

## 0.32.1 - 2026-12-10

### Changed

- Update `@shivaedev/test-story` from 0.66.0 to 0.67.0.

## 0.32.0 - 2026-12-10

### Added

- The jobs testing controller's `runUntilIdle(queues)` runs the workers until only the named queues are idle and returns only their failures, so a story can work some queues while a job in another queue stays held. `runUntilIdle()` still waits for every registered queue.

## 0.31.0 - 2026-12-10

### Added

- `sessionCookie(cookies)` from `@shivaedev/test-kits/identity/sessionCookie.ts` picks the Better Auth session cookie, under its plain or `__Secure-` name, from any list of named cookies, such as a visitor's `cookies()` readout.
- The jobs testing controller has `runUntilIdle()`. It runs the controller's own workers until every registered queue is idle, waking them on each change so retries run without waiting for a polling interval, and returns `{ queue, id, failure }` for each job that failed during the run. On a controller with no workers of its own it waits for idle. It fails with `PgBossWaitError` after 20 seconds.

### Breaking

- The jobs testing controller no longer has `waitForIdle`. Replace `yield* testing.waitForIdle` with `yield* testing.runUntilIdle()`.

## 0.30.3 - 2026-12-10

### Changed

- Update `@shivaedev/server` from 0.57.0 to 0.57.1.

## 0.30.2 - 2026-12-10

### Changed

- Update `@shivaedev/email` from 0.11.6 to 0.11.7.
- Update `@shivaedev/identity` from 0.54.0 to 0.55.0.
- Update `@shivaedev/server` from 0.56.4 to 0.57.0.

## 0.30.1 - 2026-12-09

### Fixed

- `fakeGitHubApp` and `githubAppCredentials()` now sign webhook deliveries with a random 43-character secret instead of the 14-character `"webhook-secret"`, so a receiver that refuses webhook secrets shorter than 20 characters verifies deliveries signed through `webhookSource`.

## 0.30.0 - 2026-12-09

### Breaking

- The jobs testing controller's `waitForIdle` gives up after 20 seconds on the caller's Effect clock and fails with `PgBossWaitError`, whose message names each unfinished job in the registered queues with its state and stored failure. Its error type is now `PgBossTestingError | PgBossWaitError`; a kit that wrapped `waitForIdle` in its own timeout or diagnostic guard can delete it.
- The GitHub fake no longer has its own `deliverWebhook`; it returns a `webhookSource` for the one `deliverWebhook` in `@shivaedev/test-kits/webhooks/deliver.ts`, which returns the native response and can send an unsigned delivery. Replace `provider.deliverWebhook(url, { body, event, deliveryId })` with `deliverWebhook({ url, source: provider.webhookSource, body, headers: { "x-github-delivery": deliveryId, "x-github-event": event } })`, pass `body` as a string, provide an `HttpClient`, and read `status` from the response.

## 0.29.0 - 2026-12-09

### Breaking

- The `pg-boss` peer moves from 12.40.0 to 12.40.1. Install `pg-boss@12.40.1`.

## 0.28.0 - 2026-12-08

### Added

- `connectionActivity(app)` returns `{ app, activity, sync }`. Pass `sync` as `screenDriver`'s `sync` beside `activity`; the driver's `sync()` then runs `screenSync(connection, registry)` for the connection and registry of the app's latest connect, so a screen kit syncs on another viewer's write without capturing the session's registry. Before the app connects, `sync` completes at once.

### Breaking

- `connectionActivity(app)` requires the `clientApp` shape: `connect(session, registry)` must return a connection with the client's `runtime` and `sync`, as `clientApp` and `makeClient` connections do. Pass the `clientApp` itself, or a wrapper whose `connect` takes the session and registry and returns the app's connection.

## 0.27.0 - 2026-12-08

### Added

- `@shivaedev/test-kits/process/commands.ts` changes the commands a stand-in `ChildProcessSpawner` receives. `rewriteCommand(command, change)` adds environment variables to any command, replacing those with the same name, or changes a single command's executable and arguments while keeping its other options, so a kit no longer imports `ChildProcess` and needs no `effect/process-starts` exception.

## 0.26.0 - 2026-12-08

### Breaking

- `githubAppCredentials().appId` is a number, matching `AppCredentials`. `github/adapters/credentials.ts` no longer exports `signedByApp(appId, jwt)`; call `signedByApp(jwt)` on the object `githubAppCredentials()` returns instead.

## 0.25.0 - 2026-12-08

### Breaking

- `hostProcess` starts the host through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Parent and child talk over a channel on file descriptor 3 instead of Node's IPC channel, so a child started any other way must open that descriptor for `reportHostReady`, `acknowledgeHostSignal`, `awaitHostStart` and `hostProcessReadouts`. The child's stderr is written to the parent's stderr instead of being inherited. `@shivaedev/test-kits/host/adapters/processReadouts.ts` is gone: replace `listenHostReadouts` in the child with `hostProcessReadouts` from `@shivaedev/test-kits/host/processReadouts.ts`, and `collectHostReadouts` in the parent with the `activeWork`, `finalizers` and `shutdownDuration` readouts that `hostProcess` returns. `forkHost`, `receiveHostMessage` and `stopHost` are gone from `@shivaedev/test-kits/host/adapters/process.ts`: start the host with `hostProcess`, receive its messages through the handle it returns, and stop it with that handle's `stop()`.

## 0.24.0 - 2026-12-08

### Breaking

- `fakeOauthProvider` no longer takes `clientId`, `clientSecret` or `codeLifetime`. Read the client credentials from `provider.credentials`, and advance the story clock by one minute to expire a code.

## 0.23.0 - 2026-12-08

### Breaking

- `storyAuth` and `mintUser` always mount with `AUTH_TEST_SECRET` instead of a secret taken from the declaration. Run the story's host with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`.

## 0.22.0 - 2026-12-07

### Added

- The Discord fake's gateway READY carries the bot `user` (`fake.bot`, id `100`, username `story-bot`), which `GET /users/@me` also returns.
- The Discord fake seeds users, guilds, channels, roles, members and threads (`addUser`, `addGuild`, `addChannel`, `addRole`, `addMember`, `addThread`). It serves a channel, a guild with optional approximate counts, a guild's channels, roles, active threads, members (paged by `limit` and `after`) and one member, a channel's public archived threads (`before`, `limit`, `has_more`), users, the bot's guilds, DM channels through `POST /users/@me/channels`, and adding and removing a member's role. Unknown ids answer 404 with Discord's error code.
- The Discord fake's messages take `embeds`, `components`, `allowed_mentions` and `message_reference` with optional `content`. They read back with `author`, `timestamp`, `edited_timestamp`, `attachments` and `flags`, and replies carry their `referenced_message`. History pages newest first with `limit`, `before` and `after`. `addMessage` seeds another author's message with attachments and reactions. Discord's refusals for an empty message, conflicting allowed mentions, a reply to an unknown message and an edit of another author's message are modelled.
- `fakeDiscord().interact(...)` dispatches `INTERACTION_CREATE` over the gateway. The interaction callback (types 1, 4, 5, 6, 7 and 9), `PATCH /webhooks/:app/:token/messages/@original` and follow-ups through `POST /webhooks/:app/:token` work for it, and a second callback is refused.
- the fake Discord answers `GET /gateway/bot`, records the close codes the client sends as `gateway.closeCodes` and, like Discord, ends the session on a client close with 1000 or 1001, and `gateway.unreachable(count)` refuses the next connections.
- the fake Discord answers a webhook execute with `Unknown Webhook` and an interaction callback with `Unknown interaction`.
- `fakeGitHubApp` routes receive `scopeOf(request)`, which returns the permissions, repository names and repository IDs of the exchange that issued the request's installation token, or `undefined` when the request carries no live token.

### Changed

- The Discord fake answers an edit or delete of an unknown message with Discord's `Unknown Message` error (code 10008); deleting one used to answer 204.

## 0.21.1 - 2026-12-07

### Changed

- Update `@shivaedev/discord` from 0.5.6 to 0.6.0.
- Update `@shivaedev/email` from 0.10.12 to 0.10.13.
- Update `@shivaedev/identity` from 0.46.0 to 0.47.0.
- Update `@shivaedev/jobs` from 0.49.0 to 0.49.1.
- Update `@shivaedev/rate-limit` from 0.9.0 to 0.9.1.
- Update `@shivaedev/server` from 0.50.1 to 0.51.0.
- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.
- Update `@shivaedev/test-sql` from 0.29.0 to 0.29.1.
- Update `@shivaedev/test-story` from 0.55.0 to 0.56.0.
- Update `@shivaedev/webhooks` from 0.14.3 to 0.14.4.

## 0.21.0 - 2026-12-07

### Added

- `fakeGitHubApp` returns `revoke(installationId)`, which revokes every installation token issued so far, so routes guarded by `installationToken` answer 401 for them and the real client exchanges a new token.
- `fakeGitHubApp` returns `setTokenLifetime(duration)`, which changes the lifetime of installation tokens minted after the call, so a story can change it after the fake is acquired.

### Fixed

- The `installationToken` guard of `fakeGitHubApp` now answers 401 for an installation token past its `expires_at`, as GitHub does, instead of admitting it.
- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `emailLink(email)` moves from `@shivaedev/test-kits/email/adapters/inbox.ts` to `@shivaedev/test-kits/email/link.ts` and returns an Effect that fails with the new `MissingEmailLink` error, exported from the same module, instead of returning a string and throwing a plain `Error`. Import it from `@shivaedev/test-kits/email/link.ts`, and replace `emailLink(email)` with `yield* emailLink(email)`, or `Effect.map(mail.nextEmail, emailLink)` with `Effect.flatMap(mail.nextEmail, emailLink)`.
- `@shivaedev/test-kits/jobs/queueSignal.ts` is removed; import `queueSignal` from `@shivaedev/jobs/server/queueSignal.ts`. `testingSignal` from `@shivaedev/test-kits/jobs/testingSignal.ts` is now an Effect: replace `testingSignal()` with `yield* testingSignal`.

## 0.20.0 - 2026-12-07

### Added

- `connectionActivity(app)` from `@shivaedev/test-kits/contract/adapters/connectionActivity.ts` wraps a `clientApp` and returns `{ app, activity }`. Render `app` and pass `activity()` to `screenDriver`'s `activity` beside the kit's pending and transport signals; `settle()` then waits for each command to be reflected on the connection the app made last, including after sign-in, sign-out or a session change. It replaces a kit's own connection recording and step-by-step settling.

### Breaking

- `storedProviderAccounts(auth, userId)` from `identity/adapters/providerAccounts.ts` returns an Effect instead of a Promise. Replace `yield* Effect.promise(() => storedProviderAccounts(auth, userId))` with `yield* storedProviderAccounts(auth, userId)`.
- the IPC helpers in `host/adapters/process.ts` and `collectHostReadouts` in `host/adapters/processReadouts.ts` return Effects that fail with `HostProcessError` instead of Promises; `receiveHostMessage` and `sendHostMessage` take the failure's `operation` in place of an `AbortSignal`, and `waitForSignal(signal, announcement)` replaces `waitForHostStart`. `hostProcess`, `hostProcessReadouts` and the helpers in `host/processChild.ts` keep their signatures.

## 0.19.1 - 2026-12-07

### Fixed

- `fakeGitHubApp` answers a successful installation token exchange with 201 Created, as GitHub does, instead of 200, so a client that requires 201 passes against the fake only when it would pass against GitHub.

## 0.19.0 - 2026-12-07

### Added

- `fakeGitHubApp` accepts `installations` and `suspended`: a token exchange for an installation it does not know fails with GitHub's 404 `Not Found` body, and one for a suspended installation fails with 403 `This installation has been suspended`. `suspend(installationId)` and `unsuspend(installationId)` change suspension during a story.
- `fakeGitHubApp` accepts `tokenLifetime` (an Effect duration, default one hour) for the `expires_at` of issued installation tokens.
- `state.tokenRequests` records each token exchange's installation, outcome and requested `permissions`, `repositories` and `repositoryIds`.
- `mintUser` takes `providerAccounts`, and each linked account given to `mintUser` or `signedInUser` may carry `accessToken`, `refreshToken`, `idToken`, their expiry dates and `scopes`. Tokens are stored as Better Auth's OAuth callback stores them, encrypted under `account.encryptOAuthTokens`, so a minted user passes `AuthenticatedUserWithProviderAccounts` and `getAccessToken` returns the token without a real provider sign-in.
- `COLUMN_ENCRYPTION_TEST_KEY` and `columnKeyTestLayer` in `@shivaedev/test-kits/sql/columnKeyTestLayer.ts` give stories a shared column encryption key and the `ColumnKey`, `Aead` and `SecureRandom` services for `@shivaedev/sql`'s `encrypted(...)` columns.

### Fixed

- `layerLiveMemoryProtocol` rejects `Contract.application`, and any group whose queries lack their `$changes` stream, at compile time; an untyped call makes each mounted query fail with a defect naming those contracts instead of hanging silently. Pass the contract or a merge of contracts.

### Breaking

- `storedProviderAccounts` moved from `identity/adapters/betterAuth.ts` to `identity/adapters/providerAccounts.ts`, beside the provider-account linking it observes. Import it from `@shivaedev/test-kits/identity/adapters/providerAccounts.ts`.

## 0.18.0 - 2026-12-07

### Breaking

- The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`. The testing expiry hooks (`expireIn`, `expireAfter` and the controller's expiry) require pg-boss schema version 48.

## 0.17.0 - 2026-12-07

### Breaking

- The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.

## 0.16.20 - 2026-12-06

### Changed

- Update `@shivaedev/changes` from 0.14.1 to 0.14.2.
- Update `@shivaedev/contract` from 0.59.2 to 0.59.3.
- Update `@shivaedev/discord` from 0.5.1 to 0.5.2.
- Update `@shivaedev/email` from 0.10.5 to 0.10.6.
- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/identity` from 0.44.4 to 0.44.5.
- Update `@shivaedev/jobs` from 0.46.0 to 0.46.1.
- Update `@shivaedev/rate-limit` from 0.8.3 to 0.8.4.
- Update `@shivaedev/server` from 0.47.3 to 0.47.4.
- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.
- Update `@shivaedev/test-sql` from 0.26.3 to 0.26.4.
- Update `@shivaedev/test-story` from 0.52.9 to 0.52.10.
- Update `@shivaedev/webhooks` from 0.13.5 to 0.13.6.

## 0.16.19 - 2026-11-22

### Changed

- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/email` from 0.10.4 to 0.10.5.
- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.
- Update `@shivaedev/server` from 0.47.2 to 0.47.3.
- Update `@shivaedev/test-sql` from 0.26.2 to 0.26.3.
- Update `@shivaedev/test-story` from 0.52.8 to 0.52.9.

## 0.16.18 - 2026-11-22

### Changed

- Update `@shivaedev/server` from 0.47.1 to 0.47.2.

## 0.16.17 - 2026-11-22

### Changed

- Update `@shivaedev/server` from 0.47.0 to 0.47.1.

## 0.16.16 - 2026-11-22

### Changed

- Update `@shivaedev/email` from 0.10.3 to 0.10.4.
- Update `@shivaedev/identity` from 0.44.2 to 0.44.3.
- Update `@shivaedev/jobs` from 0.45.1 to 0.46.0.
- Update `@shivaedev/rate-limit` from 0.8.2 to 0.8.3.
- Update `@shivaedev/server` from 0.46.5 to 0.47.0.
- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.
- Update `@shivaedev/test-sql` from 0.26.1 to 0.26.2.
- Update `@shivaedev/test-story` from 0.52.7 to 0.52.8.
- Update `@shivaedev/webhooks` from 0.13.4 to 0.13.5.

## 0.16.15 - 2026-11-22

### Changed

- Update `@shivaedev/server` from 0.46.4 to 0.46.5.

## 0.16.14 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.
- Update `@shivaedev/discord` from 0.5.0 to 0.5.1.
- Update `@shivaedev/email` from 0.10.2 to 0.10.3.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.
- Update `@shivaedev/jobs` from 0.45.0 to 0.45.1.
- Update `@shivaedev/rate-limit` from 0.8.1 to 0.8.2.
- Update `@shivaedev/server` from 0.46.3 to 0.46.4.
- Update `@shivaedev/test-story` from 0.52.6 to 0.52.7.
- Update `@shivaedev/webhooks` from 0.13.3 to 0.13.4.

## 0.16.13 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.10.1 to 0.10.2.
- Update `@shivaedev/jobs` from 0.44.1 to 0.45.0.
- Update `@shivaedev/server` from 0.46.2 to 0.46.3.
- Update `@shivaedev/webhooks` from 0.13.2 to 0.13.3.

## 0.16.12 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.
- Update `@shivaedev/email` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.
- Update `@shivaedev/server` from 0.46.1 to 0.46.2.
- Update `@shivaedev/test-story` from 0.52.5 to 0.52.6.

## 0.16.11 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.9.0 to 0.10.0.
- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.
- Update `@shivaedev/server` from 0.46.0 to 0.46.1.

## 0.16.10 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.8.6 to 0.9.0.
- Update `@shivaedev/identity` from 0.42.0 to 0.43.0.
- Update `@shivaedev/server` from 0.45.0 to 0.46.0.
- Update `@shivaedev/webhooks` from 0.13.1 to 0.13.2.

## 0.16.9 - 2026-11-21

### Changed

- Update `@shivaedev/server` from 0.44.2 to 0.45.0.

## 0.16.8 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.8.5 to 0.8.6.
- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.
- Update `@shivaedev/server` from 0.44.1 to 0.44.2.

## 0.16.7 - 2026-11-21

### Changed

- Update `@shivaedev/server` from 0.44.0 to 0.44.1.

## 0.16.6 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.8.4 to 0.8.5.
- Update `@shivaedev/identity` from 0.40.0 to 0.41.0.
- Update `@shivaedev/server` from 0.43.0 to 0.44.0.

## 0.16.5 - 2026-11-21

### Changed

- Update `@shivaedev/email` from 0.8.3 to 0.8.4.
- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.
- Update `@shivaedev/jobs` from 0.44.0 to 0.44.1.
- Update `@shivaedev/rate-limit` from 0.8.0 to 0.8.1.
- Update `@shivaedev/server` from 0.42.0 to 0.43.0.
- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.
- Update `@shivaedev/test-sql` from 0.26.0 to 0.26.1.
- Update `@shivaedev/test-story` from 0.52.4 to 0.52.5.
- Update `@shivaedev/webhooks` from 0.13.0 to 0.13.1.

## 0.16.4 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.57.0 to 0.58.0.
- Update `@shivaedev/email` from 0.8.2 to 0.8.3.
- Update `@shivaedev/identity` from 0.38.3 to 0.39.0.
- Update `@shivaedev/server` from 0.41.2 to 0.42.0.
- Update `@shivaedev/test-story` from 0.52.3 to 0.52.4.
- Update `@shivaedev/webhooks` from 0.12.7 to 0.13.0.

## 0.16.3 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.56.0 to 0.57.0.
- Update `@shivaedev/email` from 0.8.1 to 0.8.2.
- Update `@shivaedev/identity` from 0.38.2 to 0.38.3.
- Update `@shivaedev/server` from 0.41.1 to 0.41.2.
- Update `@shivaedev/test-story` from 0.52.2 to 0.52.3.

## 0.16.2 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.
- Update `@shivaedev/email` from 0.8.0 to 0.8.1.
- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.
- Update `@shivaedev/server` from 0.41.0 to 0.41.1.
- Update `@shivaedev/test-story` from 0.52.1 to 0.52.2.

## 0.16.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.54.1 to 0.55.0.
- Update `@shivaedev/email` from 0.7.16 to 0.8.0.
- Update `@shivaedev/identity` from 0.38.0 to 0.38.1.
- Update `@shivaedev/server` from 0.40.0 to 0.41.0.
- Update `@shivaedev/test-story` from 0.52.0 to 0.52.1.

## 0.16.0 - 2026-11-21

### Added

- `layerLiveMemoryProtocol(group, handlers)` and `liveHost(group, handlers, { protocol })` from `@shivaedev/test-kits/contract/liveMemoryProtocol.ts` serve a module's queries and commands as a live host through server's `servedGroup` and `servedHandlers`, so a story's client runs live as it does against the application host, and a `$changes` subscription over `protocol: "http"` is refused with `WebSocketRequired` as the host refuses it. Pass one `liveChannel()` as `channel` to several `liveHost` calls when their transports must share one change channel.
- `mintUser(declaration, host, name, { role })` in `identity/adapters/betterAuth.ts` returns a signed-in user from the application's auth declaration, through a test-only mount with Better Auth's `testUtils()`, the host's origin and secure-cookie choice and the declaration's `secret` or the exported `AUTH_TEST_SECRET`. `storyAuth(declaration, host)` returns that test-only Better Auth instance. The package now declares `@shivaedev/rate-limit` as a peer.

## 0.15.0 - 2026-11-21

### Breaking

- import from `@shivaedev/test-kits/discord/rest.ts` instead of `@shivaedev/test-kits/discord/adapters/rest.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-kits/github/webhookDelivery.ts` instead of `@shivaedev/test-kits/github/adapters/webhookDelivery.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-kits/jobs/queueSignal.ts` instead of `@shivaedev/test-kits/jobs/adapters/queueSignal.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-kits/jobs/quotedSchema.ts` instead of `@shivaedev/test-kits/jobs/adapters/quotedSchema.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-kits/jobs/testingSignal.ts` instead of `@shivaedev/test-kits/jobs/adapters/testingSignal.ts`, which moved out of `adapters/`.

## 0.14.0 - 2026-11-20

### Added

- `memoryQueryStorage()` in `contract/memoryQueryStorage.ts` returns an in-memory `QueryStorageProvider` Layer and the entries it holds per user, for specs of stored query results.

## 0.13.7 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.51.0 to 0.52.0.
- Update `@shivaedev/identity` from 0.34.2 to 0.35.0.
- Update `@shivaedev/test-story` from 0.50.0 to 0.50.1.

## 0.13.6 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.50.0 to 0.51.0.
- Update `@shivaedev/identity` from 0.34.1 to 0.34.2.
- Update `@shivaedev/test-story` from 0.49.1 to 0.50.0.
- Update `@shivaedev/webhooks` from 0.12.4 to 0.12.5.

## 0.13.5 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.49.0 to 0.50.0.
- Update `@shivaedev/discord` from 0.4.5 to 0.4.6.
- Update `@shivaedev/email` from 0.7.13 to 0.7.14.
- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/identity` from 0.34.0 to 0.34.1.
- Update `@shivaedev/jobs` from 0.43.0 to 0.43.1.
- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.
- Update `@shivaedev/test-sql` from 0.25.4 to 0.25.5.
- Update `@shivaedev/test-story` from 0.49.0 to 0.49.1.
- Update `@shivaedev/webhooks` from 0.12.3 to 0.12.4.

## 0.13.4 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.13.3 - 2026-11-19

### Changed

- Update `@shivaedev/changes` from 0.13.0 to 0.14.0.
- Update `@shivaedev/contract` from 0.47.0 to 0.48.0.
- Update `@shivaedev/email` from 0.7.11 to 0.7.12.
- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/identity` from 0.32.3 to 0.33.0.
- Update `@shivaedev/jobs` from 0.42.4 to 0.42.5.
- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.
- Update `@shivaedev/test-sql` from 0.25.2 to 0.25.3.
- Update `@shivaedev/test-story` from 0.48.0 to 0.48.1.
- Update `@shivaedev/webhooks` from 0.12.1 to 0.12.2.

## 0.13.2 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.46.0 to 0.47.0.
- Update `@shivaedev/identity` from 0.32.2 to 0.32.3.
- Update `@shivaedev/test-story` from 0.47.3 to 0.48.0.

## 0.13.1 - 2026-11-18

### Changed

- Update `@shivaedev/changes` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/email` from 0.7.10 to 0.7.11.
- Update `@shivaedev/identity` from 0.32.1 to 0.32.2.
- Update `@shivaedev/jobs` from 0.42.3 to 0.42.4.
- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.
- Update `@shivaedev/test-sql` from 0.25.1 to 0.25.2.
- Update `@shivaedev/test-story` from 0.47.2 to 0.47.3.
- Update `@shivaedev/webhooks` from 0.12.0 to 0.12.1.

## 0.13.0 - 2026-11-18

### Breaking

- `layerMemoryProtocol(group)` runs the application host's `schemaSensitiveKeys` check over the group before it serves, and dies with the host's `SensitiveFieldConflict` or `InvalidRedactionMask` and its message. A spec can newly fail only for a group the host already refuses to start with: follow the message, which names both schema paths, and rename one field or mark both sensitive. When the host resolves the conflict through `config.sensitiveKeys`, pass the same list as `layerMemoryProtocol(group, { sensitiveKeys })`.
- `@shivaedev/errors` is a peer dependency. Applications that install `@shivaedev/platform` already have it; a library that installs test-kits directly adds `@shivaedev/errors`.

## 0.12.1 - 2026-11-11

### Changed

- Update `@shivaedev/identity` from 0.31.2 to 0.32.0.
- Update `@shivaedev/test-sql` from 0.24.9 to 0.25.0.
- Update `@shivaedev/test-story` from 0.47.0 to 0.47.1.

## 0.12.0 - 2026-11-11

### Changed

- the SQL change-coverage check calls `transact` without an identity `onSqlError` and needs the `@shivaedev/sql` release that allows it; its behavior is unchanged.

### Breaking

- `hostProcess()` no longer returns `disconnectIdlePostgres()`, and a `databaseUrl` now reaches the child's `DATABASE_URL` directly instead of through a disconnect proxy. Delete the stories that call `disconnectIdlePostgres()`; database outages are not a tested scenario.

## 0.11.1 - 2026-11-10

### Changed

- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.
- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.
- Update `@shivaedev/test-story` from 0.46.0 to 0.46.1.

## 0.11.0 - 2026-11-08

### Breaking

- Move `testingOperation` from `@shivaedev/test-kits/jobs/testingOperation.ts` to `@shivaedev/test-kits/jobs/adapters/testingOperation.ts`, and `testingInspection` from the same module to `@shivaedev/test-kits/jobs/testingInspection.ts`; update imports to the new paths.

## 0.10.7 - 2026-11-08

### Changed

- Update `@shivaedev/contract` from 0.43.3 to 0.43.4.
- Update `@shivaedev/discord` from 0.4.2 to 0.4.3.
- Update `@shivaedev/email` from 0.7.6 to 0.7.7.
- Update `@shivaedev/identity` from 0.30.5 to 0.30.6.
- Update `@shivaedev/jobs` from 0.41.4 to 0.42.0.
- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.
- Update `@shivaedev/test-sql` from 0.24.7 to 0.24.8.
- Update `@shivaedev/test-story` from 0.45.5 to 0.45.6.
- Update `@shivaedev/webhooks` from 0.11.8 to 0.11.9.

## 0.10.6 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.
- Update `@shivaedev/identity` from 0.30.4 to 0.30.5.
- Update `@shivaedev/test-story` from 0.45.4 to 0.45.5.

## 0.10.5 - 2026-11-07

### Changed

- Update `@shivaedev/email` from 0.7.5 to 0.7.6.
- Update `@shivaedev/identity` from 0.30.3 to 0.30.4.
- Update `@shivaedev/jobs` from 0.41.3 to 0.41.4.
- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.
- Update `@shivaedev/test-sql` from 0.24.6 to 0.24.7.
- Update `@shivaedev/test-story` from 0.45.3 to 0.45.4.
- Update `@shivaedev/webhooks` from 0.11.7 to 0.11.8.

## 0.10.4 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/discord` from 0.4.1 to 0.4.2.
- Update `@shivaedev/email` from 0.7.4 to 0.7.5.
- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.
- Update `@shivaedev/jobs` from 0.41.2 to 0.41.3.
- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.
- Update `@shivaedev/test-sql` from 0.24.5 to 0.24.6.
- Update `@shivaedev/test-story` from 0.45.2 to 0.45.3.
- Update `@shivaedev/webhooks` from 0.11.6 to 0.11.7.

## 0.10.3 - 2026-11-07

### Changed

- Update `@shivaedev/webhooks` from 0.11.5 to 0.11.6.

## 0.10.2 - 2026-11-07

### Changed

- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/discord` from 0.4.0 to 0.4.1.
- Update `@shivaedev/email` from 0.7.3 to 0.7.4.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.
- Update `@shivaedev/jobs` from 0.41.1 to 0.41.2.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.
- Update `@shivaedev/test-sql` from 0.24.4 to 0.24.5.
- Update `@shivaedev/test-story` from 0.45.1 to 0.45.2.
- Update `@shivaedev/webhooks` from 0.11.4 to 0.11.5.

## 0.10.1 - 2026-11-07

### Changed

- Update `@shivaedev/email` from 0.7.2 to 0.7.3.
- Update `@shivaedev/identity` from 0.30.0 to 0.30.1.
- Update `@shivaedev/jobs` from 0.41.0 to 0.41.1.
- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.
- Update `@shivaedev/test-sql` from 0.24.3 to 0.24.4.
- Update `@shivaedev/test-story` from 0.45.0 to 0.45.1.
- Update `@shivaedev/webhooks` from 0.11.3 to 0.11.4.

## 0.10.0 - 2026-11-06

### Breaking

- Replace key-based `heard` assertions with delivered query values or mounted query completion signals. `watchHints` observes pushed query updates.

## 0.9.3 - 2026-11-06

### Changed

- Update `@shivaedev/email` from 0.7.1 to 0.7.2.
- Update `@shivaedev/identity` from 0.29.1 to 0.29.2.
- Update `@shivaedev/jobs` from 0.40.1 to 0.41.0.
- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.
- Update `@shivaedev/test-sql` from 0.24.2 to 0.24.3.
- Update `@shivaedev/test-story` from 0.44.1 to 0.44.2.
- Update `@shivaedev/webhooks` from 0.11.2 to 0.11.3.

## 0.9.2 - 2026-11-06

### Changed

- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.
- Update `@shivaedev/identity` from 0.29.0 to 0.29.1.
- Update `@shivaedev/test-story` from 0.44.0 to 0.44.1.

## 0.9.1 - 2026-11-06

### Changed

- Update `@shivaedev/test-story` from 0.43.0 to 0.44.0.

## 0.9.0 - 2026-11-06

### Changed

- Contract story listeners accept initial results alongside change hints.

### Breaking

- `HintViewer.hints` contains `QueryUpdate` values, including results. Custom readout renderers must handle `Result` and `Unchanged` alongside hints.

## 0.8.1 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.39.0 to 0.40.0.
- Update `@shivaedev/discord` from 0.3.0 to 0.4.0.
- Update `@shivaedev/email` from 0.6.0 to 0.7.0.
- Update `@shivaedev/identity` from 0.27.0 to 0.28.0.
- Update `@shivaedev/jobs` from 0.39.0 to 0.40.0.
- Update `@shivaedev/sql` from 0.42.0 to 0.43.0.
- Update `@shivaedev/test-sql` from 0.24.0 to 0.24.1.
- Update `@shivaedev/test-story` from 0.42.0 to 0.42.1.
- Update `@shivaedev/webhooks` from 0.11.0 to 0.11.1.

## 0.8.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.7.0 - 2026-11-05

### Breaking

- Replace `jobs/internal/` with `jobs/` in module imports.

## 0.6.0 - 2026-11-05

### Added

- Publish host process and controlled clock helpers, settled query observations and signed webhook delivery helpers.
- Publish `fakeOauthProvider` for application sign-in stories over real HTTP, with OAuth authorization codes, consent refusal, controlled expiry, profiles and OIDC discovery with signed ID tokens.

## 0.5.0 - 2026-11-04

### Added

- Publish a scoped fake GitHub App with real HTTP installation-token exchanges, configurable REST and GraphQL routes, provider fault controls and signed webhook delivery for application stories.

## 0.4.0 - 2026-11-04

### Added

- Provide the pg-boss testing controller in test-kits, using jobs’ public client and inspection service with the real PostgreSQL engine.

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.3.1 - 2026-11-04

### Changed

- Update `@shivaedev/email` from 0.4.0 to 0.4.1.
- Update `@shivaedev/identity` from 0.24.0 to 0.25.0.
- Update `@shivaedev/sql` from 0.37.0 to 0.38.0.
- Update `@shivaedev/test-sql` from 0.20.0 to 0.21.0.
- Update `@shivaedev/test-story` from 0.38.0 to 0.39.0.

## 0.3.0 - 2026-11-04

### Added

- Provides a stateful Discord provider with message HTTP routes and a native gateway socket boundary for stories running the real clients.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.2.2 - 2026-11-04

### Changed

- Update `@shivaedev/contract` from 0.34.0 to 0.35.0.
- Update `@shivaedev/identity` from 0.23.0 to 0.23.1.
- Update `@shivaedev/test-sql` from 0.18.2 to 0.19.0.
- Update `@shivaedev/test-story` from 0.37.0 to 0.37.1.

## 0.2.1 - 2026-11-04

### Changed

- Update `@shivaedev/contract` from 0.33.1 to 0.34.0.
- Update `@shivaedev/email` from 0.3.1 to 0.3.2.
- Update `@shivaedev/identity` from 0.22.1 to 0.23.0.
- Update `@shivaedev/sql` from 0.36.0 to 0.36.1.
- Update `@shivaedev/test-sql` from 0.18.1 to 0.18.2.
- Update `@shivaedev/test-story` from 0.36.1 to 0.37.0.

## 0.2.0 - 2026-11-03

### Added

- Issue valid MCP bearer tokens with `mcpBearerToken` using the application's Better Auth issuer, signing key and persisted consent grant, so application stories exercise live grant checks.

## 0.1.1 - 2026-11-03

### Changed

- Update `@shivaedev/identity` from 0.21.0 to 0.22.0.

## 0.1.0 - 2026-11-03

### Added

- Compose email inboxes, Better Auth session preconditions, PostgreSQL change assertions and native RPC subscription helpers in application story kits through domain-specific imports.
