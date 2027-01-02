// What an Android notification that stays has beside the others, and what it remembers of its message for a later change or withdrawal.
export function javaStanding(id: string): string {
	return `package ${id};

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Bundle;
import androidx.core.app.NotificationCompat;

final class PushStanding {
    private static final String ENDS = "${id}.push.ends";
    private static final String KEY = "${id}.push.key";
    private static final String SENT = "${id}.push.sent";

    private PushStanding() {}

    static void stay(NotificationCompat.Builder notice, PushMessage message) {
        Bundle kept = new Bundle();
        kept.putLong(ENDS, message.staysUntil);
        kept.putLong(SENT, message.sentAt);
        kept.putString(KEY, message.key);
        notice.addExtras(kept).setGroup(group(message.id)).setAutoCancel(false).setOngoing(true).setTimeoutAfter(Math.max(message.staysUntil - System.currentTimeMillis(), 1));
        if (message.progress >= 0) {
            notice.setProgress(100, (int) Math.round(Math.min(message.progress, 1) * 100), false);
        }
        if (message.countdown > 0) {
            notice.setWhen(message.countdown).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true);
        }
        // From Android 16 on, a phone may show a promoted notification beside its camera.
        String chip = message.chip == null && message.progress >= 0 && message.countdown == 0
            ? Math.round(Math.min(message.progress, 1) * 100) + "%"
            : message.chip;
        if (chip != null || message.countdown > 0) {
            notice.setRequestPromotedOngoing(true).setShortCriticalText(chip);
        }
    }

    // From Android 16 on, two notifications without a group of their own are pressed into one, and a group counts only with a summary. Android
    // draws a group of one as that one alone.
    static void keepApart(Context context, PushMessage message, NotificationCompat.Builder summary) {
        if (message.staysUntil > 0) {
            summary.setGroup(group(message.id)).setGroupSummary(true).setSilent(true).setTimeoutAfter(Math.max(message.staysUntil - System.currentTimeMillis(), 1));
            context.getSystemService(NotificationManager.class).notify(group(message.id), 0, summary.build());
        }
    }

    static void forget(Context context, String tag) {
        context.getSystemService(NotificationManager.class).cancel(group(tag), 0);
    }

    private static String group(String tag) {
        return "standing/" + tag;
    }

    static String keyOf(Notification shown) {
        return shown.extras.getString(KEY);
    }

    static long sentAt(Notification shown) {
        return shown.extras.getLong(SENT, shown.when);
    }

    // Zero for one that does not stay.
    static long endsAt(Notification shown) {
        return shown.extras.getLong(ENDS, 0);
    }
}
`;
}
