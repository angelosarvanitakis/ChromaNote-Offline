# Keep Room entities and DAOs
-keep class com.chromanote.offline.data.** { *; }
-keepclassmembers class * extends androidx.room.RoomDatabase {
    <init>();
}
