package com.safeher.app.location

import java.net.HttpURLConnection
import java.net.URL

private const val HTTP_TIMEOUT_MS = 15_000

internal class HttpResult(val code: Int, val body: String)

internal fun sendHttpRequest(
    url: URL,
    method: String,
    contentType: String,
    bearerToken: String,
    body: String,
): HttpResult {
    val connection = url.openConnection() as HttpURLConnection
    try {
        connection.requestMethod = method
        connection.connectTimeout = HTTP_TIMEOUT_MS
        connection.readTimeout = HTTP_TIMEOUT_MS
        connection.doOutput = true
        connection.setRequestProperty("Content-Type", contentType)
        connection.setRequestProperty("Authorization", "Bearer $bearerToken")
        connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
        val code = connection.responseCode
        val stream = if (code in 200..299) connection.inputStream else connection.errorStream
        val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
        return HttpResult(code, text)
    } finally {
        connection.disconnect()
    }
}
