# Native plugins of your own

Native code of your own, such as reading health data or scanning a barcode, goes into a local Capacitor plugin: a package with its own Android manifest and Swift package, which your application lists in its `package.json`. `sync` links it like every other plugin.

**The Swift package is called after the npm name**, without the `@` and with each part capitalized: `@notes/health` and `notes-health` both become `NotesHealth`. Give the package and its library product that name in `Package.swift`.

`sync` points the Capacitor dependency in the plugin's `Package.swift` at the Capacitor of your app and raises its iOS version to 16. Commit that change; later syncs leave the file as it is.

On Android everything stands in the plugin's own manifest: permissions, activities, services, receivers and providers. The declaration has nothing to add.

For widgets on the home screen, see [Widgets](widgets.md).

## What iOS asks the person

On iOS the declaration names the sentence of each question to the person and each entitlement:

```ts
export const nativeApp = defineNativeApp({
	// the keys above
	ios: {
		entitlements: {
			"com.apple.developer.healthkit": true,
			"com.apple.developer.healthkit.access": [],
			"com.apple.developer.healthkit.background-delivery": true,
		},
		purposes: {
			"NSCameraUsageDescription": "Notes scans a barcode into a note.",
			"NSHealthShareUsageDescription": "Notes shows your steps beside your notes of the day.",
			"NSHealthUpdateUsageDescription": "Notes saves the walks you note down.",
			"NSMicrophoneUsageDescription": "Notes records a voice note.",
		},
	},
});
```

Give each entitlement the value that the App Store's signature holds, because `release` compares the two. Apple signs an entitlement only for an App ID that has its capability, such as HealthKit, in your developer account.

## Run code when the app starts

Some plugins have to start before the page, or without it. On Android a provider in the plugin's manifest runs each time the app's process starts.

On iOS a plugin's `load()` comes too late: the page's bridge calls it, and iOS may start the app in the background without a page, for example to deliver new health data. Use an Objective-C class whose `+load` waits for the launch. Give the Swift package an Objective-C target beside its Swift one:

```swift
products: [.library(name: "NotesHealth", targets: ["NotesHealthPlugin", "NotesHealthLaunch"])],
targets: [
    .target(name: "NotesHealthLaunch", path: "ios/Sources/NotesHealthLaunch"),
    .target(
        name: "NotesHealthPlugin",
        dependencies: [.product(name: "Capacitor", package: "capacitor-ios")],
        path: "ios/Sources/NotesHealthPlugin")
]
```

Its header is `include/NotesHealthLaunch.h`:

```objc
#import <Foundation/Foundation.h>

@interface NotesHealthLaunch : NSObject
@end
```

The class in `NotesHealthLaunch.m` finds the Swift class by its Objective-C name:

```objc
#import <UIKit/UIKit.h>
#import "NotesHealthLaunch.h"

@implementation NotesHealthLaunch

+ (void)load {
    [NSNotificationCenter.defaultCenter addObserverForName:UIApplicationDidFinishLaunchingNotification object:nil queue:nil
        usingBlock:^(NSNotification *notification) {
            [NSClassFromString(@"NotesHealthDelivery") performSelector:@selector(resume)];
        }];
}

@end
```

The Swift class does the work:

```swift
import HealthKit

@objc(NotesHealthDelivery)
public class NotesHealthDelivery: NSObject {
    static let store = HKHealthStore()

    @objc public static func resume() {
        let steps = HKQuantityType(.stepCount)
        store.execute(HKObserverQuery(sampleType: steps, predicate: nil) { _, done, _ in done() })
        store.enableBackgroundDelivery(for: steps, frequency: .immediate) { _, _ in }
    }
}
```

The simulator never wakes an app for new health data, so try that on an iPhone.
