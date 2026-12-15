package com.safeher.app.location

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject

enum class LiveShareStatus(val wireName: String) {
    STARTING("starting"),
    SHARING("sharing"),
    PAUSED("paused"),
    STOPPED("stopped"),
    INTERRUPTED("interrupted"),
    ERROR("error"),
}

object LiveShareErrors {
    const val INVALID_ARGUMENTS = "INVALID_ARGUMENTS"
    const val AUTH_MISMATCH = "AUTH_MISMATCH"
    const val AUTH_EXPIRED = "AUTH_EXPIRED"
    const val AUTH_SIGN_IN_FAILED = "AUTH_SIGN_IN_FAILED"
    const val SESSION_MISSING = "SESSION_MISSING"
    const val SECURE_STORAGE_FAILED = "SECURE_STORAGE_FAILED"
    const val LOCATION_PERMISSION_DENIED = "LOCATION_PERMISSION_DENIED"
    const val NOTIFICATION_PERMISSION_DENIED = "NOTIFICATION_PERMISSION_DENIED"
    const val LOCATION_UNAVAILABLE = "LOCATION_UNAVAILABLE"
    const val GPS_DISABLED = "GPS_DISABLED"
    const val GPS_UNAVAILABLE = "GPS_UNAVAILABLE"
    const val NETWORK_UNAVAILABLE = "NETWORK_UNAVAILABLE"
    const val SERVER_UNAVAILABLE = "SERVER_UNAVAILABLE"
    const val UPLOAD_PERMISSION_DENIED = "UPLOAD_PERMISSION_DENIED"
    const val UPLOAD_FAILED = "UPLOAD_FAILED"
    const val SERVICE_TERMINATED = "SERVICE_TERMINATED"
    const val SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
}

internal data class LiveShareIdentity(val uid: String, val projectId: String)

/**
 * Values the web app hands over once when sharing starts. The ID token is used only for the
 * custom-token exchange and is not kept after that.
 */
internal class LiveShareSetup(
    val identity: LiveShareIdentity,
    val apiKey: String,
    val appId: String,
    val apiBaseUrl: String,
    val idToken: String,
) {
    override fun toString(): String = "LiveShareSetup(uid=${identity.uid})"
}

object LiveShareState {
    @Volatile
    var serviceRunning: Boolean = false

    @Volatile
    var status: LiveShareStatus = LiveShareStatus.STOPPED

    @Volatile
    var errorCode: String? = null

    @Volatile
    var lastUploadAtMillis: Long? = null

    @Volatile
    var listener: ((JSObject) -> Unit)? = null

    @Volatile
    internal var activeIdentity: LiveShareIdentity? = null

    @Volatile
    private var pendingSetup: LiveShareSetup? = null

    internal fun offerSetup(setup: LiveShareSetup) {
        pendingSetup = setup
    }

    internal fun takeSetup(): LiveShareSetup? {
        val setup = pendingSetup
        pendingSetup = null
        return setup
    }

    internal fun clearSetup() {
        pendingSetup = null
        activeIdentity = null
    }

    fun update(newStatus: LiveShareStatus, newErrorCode: String?) {
        status = newStatus
        errorCode = newErrorCode
        listener?.invoke(payload())
    }

    fun payload(
        status: LiveShareStatus = this.status,
        errorCode: String? = this.errorCode,
    ): JSObject {
        val payload = JSObject()
        payload.put("status", status.wireName)
        errorCode?.let { payload.put("errorCode", it) }
        lastUploadAtMillis?.let { payload.put("lastUploadAt", it) }
        return payload
    }
}

fun hasFineLocationPermission(context: Context): Boolean =
    ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
        PackageManager.PERMISSION_GRANTED

fun hasNotificationPermission(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED
