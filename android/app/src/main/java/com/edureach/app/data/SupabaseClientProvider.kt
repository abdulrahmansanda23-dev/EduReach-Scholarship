package com.edureach.app.data

import com.edureach.app.BuildConfig
import io.github.jan.tennert.supabase.SupabaseClient
import io.github.jan.tennert.supabase.auth.Auth
import io.github.jan.tennert.supabase.createSupabaseClient
import io.github.jan.tennert.supabase.functions.Functions
import io.github.jan.tennert.supabase.postgrest.Postgrest
import io.github.jan.tennert.supabase.storage.Storage

/**
 * Provides the Supabase client configured exclusively with the project URL
 * and publishable anon key from BuildConfig (local.properties).
 * NEVER embed the Supabase service_role key in the mobile client.
 */
object SupabaseClientProvider {
    val isConfigured: Boolean
        get() = BuildConfig.SUPABASE_URL.startsWith("https://") &&
            BuildConfig.SUPABASE_ANON_KEY.isNotBlank() &&
            !BuildConfig.SUPABASE_URL.contains("your-project-ref")

    val client: SupabaseClient by lazy {
        createSupabaseClient(
            supabaseUrl = BuildConfig.SUPABASE_URL,
            supabaseKey = BuildConfig.SUPABASE_ANON_KEY
        ) {
            install(Auth)
            install(Postgrest)
            install(Storage)
            install(Functions)
        }
    }
}
