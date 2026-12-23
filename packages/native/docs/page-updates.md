# Page updates

With the `updates` part, an installed app takes a newer page from your host: the HTML, scripts, styles and pictures that Vite builds. A fix reaches people the hour you deploy it. Native code and plugins still need a store release.

## Set it up once

1. Make the key pair that signs your updates, in a file outside the repository:

   ```sh
   pnpm shivaedev-native updates keys ~/keys/notes-update.pem
   ```

   It prints the public key for the declaration. Keep a copy of the file in a password manager. [Without it no installed app takes another update](#when-the-key-is-lost-or-leaked).

2. Set the content of the file as the secret `NATIVE_UPDATE_KEY` where your site is built. Most hosts give their build variables to the running site too, so a flaw in the site could expose the key. If you do not want that, build in a CI job that alone has the key, and deploy the `dist-updates/` it made with the site.

3. Declare the part with the public key and the first store builds that will have it, and hand `updates` from `@shivaedev/native/client/parts/updates.ts` to `startNative` [like every part](../README.md#choose-optional-parts):

   ```ts
   parts: {
   	updates: { minimumBuild: { android: 1, ios: 1 }, publicKey: "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA…" },
   },
   ```

4. Make the update in your host's build command, after the web build:

   ```sh
   pnpm build && pnpm exec shivaedev-native updates build
   ```

   Without the key it writes no update and says so, so a preview needs none.

5. Serve it. `nativeUpdates` reads `dist-updates/` in the folder where the host starts:

   ```ts
   import { nativeUpdates } from "@shivaedev/native/server/nativeUpdates.ts";

   const routes = Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp), nativeUpdates(nativeApp));
   ```

6. Deploy the site first, then release the store builds with the part.

## Show the offer

A new page starts by itself at the next start of the app. Offer it at once like this:

```tsx
import { useAtomValue } from "@effect/atom-react";
import { pageUpdate, takePageUpdate } from "@shivaedev/native/client/pageUpdate.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";

export function PageUpdateBar() {
	const update = useAtomValue(pageUpdate);
	const take = useAction(takePageUpdate);
	if (update.status === "ready" && update.waitsFor === "nothing") {
		return (
			<button onClick={() => take.dispatch()} type="button">
				Restart into the new version
			</button>
		);
	}
	if (update.status === "tooOld") {
		return (
			<button onClick={() => take.dispatch()} type="button">
				Update the app in the store
			</button>
		);
	}
	return null;
}
```

`waitsFor` says [what holds the restart](../README.md#update-the-page-without-a-store-release), so you can tell the person:

- `"typing"`: a form on the screen holds text that is not saved.
- `"saving"`: a command has no answer yet. It wins over `"typing"`, because a form that saves still holds its text.
- `"nothing"`: the app can restart.

In the first two cases `takePageUpdate` fails and the app does not restart. After the restart the person is on the screen where they were, still signed in.

`tooOld` means that the new page needs a newer store build than this one, and the action opens the store.

## When to raise `minimumBuild`

A page that calls a plugin the installed app does not have breaks on every phone that takes it. So when a change adds or changes a plugin, a permission or anything else native:

1. Raise `minimumBuild` to the number of the first store build that has it, in the same commit.
2. Release that store build.
3. Deploy the site.

Phones with an older build keep their page and show `tooOld`.

You do not raise it for a new major version of Capacitor. The page names the Capacitor it was built with, and an app with an older one keeps its page and shows `tooOld`. **Release the store build before you deploy such a page.** Otherwise people are sent to a store that has nothing new for them.

## When a new page does not start

A page that throws while it renders, or draws nothing, is taken back by the phone, which returns to the page before it and never takes the broken one again. Your host's error log says so.

A page that draws an error screen, or fails later, counts as started. Test a page before you deploy it.

## Roll back

Phones refuse a page older than the one they run, so an older build on the host does not bring them back. **Deploy the revert as a new build.**

A new store build starts with the page it was built with, and takes only updates built after it.

## When the key is lost or leaked

Without the private key no installed app takes another update. With a leaked one, somebody who also controls what your host answers can put their page into your app, so act at once. Both have the same way out:

1. Make a new pair with `updates keys`, put its public key into the declaration and raise `minimumBuild` to the next store build.
2. Deploy the site with the new key.
3. Release that store build.

Phones with an older build keep their page until the person updates from the store. The `storeUpdates` part offers it to them.
