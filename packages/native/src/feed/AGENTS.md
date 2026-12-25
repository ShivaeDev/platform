# Updates

`updates` lets the host change the page of installed apps, so it leans to the safe side as `release` does.

**What a phone trusts.** Only a release that the app's own key signed for its id, its host and the one channel, and never one older than the page it runs. The page checks the release, and the plugin's native code installs only an archive that the same RSA key sealed. The key does nothing else: any 64-byte value that it signed would pass as an archive's checksum.

**Where the key lives.** In the build for production, which is normally the host's own build, and no command prints it. The host also gives it to the running site. That is the intended path, so nothing refuses it or warns about it.

**Which page runs.** A page knows its own version from the `<meta>` that the build writes into it, and finds a held page by the checksum of its archive, not by the plugin's labels. It counts as started only once it has drawn, so a check of the part must not wait for an answer of the phone before it has looked at the page. A broken download or a rolled-back page must never stop later updates, and once the app has drawn, only the person's press on Restart starts the page again.

**No package of its own.** Signing and checking run on `effect/jose` with Web Crypto, the same code in Node and in both WebViews; the seal is on `node:crypto` in the shape the plugin reads, and the archive is Effect's own `Zip`. So the part adds nothing to an app but its plugin.

The plugin's behaviour comes from its native source and from real devices: a change to how the part calls it or to its settings needs both phones before it counts as proven.
