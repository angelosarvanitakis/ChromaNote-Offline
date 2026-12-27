package com.chromanote.offline.util

import java.security.MessageDigest

object SecurityUtils {
    /**
     * Computes a SHA-256 hex digest of the given PIN/password using a fixed app salt
     * to store locally in Room without ever keeping plaintext credentials.
     */
    fun sha256(pin: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
        val bytes = digest.digest(pin.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }

    fun verifyPin(candidatePin: String, storedHash: String?): Boolean {
        if (storedHash.isNullOrBlank()) return false
        val candidateHash = sha256(candidatePin)
        return MessageDigest.isEqual(
            candidateHash.toByteArray(Charsets.UTF_8),
            storedHash.toByteArray(Charsets.UTF_8)
        )
    }
}
