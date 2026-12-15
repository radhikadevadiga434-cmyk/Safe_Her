package com.safeher.app.location

import android.location.Location
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal object LiveLocationWriter {
    private const val COMMIT_ENDPOINT =
        "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents:commit"
    private val LOCATION_FIELD_PATHS = listOf("uid", "status", "updatedAt", "lat", "lng", "accuracy")
    private val STOPPED_FIELD_PATHS = listOf("uid", "status", "updatedAt")

    fun writeLocation(projectId: String, uid: String, idToken: String, location: Location): HttpResult {
        val fields = baseFields(uid, LiveShareStatus.SHARING)
            .put("lat", doubleValue(location.latitude))
            .put("lng", doubleValue(location.longitude))
            .put("accuracy", doubleValue(location.accuracy.toDouble()))
        return commit(projectId, uid, idToken, fields, LOCATION_FIELD_PATHS)
    }

    fun writeStoppedStatus(projectId: String, uid: String, idToken: String): HttpResult =
        commit(projectId, uid, idToken, baseFields(uid, LiveShareStatus.STOPPED), STOPPED_FIELD_PATHS)

    private fun baseFields(uid: String, status: LiveShareStatus): JSONObject = JSONObject()
        .put("uid", stringValue(uid))
        .put("status", stringValue(status.wireName))
        .put("updatedAt", JSONObject().put("timestampValue", utcTimestamp()))

    private fun commit(
        projectId: String,
        uid: String,
        idToken: String,
        fields: JSONObject,
        fieldPaths: List<String>,
    ): HttpResult {
        val write = JSONObject()
            .put(
                "update",
                JSONObject()
                    .put("name", documentName(projectId, uid))
                    .put("fields", fields),
            )
            .put("updateMask", JSONObject().put("fieldPaths", JSONArray(fieldPaths)))
        val body = JSONObject().put("writes", JSONArray().put(write)).toString()
        val endpoint = URL(COMMIT_ENDPOINT.format(projectId))
        return sendHttpRequest(endpoint, "POST", "application/json", idToken, body)
    }

    private fun documentName(projectId: String, uid: String): String =
        "projects/$projectId/databases/(default)/documents/liveLocations/$uid"

    private fun stringValue(value: String): JSONObject = JSONObject().put("stringValue", value)

    private fun doubleValue(value: Double): JSONObject = JSONObject().put("doubleValue", value)

    private fun utcTimestamp(): String =
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
            .apply { timeZone = TimeZone.getTimeZone("UTC") }
            .format(Date())
}
