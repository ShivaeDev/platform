// The template's file holds only comments. WorkManager, which a plugin may bring, creates its Room database by reflection as the app starts,
// and R8 has removed that constructor since Android's Gradle plugin 9, because the rule of an older Room keeps the class alone.
export const SHRINKER_RULES = "-keep class * extends androidx.room.RoomDatabase { <init>(); }\n";
