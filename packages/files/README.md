# @shivaedev/files

Stores bytes under a name in a bucket and reads them back. The bucket is one on Railway, or any other that speaks S3.

```ts
import { Effect } from "effect";
import { Files } from "@shivaedev/files/server/Files.ts";

export const backUp = Effect.fn("backUp")(function* (noteId: string, drawing: Uint8Array) {
	const files = yield* Files;
	yield* files.put(`drawings/${noteId}`, drawing);
	return yield* files.get(`drawings/${noteId}`);
});
```

**`put` replaces what was there under the name.**

## Add it to the app

1. Make the bucket and hand its five variables to each service that uses it, in [your Railway file](https://github.com/ShivaeDev/platform/tree/main/packages/deploy#give-the-app-a-bucket).
2. Add the service to a module's [`services`](https://github.com/ShivaeDev/platform/tree/main/packages/server#put-your-modules-in):

   ```ts
   import { Layer } from "effect";
   import { FetchHttpClient } from "effect/http";
   import { bucketFiles } from "@shivaedev/files/server/bucketFiles.ts";

   export const files = bucketFiles.pipe(Layer.provide(FetchHttpClient.layer));
   ```

The app does not start without `BUCKET`, `ENDPOINT`, `REGION`, `ACCESS_KEY_ID` and `SECRET_ACCESS_KEY`, on your own machine too. Take them from the bucket's **Credentials** tab.

## When there is no file

`get` fails with `FileNotFound` when nothing was stored under the name. Everything else that goes wrong is an [`ApiClientError`](https://github.com/ShivaeDev/platform/tree/main/packages/http#failures). Let that one fail: an app that takes an outage for a missing file may start over and replace the real one.

## Test it

`memoryFiles()` keeps the files in memory. Give it to the app in your stories in place of `bucketFiles`:

```ts
import { memoryFiles } from "@shivaedev/test-kits/files/memory.ts";

const files = memoryFiles();
```

Everything that gets the same `files` sees the same files, so a story can store one before the app starts and read one after it.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/files effect
```
