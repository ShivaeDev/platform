// What an Android notification that stays has beside the others, and what it remembers of its message for a later change or withdrawal.
export function javaStanding(id: string): string {
	return `package ${id};

import android.app.Notification;
import android.os.Bundle;
import androidx.core.app.NotificationCompat;

final class PushStanding {
    private static final String ENDS = "${id}.push.ends";
    private static final String SENT = "${id}.push.sent";

    private PushStanding() {}

    static void stay(NotificationCompat.Builder notice, PushMessage message) {
        Bundle kept = new Bundle();
        kept.putLong(ENDS, message.staysUntil);
        kept.putLong(SENT, message.sentAt);
        notice.addExtras(kept).setAutoCancel(false).setOngoing(true).setTimeoutAfter(Math.max(message.staysUntil - System.currentTimeMillis(), 1));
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
