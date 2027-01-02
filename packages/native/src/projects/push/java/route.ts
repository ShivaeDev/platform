import type { NativeApp } from "#NativeApp.ts";
import { quoted } from "#projects/push/quoted.ts";
import { pushLink } from "#pushLink.ts";

// A tap or a button starts the app's activity directly, because Android 12 and later let no receiver do so.
export function javaRoute(app: NativeApp): string {
	return `package ${app.id};

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

final class PushRoute {
    static final String TAG = "${app.id}.push.tag";

    private PushRoute() {}

    static PendingIntent ofPlaceholder(Context context, String tag) {
        return activity(context, tag, opens(null).putExtra(TAG, tag));
    }

    // The tag tells the app which notification to take away once it is open, so one that stays goes without.
    static PendingIntent of(Context context, PushMessage message) {
        return to(context, message, message.route);
    }

    static PendingIntent to(Context context, PushMessage message, String route) {
        Intent intent = opens(route);
        return activity(context, message.id, message.staysUntil > 0 ? intent : intent.putExtra(TAG, message.id));
    }

    private static Intent opens(String route) {
        return route == null
            ? new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            : new Intent(Intent.ACTION_VIEW, Uri.parse(${quoted(pushLink(app, ""))} + route));
    }

    private static PendingIntent activity(Context context, String tag, Intent intent) {
        intent.setClass(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, tag.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
`;
}
