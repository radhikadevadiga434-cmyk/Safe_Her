package com.safeher.app.location

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.location.LocationManagerCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationAvailability
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import java.io.IOException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException

/**
 * Foreground service that shares location while the user has started it from the app. Flags that
 * change state are read and written on the main looper; network work runs on a single background thread.
 */
class LocationShareService : Service() {
    private lateinit var session: LiveShareSession
    private lateinit var fusedClient: FusedLocationProviderClient
    private lateinit var uploadExecutor: ExecutorService
    private val mainHandler = Handler(Looper.getMainLooper())

    @Volatile
    private var isPaused = false

    @Volatile
    private var isSignedIn = false

    @Volatile
    private var isTerminating = false

    private var updateIntervalMs = DEFAULT_INTERVAL_MS

    private val locationCallback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val location = result.lastLocation ?: return
            runInBackground { uploadAndReport(location) }
        }

        override fun onLocationAvailability(availability: LocationAvailability) {
            if (availability.isLocationAvailable || isPaused || isTerminating || !isSignedIn) return
            setStatus(LiveShareStatus.SHARING, if (isGpsEnabled()) LiveShareErrors.GPS_UNAVAILABLE else LiveShareErrors.GPS_DISABLED)
        }
    }

    override fun onCreate() {
        super.onCreate()
        session = LiveShareSession(this)
        fusedClient = LocationServices.getFusedLocationProviderClient(this)
        uploadExecutor = Executors.newSingleThreadExecutor()
        createNotificationChannel()
        LiveShareState.serviceRunning = true
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> startSharing(intent.getLongExtra(EXTRA_INTERVAL_MS, DEFAULT_INTERVAL_MS))
            ACTION_PAUSE -> pauseSharing()
            ACTION_RESUME -> resumeSharing()
            ACTION_STOP -> terminate(LiveShareStatus.STOPPED, null, reportStopped = true)
            else -> stopSelf(startId)
        }
        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        fusedClient.removeLocationUpdates(locationCallback)
        uploadExecutor.shutdown()
        LiveShareState.serviceRunning = false
        super.onDestroy()
    }

    private fun startSharing(requestedIntervalMs: Long) {
        if (!startAsForeground(LiveShareStatus.STARTING, null)) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.SERVICE_UNAVAILABLE, reportStopped = false)
            return
        }
        val setup = LiveShareState.takeSetup()
        if (setup == null) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.SESSION_MISSING, reportStopped = false)
            return
        }
        if (!hasFineLocationPermission(this)) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.LOCATION_PERMISSION_DENIED, reportStopped = false)
            return
        }
        if (!hasNotificationPermission(this)) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.NOTIFICATION_PERMISSION_DENIED, reportStopped = false)
            return
        }
        if (!session.setActive(true)) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.SECURE_STORAGE_FAILED, reportStopped = false)
            return
        }
        updateIntervalMs = requestedIntervalMs.coerceIn(
            LocationShareService.MIN_INTERVAL_SECONDS * 1000L,
            LocationShareService.MAX_INTERVAL_SECONDS * 1000L,
        )
        isPaused = false
        isSignedIn = false
        LiveShareState.activeIdentity = setup.identity
        setStatus(LiveShareStatus.STARTING, null)
        runInBackground { completeSignIn(setup) }
    }

    private fun completeSignIn(setup: LiveShareSetup) {
        val errorCode = LiveShareAuth.signIn(this, setup)
        mainHandler.post {
            if (isTerminating) return@post
            if (errorCode != null) {
                terminate(LiveShareStatus.ERROR, errorCode, reportStopped = false)
                return@post
            }
            isSignedIn = true
            if (isPaused) {
                setStatus(LiveShareStatus.PAUSED, null)
            } else {
                setStatus(LiveShareStatus.SHARING, currentGpsProblem())
                requestUpdates()
            }
        }
    }

    private fun pauseSharing() {
        if (isPaused || isTerminating) return
        isPaused = true
        fusedClient.removeLocationUpdates(locationCallback)
        setStatus(LiveShareStatus.PAUSED, null)
    }

    private fun resumeSharing() {
        if (!isPaused || isTerminating) return
        if (!hasFineLocationPermission(this)) {
            terminate(LiveShareStatus.ERROR, LiveShareErrors.LOCATION_PERMISSION_DENIED, reportStopped = false)
            return
        }
        isPaused = false
        if (!isSignedIn) {
            setStatus(LiveShareStatus.STARTING, null)
            return
        }
        setStatus(LiveShareStatus.SHARING, currentGpsProblem())
        requestUpdates()
    }

    private fun terminate(status: LiveShareStatus, errorCode: String?, reportStopped: Boolean) {
        isTerminating = true
        isPaused = false
        isSignedIn = false
        fusedClient.removeLocationUpdates(locationCallback)
        session.setActive(false)
        val identity = LiveShareState.activeIdentity
        LiveShareState.clearSetup()
        runInBackground { finishSession(identity, reportStopped) }
        LiveShareState.update(status, errorCode)
        if (status == LiveShareStatus.STOPPED) {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        } else {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH)
            updateNotification(status, errorCode)
        }
        stopSelf()
    }

    /** Runs after the executor's queued work, so a sign-in that is still in progress finishes before sign-out. */
    private fun finishSession(identity: LiveShareIdentity?, reportStopped: Boolean) {
        try {
            if (reportStopped && identity != null) reportStoppedStatus(identity)
        } finally {
            LiveShareAuth.signOut()
        }
    }

    @SuppressLint("MissingPermission")
    private fun requestUpdates() {
        val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, updateIntervalMs)
            .setMinUpdateIntervalMillis((updateIntervalMs / 2).coerceAtLeast(MIN_UPDATE_FLOOR_MS))
            .build()
        fusedClient.removeLocationUpdates(locationCallback)
        fusedClient.requestLocationUpdates(request, locationCallback, Looper.getMainLooper())
            .addOnFailureListener {
                mainHandler.post { terminate(LiveShareStatus.ERROR, LiveShareErrors.LOCATION_UNAVAILABLE, reportStopped = false) }
            }
    }

    private fun uploadAndReport(location: Location) {
        if (isPaused || isTerminating) return
        if (!hasFineLocationPermission(this)) {
            mainHandler.post { terminate(LiveShareStatus.ERROR, LiveShareErrors.LOCATION_PERMISSION_DENIED, reportStopped = false) }
            return
        }
        val errorCode = uploadLocation(location)
        mainHandler.post { applyUploadResult(errorCode) }
    }

    private fun applyUploadResult(errorCode: String?) {
        if (isPaused || isTerminating) return
        when {
            errorCode == null -> {
                LiveShareState.lastUploadAtMillis = System.currentTimeMillis()
                setStatus(LiveShareStatus.SHARING, null)
            }
            errorCode in TERMINAL_ERRORS -> terminate(LiveShareStatus.ERROR, errorCode, reportStopped = false)
            else -> setStatus(LiveShareStatus.SHARING, errorCode)
        }
    }

    private fun uploadLocation(location: Location): String? {
        val identity = LiveShareState.activeIdentity ?: return LiveShareErrors.SESSION_MISSING
        val firstAttempt = attemptUpload(identity, location, forceRefresh = false)
        if (!firstAttempt.needsFreshToken) return firstAttempt.errorCode
        return attemptUpload(identity, location, forceRefresh = true).errorCode
    }

    private fun attemptUpload(identity: LiveShareIdentity, location: Location, forceRefresh: Boolean): UploadAttempt {
        val tokenOutcome = LiveShareAuth.idToken(forceRefresh)
        if (tokenOutcome !is IdTokenOutcome.Ok) {
            return UploadAttempt(tokenOutcome.errorCode, needsFreshToken = false)
        }
        val response = try {
            LiveLocationWriter.writeLocation(identity.projectId, identity.uid, tokenOutcome.token, location)
        } catch (error: IOException) {
            return UploadAttempt(LiveShareErrors.NETWORK_UNAVAILABLE, needsFreshToken = false)
        }
        return when (response.code) {
            in 200..299 -> UploadAttempt(null, needsFreshToken = false)
            HTTP_UNAUTHORIZED -> UploadAttempt(LiveShareErrors.AUTH_EXPIRED, needsFreshToken = !forceRefresh)
            HTTP_FORBIDDEN -> UploadAttempt(LiveShareErrors.UPLOAD_PERMISSION_DENIED, needsFreshToken = false)
            else -> {
                Log.w(TAG, "Live location upload rejected with HTTP ${response.code}")
                UploadAttempt(LiveShareErrors.UPLOAD_FAILED, needsFreshToken = false)
            }
        }
    }

    private fun reportStoppedStatus(identity: LiveShareIdentity) {
        val tokenOutcome = LiveShareAuth.idToken(forceRefresh = false)
        if (tokenOutcome !is IdTokenOutcome.Ok) return
        try {
            val result = LiveLocationWriter.writeStoppedStatus(identity.projectId, identity.uid, tokenOutcome.token)
            if (result.code !in 200..299) {
                Log.w(TAG, "Stopped status rejected with HTTP ${result.code}")
            }
        } catch (error: IOException) {
            Log.w(TAG, "Could not mark live location as stopped: network unavailable")
        }
    }

    private fun setStatus(status: LiveShareStatus, errorCode: String?) {
        LiveShareState.update(status, errorCode)
        updateNotification(status, errorCode)
    }

    private fun runInBackground(task: () -> Unit) {
        try {
            uploadExecutor.execute(task)
        } catch (error: RejectedExecutionException) {
            Log.w(TAG, "Background task skipped because the service is shutting down.")
        }
    }

    private fun isGpsEnabled(): Boolean =
        LocationManagerCompat.isLocationEnabled(getSystemService(LocationManager::class.java))

    private fun currentGpsProblem(): String? = if (isGpsEnabled()) null else LiveShareErrors.GPS_DISABLED

    private fun startAsForeground(status: LiveShareStatus, errorCode: String?): Boolean = try {
        ServiceCompat.startForeground(
            this,
            NOTIFICATION_ID,
            buildNotification(status, errorCode),
            ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION,
        )
        true
    } catch (error: RuntimeException) {
        Log.w(TAG, "Could not enter foreground mode for live location sharing.")
        false
    }

    @SuppressLint("MissingPermission")
    private fun updateNotification(status: LiveShareStatus, errorCode: String?) {
        NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, buildNotification(status, errorCode))
    }

    private fun buildNotification(status: LiveShareStatus, errorCode: String?): Notification {
        val isActive = status == LiveShareStatus.STARTING ||
            status == LiveShareStatus.SHARING ||
            status == LiveShareStatus.PAUSED
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle("SafeHer live location")
            .setContentText(notificationText(status, errorCode))
            .setContentIntent(openAppIntent())
            .setOngoing(isActive)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
        if (status == LiveShareStatus.SHARING) {
            builder.addAction(serviceAction(REQUEST_PAUSE, ACTION_PAUSE, android.R.drawable.ic_media_pause, "Pause"))
        }
        if (status == LiveShareStatus.PAUSED) {
            builder.addAction(serviceAction(REQUEST_RESUME, ACTION_RESUME, android.R.drawable.ic_media_play, "Resume"))
        }
        if (isActive) {
            builder.addAction(
                serviceAction(REQUEST_STOP, ACTION_STOP, android.R.drawable.ic_menu_close_clear_cancel, "Stop"),
            )
        }
        return builder.build()
    }

    private fun serviceAction(requestCode: Int, action: String, icon: Int, title: String): NotificationCompat.Action {
        val intent = Intent(this, LocationShareService::class.java).setAction(action)
        val pendingIntent = PendingIntent.getService(this, requestCode, intent, PENDING_INTENT_FLAGS)
        return NotificationCompat.Action(icon, title, pendingIntent)
    }

    private fun openAppIntent(): PendingIntent? {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName) ?: return null
        return PendingIntent.getActivity(this, REQUEST_OPEN_APP, launchIntent, PENDING_INTENT_FLAGS)
    }

    private fun notificationText(status: LiveShareStatus, errorCode: String?): String = when (status) {
        LiveShareStatus.STARTING -> "Connecting live location sharing."
        LiveShareStatus.SHARING -> when (errorCode) {
            LiveShareErrors.GPS_DISABLED -> "GPS is off. Turn on location to keep sharing."
            LiveShareErrors.GPS_UNAVAILABLE -> "Waiting for a GPS signal."
            LiveShareErrors.NETWORK_UNAVAILABLE -> "No network. Location will upload when connected."
            LiveShareErrors.UPLOAD_PERMISSION_DENIED -> "Live sharing is not allowed to save your location."
            LiveShareErrors.UPLOAD_FAILED -> "Last location upload failed. Retrying."
            else -> "Sharing your live location with your trusted contacts."
        }
        LiveShareStatus.PAUSED -> "Live location sharing is paused."
        LiveShareStatus.STOPPED -> "Live location sharing stopped."
        LiveShareStatus.INTERRUPTED -> "Live location sharing was interrupted. Start it again."
        LiveShareStatus.ERROR -> when (errorCode) {
            LiveShareErrors.AUTH_EXPIRED, LiveShareErrors.SESSION_MISSING, LiveShareErrors.AUTH_MISMATCH ->
                "Sign in to SafeHer again to resume sharing."
            LiveShareErrors.AUTH_SIGN_IN_FAILED, LiveShareErrors.SERVER_UNAVAILABLE, LiveShareErrors.NETWORK_UNAVAILABLE ->
                "Live sharing could not connect. Open SafeHer and try again."
            LiveShareErrors.LOCATION_PERMISSION_DENIED -> "Location permission is off. Allow it in Settings."
            LiveShareErrors.NOTIFICATION_PERMISSION_DENIED -> "Notifications are off. Allow them in Settings to control sharing."
            else -> "Live location sharing stopped because of an error."
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Live location sharing",
            NotificationManager.IMPORTANCE_LOW,
        )
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    private data class UploadAttempt(val errorCode: String?, val needsFreshToken: Boolean)

    companion object {
        const val ACTION_START = "com.safeher.app.location.action.START"
        const val ACTION_PAUSE = "com.safeher.app.location.action.PAUSE"
        const val ACTION_RESUME = "com.safeher.app.location.action.RESUME"
        const val ACTION_STOP = "com.safeher.app.location.action.STOP"
        const val EXTRA_INTERVAL_MS = "intervalMs"
        const val DEFAULT_INTERVAL_SECONDS = 30
        const val MIN_INTERVAL_SECONDS = 15
        const val MAX_INTERVAL_SECONDS = 300

        private val DEFAULT_INTERVAL_MS = DEFAULT_INTERVAL_SECONDS * 1000L
        private const val MIN_UPDATE_FLOOR_MS = 5_000L
        private const val TAG = "SafeHerLocation"
        private const val CHANNEL_ID = "live_location_sharing"
        private const val NOTIFICATION_ID = 4120
        private const val REQUEST_OPEN_APP = 1
        private const val REQUEST_PAUSE = 2
        private const val REQUEST_RESUME = 3
        private const val REQUEST_STOP = 4
        private const val HTTP_UNAUTHORIZED = 401
        private const val HTTP_FORBIDDEN = 403
        private val PENDING_INTENT_FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        private val TERMINAL_ERRORS = setOf(
            LiveShareErrors.SESSION_MISSING,
            LiveShareErrors.AUTH_EXPIRED,
            LiveShareErrors.AUTH_MISMATCH,
        )
    }
}
