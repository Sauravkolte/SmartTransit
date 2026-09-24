# Add project specific ProGuard rules here.
-keepattributes Signature
-keepattributes *Annotation*
-dontwarn sun.misc.**

# Retrofit & Gson
-keep class com.smarttransit.driver.data.model.** { *; }
-keep class retrofit2.** { *; }
-keepclasseswithmembers class * {
    @retrofit2.http.* <methods>;
}

# Room
-keep class androidx.room.** { *; }
-keep class * extends androidx.room.RoomDatabase
