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

   Without the key it writes no update and says so, so a preview needs none. A host at the app's `origin` that starts without an update logs an error.

5. Serve it. `nativeUpdates` reads `dist-updates/` in the folder where the host starts:

   ```ts
   import { nativeUpdates } from "@shivaedev/native/server/nativeUpdates.ts";

   const routes = Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp), nativeUpdates(nativeApp));
   ```

6. Deploy the site first, then release the store builds with the part.

## What the person sees

A new page starts by itself at the next start of the app. Before that, [the notice for a new version](https://github.com/ShivaeDev/platform/tree/main/packages/react#after-a-deployment) offers it with Restart, as soon as it is on the phone. You write nothing for it. After the restart the person is on the screen where they were, still signed in.

Restart waits while a command has no answer yet.

When the new page needs a newer store build than this one, the notice says "A new version is in the store." and its button opens the store, or with the [`storeUpdates` part](../README.md#offer-the-stores-update) on Android downloads that build. On an iPhone, as long as the App Store does not have the app, it says "A new version is in TestFlight." and opens TestFlight.

## Tell Apple

Apple's guideline [2.5.2](https://developer.apple.com/app-store/review/guidelines/#software-requirements) does not let an app download code that changes its features, while its developer agreement allows downloaded scripts that keep the app's purpose. So say openly what the part does, in English, in both places that a reviewer reads: **TestFlight > Test Information > Review Notes** and the version's **App Review Information > Notes**.

> This app is our website as an installed app, with native features added. Its screens are web pages (HTML, CSS and JavaScript) that run in the system's web view.
>
> Like the website, these pages are updated often, with fixes and with new or improved features. The app downloads newer pages from our own server, checks their signature and shows "A new version is ready" with a Restart button. If the person does not restart, the new pages start the next time the app opens. The pages and our server change together, so older pages may stop working with it.
>
> The app is for [its purpose, in one sentence], and these updates stay within that. Native code, permissions and that purpose change only with a build that you review.
>
> If this is not acceptable, please tell us which part, and we will change it.

Fill in the purpose, and send only what is true of your app. Something that changes its purpose, or needs new native code, waits for a store build.

## When to raise `minimumBuild`

A page that calls a plugin the installed app does not have breaks on every phone that takes it. So when a change adds or changes a plugin, a permission or anything else native:

1. Raise `minimumBuild` to the number of the first store build that has it, in the same commit.
2. Release that store build.
3. Deploy the site.

Phones with an older build keep their page, and the notice sends people to the store or to TestFlight.

Overview in the [admin area](https://github.com/ShivaeDev/platform/tree/main/packages/admin#count-what-people-use) lists the builds and pages that phones have. Look there before you stop supporting an old build, and after a deploy to see that phones took the new page. A phone is counted each time the app starts or comes back, and nobody is named.

You do not raise it for a new major version of Capacitor. The page names the Capacitor it was built with, and an app with an older one keeps its page and sends people to the store. **Release the store build before you deploy such a page.** Otherwise people are sent to a store that has nothing new for them.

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
