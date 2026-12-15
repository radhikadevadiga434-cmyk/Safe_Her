package com.safeher.app.location

import android.content.Context
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseNetworkException
import com.google.firebase.FirebaseOptions
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthException
import org.json.JSONObject
import java.io.IOException
import java.net.URL
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit

internal sealed class IdTokenOutcome(val errorCode: String?) {
    class Ok(val token: String) : IdTokenOutcome(null)
    class Failed(code: String) : IdTokenOutcome(code)
}

internal class LiveShareAuthException(val errorCode: String) : Exception(errorCode)

/**
 * Signs the native Firebase Auth SDK in with a server-minted custom token for the same UID as the web session.
 * The Firebase SDK keeps the refresh token and renews ID tokens itself, so no refresh token is ever passed in.
 */
internal object LiveShareAuth {
    private const val APP_NAME = "safeher-live-share"
    private const val SESSION_PATH = "/api/live-location/session"
    private const val TASK_TIMEOUT_SECONDS = 30L
    private const val HTTP_UNAUTHORIZED = 401

    @Volatile
    private var firebaseAuth: FirebaseAuth? = null

    /** Returns null on success or the error code to report. Call only from a background thread. */
    fun signIn(context: Context, setup: LiveShareSetup): String? = try {
        val customToken = requestCustomToken(setup)
        val auth = authFor(context, setup)
        val user = awaitTask(auth.signInWithCustomToken(customToken)).user
        if (user?.uid != setup.identity.uid) {
            auth.signOut()
            throw LiveShareAuthException(LiveShareErrors.AUTH_MISMATCH)
        }
        firebaseAuth = auth
        null
    } catch (error: LiveShareAuthException) {
        error.errorCode
    } catch (error: FirebaseNetworkException) {
        LiveShareErrors.NETWORK_UNAVAILABLE
    } catch (error: FirebaseAuthException) {
        LiveShareErrors.AUTH_EXPIRED
    } catch (error: Exception) {
        LiveShareErrors.AUTH_SIGN_IN_FAILED
    }

    /** Returns the SDK's current ID token, refreshing it when [forceRefresh] is set. Call only from a background thread. */
    fun idToken(forceRefresh: Boolean): IdTokenOutcome {
        val user = firebaseAuth?.currentUser
            ?: return IdTokenOutcome.Failed(LiveShareErrors.AUTH_EXPIRED)
        return try {
            val token = awaitTask(user.getIdToken(forceRefresh)).token
            if (token.isNullOrBlank()) {
                IdTokenOutcome.Failed(LiveShareErrors.AUTH_SIGN_IN_FAILED)
            } else {
                IdTokenOutcome.Ok(token)
            }
        } catch (error: FirebaseNetworkException) {
            IdTokenOutcome.Failed(LiveShareErrors.NETWORK_UNAVAILABLE)
        } catch (error: FirebaseAuthException) {
            IdTokenOutcome.Failed(LiveShareErrors.AUTH_EXPIRED)
        } catch (error: Exception) {
            IdTokenOutcome.Failed(LiveShareErrors.SERVER_UNAVAILABLE)
        }
    }

    fun signOut() {
        firebaseAuth?.signOut()
        firebaseAuth = null
    }

    private fun requestCustomToken(setup: LiveShareSetup): String {
        val endpoint = URL(setup.apiBaseUrl.trimEnd('/') + SESSION_PATH)
        val response = try {
            sendHttpRequest(endpoint, "POST", "application/json", setup.idToken, "{}")
        } catch (error: IOException) {
            throw LiveShareAuthException(LiveShareErrors.NETWORK_UNAVAILABLE)
        }
        if (response.code == HTTP_UNAUTHORIZED) {
            throw LiveShareAuthException(LiveShareErrors.AUTH_EXPIRED)
        }
        if (response.code !in 200..299) {
            throw LiveShareAuthException(LiveShareErrors.SERVER_UNAVAILABLE)
        }
        val customToken = runCatching { JSONObject(response.body).optString("customToken") }.getOrDefault("")
        if (customToken.isBlank()) {
            throw LiveShareAuthException(LiveShareErrors.SERVER_UNAVAILABLE)
        }
        return customToken
    }

    private fun authFor(context: Context, setup: LiveShareSetup): FirebaseAuth {
        val app = FirebaseApp.getApps(context).firstOrNull { it.name == APP_NAME }
            ?: FirebaseApp.initializeApp(
                context,
                FirebaseOptions.Builder()
                    .setApiKey(setup.apiKey)
                    .setApplicationId(setup.appId)
                    .setProjectId(setup.identity.projectId)
                    .build(),
                APP_NAME,
            )
        return FirebaseAuth.getInstance(app)
    }

    private fun <T> awaitTask(task: Task<T>): T = try {
        Tasks.await(task, TASK_TIMEOUT_SECONDS, TimeUnit.SECONDS)
    } catch (error: ExecutionException) {
        throw error.cause ?: error
    }
}
