package com.safeher.app.location

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.net.URI

@CapacitorPlugin(
    name = "SafeHerLocation",
    permissions = [
        Permission(
            alias = "location",
            strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION],
        ),
        Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS]),
    ],
)
class SafeHerLocationPlugin : Plugin() {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val session by lazy { LiveShareSession(context) }

    override fun load() {
        LiveShareState.listener = { payload ->
            mainHandler.post { notifyListeners(EVENT_STATUS_CHANGED, payload) }
        }
    }

    @PluginMethod
    fun checkPermissions(call: PluginCall) {
        call.resolve(permissionStates())
    }

    @PluginMethod
    fun requestPermissions(call: PluginCall) {
        requestPermissionForAliases(permissionAliases(), call, PERMISSION_CALLBACK)
    }

    @PermissionCallback
    fun permissionsCallback(call: PluginCall) {
        call.resolve(permissionStates())
    }

    @PluginMethod
    fun startSharing(call: PluginCall) {
        if (LiveShareState.serviceRunning) {
            call.reject("Live sharing is already running. Stop it before starting again.", LiveShareErrors.SERVICE_UNAVAILABLE)
            return
        }
        val setup = parseSetup(call)
        if (setup == null) {
            call.reject(SIGN_IN_AGAIN_MESSAGE, LiveShareErrors.INVALID_ARGUMENTS)
            return
        }
        if (!hasFineLocationPermission(context)) {
            call.reject("Allow precise location before starting live sharing.", LiveShareErrors.LOCATION_PERMISSION_DENIED)
            return
        }
        if (!hasNotificationPermission(context)) {
            call.reject(
                "Allow notifications for SafeHer so you can stop sharing from the notification.",
                LiveShareErrors.NOTIFICATION_PERMISSION_DENIED,
            )
            return
        }
        val intervalSeconds = (call.getInt("updateIntervalSeconds") ?: LocationShareService.DEFAULT_INTERVAL_SECONDS)
            .coerceIn(LocationShareService.MIN_INTERVAL_SECONDS, LocationShareService.MAX_INTERVAL_SECONDS)
        LiveShareState.offerSetup(setup)
        if (!startService(LocationShareService.ACTION_START, intervalSeconds * 1000L)) {
            LiveShareState.clearSetup()
            call.reject("Live sharing could not start in the background.", LiveShareErrors.SERVICE_UNAVAILABLE)
            return
        }
        call.resolve(LiveShareState.payload(LiveShareStatus.STARTING, null))
    }

    @PluginMethod
    fun pauseSharing(call: PluginCall) {
        sendServiceAction(call, LocationShareService.ACTION_PAUSE)
    }

    @PluginMethod
    fun resumeSharing(call: PluginCall) {
        sendServiceAction(call, LocationShareService.ACTION_RESUME)
    }

    @PluginMethod
    fun stopSharing(call: PluginCall) {
        sendServiceAction(call, LocationShareService.ACTION_STOP)
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        call.resolve(statusObject())
    }

    private fun parseSetup(call: PluginCall): LiveShareSetup? {
        val uid = call.getString("uid")?.takeIf { UID_PATTERN.matches(it) } ?: return null
        val projectId = call.getString("projectId")?.takeIf { PROJECT_ID_PATTERN.matches(it) } ?: return null
        val apiKey = call.getString("apiKey")?.takeIf { API_KEY_PATTERN.matches(it) } ?: return null
        val appId = call.getString("appId")?.takeIf { APP_ID_PATTERN.matches(it) } ?: return null
        val apiBaseUrl = call.getString("apiBaseUrl")?.takeIf { isHttpsUrl(it) } ?: return null
        val idToken = call.getString("idToken")?.takeIf { it.isNotBlank() } ?: return null
        return LiveShareSetup(LiveShareIdentity(uid, projectId), apiKey, appId, apiBaseUrl, idToken)
    }

    private fun sendServiceAction(call: PluginCall, action: String) {
        if (!LiveShareState.serviceRunning) {
            if (action == LocationShareService.ACTION_STOP) markStoppedWithoutService()
            call.resolve(statusObject())
            return
        }
        if (!startService(action, null)) {
            call.reject("Live sharing service is unavailable.", LiveShareErrors.SERVICE_UNAVAILABLE)
            return
        }
        call.resolve(statusObject())
    }

    private fun markStoppedWithoutService() {
        session.setActive(false)
        LiveShareState.clearSetup()
        LiveShareAuth.signOut()
        LiveShareState.update(LiveShareStatus.STOPPED, null)
    }

    private fun startService(action: String, intervalMs: Long?): Boolean {
        val intent = Intent(context, LocationShareService::class.java).setAction(action)
        intervalMs?.let { intent.putExtra(LocationShareService.EXTRA_INTERVAL_MS, it) }
        return try {
            if (action == LocationShareService.ACTION_START) {
                LiveShareState.serviceRunning = true
                ContextCompat.startForegroundService(context, intent)
            } else {
                context.startService(intent)
            }
            true
        } catch (error: RuntimeException) {
            if (action == LocationShareService.ACTION_START) LiveShareState.serviceRunning = false
            false
        }
    }

    private fun statusObject(): JSObject {
        val isInterrupted = !LiveShareState.serviceRunning && session.wasActive()
        return if (isInterrupted) {
            LiveShareState.payload(LiveShareStatus.INTERRUPTED, LiveShareErrors.SERVICE_TERMINATED)
        } else {
            LiveShareState.payload()
        }
    }

    private fun permissionStates(): JSObject {
        val states = JSObject()
        states.put("location", permissionValue(hasFineLocationPermission(context)))
        states.put("notifications", permissionValue(hasNotificationPermission(context)))
        return states
    }

    private fun permissionAliases(): Array<String> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            arrayOf(ALIAS_LOCATION, ALIAS_NOTIFICATIONS)
        } else {
            arrayOf(ALIAS_LOCATION)
        }

    private fun permissionValue(granted: Boolean): String = if (granted) "granted" else "denied"

    companion object {
        private const val EVENT_STATUS_CHANGED = "sharingStatusChanged"
        private const val PERMISSION_CALLBACK = "permissionsCallback"
        private const val ALIAS_LOCATION = "location"
        private const val ALIAS_NOTIFICATIONS = "notifications"
        private const val SIGN_IN_AGAIN_MESSAGE = "Sign in again before starting live sharing."
        private val UID_PATTERN = Regex("^[A-Za-z0-9_-]{1,128}$")
        private val PROJECT_ID_PATTERN = Regex("^[a-z0-9-]{1,128}$")
        private val API_KEY_PATTERN = Regex("^[A-Za-z0-9_-]{20,128}$")
        private val APP_ID_PATTERN = Regex("^[A-Za-z0-9:._-]{1,256}$")

        private fun isHttpsUrl(value: String): Boolean = runCatching {
            val uri = URI(value)
            uri.scheme == "https" && !uri.host.isNullOrBlank()
        }.getOrDefault(false)
    }
}
