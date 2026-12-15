package com.safeher.app.location

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/** Stores only whether sharing was active, so an interrupted session can be reported. No credentials are stored here. */
class LiveShareSession(context: Context) {
    private val prefs = EncryptedSharedPreferences.create(
        context,
        PREFS_FILE_NAME,
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )

    fun wasActive(): Boolean = prefs.getBoolean(KEY_ACTIVE, false)

    fun setActive(active: Boolean): Boolean = prefs.edit().putBoolean(KEY_ACTIVE, active).commit()

    companion object {
        private const val PREFS_FILE_NAME = "safeher_live_share"
        private const val KEY_ACTIVE = "active"
    }
}
