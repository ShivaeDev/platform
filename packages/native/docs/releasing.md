# Releasing to testers

The accounts and keys that [`release`](https://github.com/ShivaeDev/platform/tree/main/packages/native#release-to-testers) needs, the first release for each store, and what to do when one fails. An iOS release needs a Mac. An Android release runs on a Mac or [on Linux](#release-android-from-linux).

With `--dry-run` it uploads nothing. The signed file stays in `android/releases/` or `ios/releases/`.

**A TestFlight build stops opening 90 days after its upload,** so release a new one to your testers before then.

## Where the keys live

Keys stay outside the repository. `release` finds them through variables, and names each one that is missing with what belongs into it. They hold names and paths and no secret, so keep them in a file beside your keys, with full paths, and load it before a release:

```sh
# ~/keys/notes.env
ANDROID_SIGNING_STORE_FILE=/Users/ada/keys/notes-upload.jks
ANDROID_SIGNING_KEY_ALIAS=notes-upload
PLAY_SERVICE_ACCOUNT_FILE=/Users/ada/keys/notes-play.json
APPLE_API_KEY_ID=ABC123DEFG
APPLE_API_ISSUER_ID=00000000-0000-0000-0000-000000000000
```

```sh
set -a; . ~/keys/notes.env; set +a
```

**Back up the keystore, its password and the `.p8` file in a password manager.** Apple offers the `.p8` for download only once.

## The first Android release

1. Create a [Google Play developer account](https://play.google.com/console/signup).
2. In [Play Console](https://play.google.com/console), choose **Create app** and enter the name and the `id` of your declaration as the package name.
3. Install JDK 21 and the Android SDK, with [Android Studio or its command line tools](https://developer.android.com/studio). Set `JAVA_HOME` and `ANDROID_HOME`.
4. Make your upload key, which proves to Google that a build is yours. The command asks for a password; let your password manager make one of plain letters and digits:

   ```sh
   mkdir -p -m 700 ~/keys
   "$JAVA_HOME/bin/keytool" -genkeypair -keystore ~/keys/notes-upload.jks -alias notes-upload -dname "CN=Notes" -keyalg RSA -keysize 2048 -validity 10000
   ```

5. Put that password into the Mac's Keychain, under your app's id and the key's alias. The command asks for it, and a release reads it from there:

   ```sh
   security add-generic-password -s com.example.notes-android-upload -a notes-upload -w
   ```

6. Make the first file. Google Play takes the first build of an app only by hand, so this is a dry run:

   ```sh
   pnpm shivaedev-native release android --build 1 --version 1.0.0 --dry-run
   ```

7. In Play Console, open **Test and release > Testing > Internal testing**, create a release, upload the file that the command named, and roll it out.
8. If the declaration has an `association`, copy the SHA-256 fingerprint of the **app signing key** from Play Console's page on Play app signing into `playCertificates`, commit, and deploy your site. It is not the upload key's fingerprint, because Google signs the app again. **Do this before your testers install the app:** until Android reads the file again, which can take until the next update of the app, your links open the browser.
9. On the **Testers** tab, add your testers' email addresses and send them the link it shows.
10. Let the command upload the next builds. In the [Google Cloud console](https://console.cloud.google.com), create a project, enable the **Google Play Android Developer API**, create a service account under **IAM & Admin > Service Accounts**, and add a JSON key under its **Keys** tab. Then invite the service account's email address in Play Console under **Users and permissions**, with **View app information** and **Release apps to testing tracks** for your app.

While Google Play still counts the app as a draft, the command says so, and you roll each build out in Play Console yourself.

### When something waits in Play Console

Google Play sends the changes of an app for review together, so an upload could take along a public release that you only saved. **Send or discard everything under Publishing overview before you release.** The command stops for a release that waits on another track, but it does not see other changes, such as a new store listing.

## Release Android from Linux

A Mac has the keystore's password in its Keychain. Linux asks 1Password for it at each release, so the password is never in a file.

1. In 1Password, make a vault for releases only, such as `Releases`, because a service account cannot read your private vault. Add an item `Notes upload key` with the `password`, and attach `notes-upload.jks` and `notes-play.json` to it.
2. [Create a service account](https://www.1password.dev/service-accounts/get-started) that may only read that vault. **Whoever has its token can read everything in the vault,** and you cannot change later what it may read.
3. On the Linux computer, install 1Password's command [`op`](https://www.1password.dev/cli/install-server), JDK 21 and the Android SDK. Set the secret `OP_SERVICE_ACCOUNT_TOKEN` to the token, for example in the settings of your cloud environment.
4. Fetch the two files, and name the place of the password:

   ```sh
   mkdir -p -m 700 ~/keys
   op read --out-file ~/keys/notes-upload.jks "op://Releases/Notes upload key/notes-upload.jks"
   op read --out-file ~/keys/notes-play.json "op://Releases/Notes upload key/notes-play.json"
   export ANDROID_SIGNING_STORE_FILE=~/keys/notes-upload.jks ANDROID_SIGNING_KEY_ALIAS=notes-upload PLAY_SERVICE_ACCOUNT_FILE=~/keys/notes-play.json
   export ANDROID_SIGNING_PASSWORD_REFERENCE="op://Releases/Notes upload key/password"
   ```

Then release as on a Mac.

## The first iOS release

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/).
2. Install Xcode 27 or newer from the App Store and open it once. The `tabBar` part needs [27.1 or later](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/tab-bar.md).
3. Register the `id` of your declaration as an App ID under [Certificates, Identifiers & Profiles > Identifiers](https://developer.apple.com/account/resources/identifiers/list). With an `association`, tick **Associated Domains**. With the `push` part, do the [steps for the iPhone](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#set-push-up-once) too, and with `ios.widgets` those for [widgets](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/widgets.md#on-the-iphone).
4. In [App Store Connect](https://appstoreconnect.apple.com), choose **Apps > + > New App** and pick that bundle id.
5. Make a key under **Users and Access > Integrations > App Store Connect API > Team Keys**, with **Admin** access. Download the `.p8` file into `~/.appstoreconnect/private_keys/` and note the key's ID and the Issuer ID.
6. In **Xcode > Settings > Accounts**, sign in, select your team, choose **Manage Certificates** and add an **Apple Distribution** certificate. Export it with a password and back it up too.
7. If the declaration has an `association`, deploy your site. An iPhone reads the site's file when it installs the app.
8. Release the first build:

   ```sh
   pnpm shivaedev-native release ios --build 1 --version 1.0.0
   ```

9. Apple processes the build, usually within half an hour. With the `updates` part, first [tell the reviewers about it](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md#tell-the-reviewers). Then add your testers under **TestFlight** in App Store Connect.

## When a release fails

The last line says where the build is:

- **The store released nothing.** Remove the cause and run the command again.
- **The store may have received the build.** Wait half an hour and run the same command again. It stops at once if the store has the build.

### Maven Central answers 429

Computers in the cloud share one address, and its downloads are used up. Let Gradle take Google's copy on that computer, with this file as `~/.gradle/init.d/mirror.gradle`:

```groovy
allprojects {
    [buildscript.repositories, repositories]*.withType(MavenArtifactRepository) {
        if (it.url.host == 'repo.maven.apache.org') it.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
    }
}
```

### A permission nobody declared

The release stops when the signed app asks for a permission that neither the declaration nor a plugin in your `package.json` names, because a library behind a plugin brought it. Decide on it in the Android manifest of [a plugin of your own](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/own-plugins.md): name the permission to keep it, or remove it with `tools:node="remove"`.

A removal reaches only the manifests merged after its own, and plugins merge in the order of their names. So `@app/notes-phone` can remove a permission that `@capacitor/haptics` names, and `notes-phone` cannot.

On iOS a question to the person, such as `NSCameraUsageDescription`, stops the release in the same way. Name the camera and the microphone under [`asks`](https://github.com/ShivaeDev/platform/tree/main/packages/native#use-the-camera-and-the-microphone), and any other under [`ios.purposes`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/own-plugins.md#what-ios-asks-the-person).
