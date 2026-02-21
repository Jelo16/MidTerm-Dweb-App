<?php
/**
 * AcadEase - Authentication Functions
 * 
 * Handles user registration, login, password reset (with 6-digit code),
 * and session management. Uses bcrypt for password hashing.
 */

require_once __DIR__ . '/database.php';

// ==================== REGISTRATION ====================

function registerUser(PDO $db, string $email, string $password, string $firstName, string $lastName): array {
    $email = strtolower(trim($email));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['message' => 'Invalid email address'], 400);
    }

    if (strlen($password) < 6) {
        jsonResponse(['message' => 'Password must be at least 6 characters'], 400);
    }

    $existing = getUserByEmail($db, $email);
    if ($existing) {
        jsonResponse(['message' => 'Email already registered'], 409);
    }

    $passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    $user = createUser($db, $email, $passwordHash, $firstName, $lastName);

    createUserStats($db, $user['id']);

    session_start();
    $_SESSION['user_id'] = $user['id'];
    session_write_close();

    return $user;
}

// ==================== LOGIN ====================

function loginUser(PDO $db, string $email, string $password, bool $rememberMe = false): array {
    $email = strtolower(trim($email));

    $user = getUserByEmail($db, $email);
    if (!$user) {
        jsonResponse(['message' => 'Invalid email or password'], 401);
    }

    if (!password_verify($password, $user['password_hash'])) {
        jsonResponse(['message' => 'Invalid email or password'], 401);
    }

    session_start();
    $_SESSION['user_id'] = $user['id'];

    if ($rememberMe) {
        $lifetime = 30 * 24 * 60 * 60; // 30 days
    } else {
        $lifetime = 24 * 60 * 60; // 24 hours
    }
    session_set_cookie_params($lifetime);
    session_write_close();

    unset($user['password_hash']);
    return $user;
}

// ==================== LOGOUT ====================

function logoutUser(): void {
    session_start();
    session_destroy();
    jsonResponse(['message' => 'Logged out successfully']);
}

// ==================== GET CURRENT USER ====================

function getCurrentUser(PDO $db): ?array {
    $userId = getAuthenticatedUserId();
    if (!$userId) {
        return null;
    }

    $user = getUserById($db, $userId);
    return $user;
}

// ==================== PASSWORD RESET - REQUEST CODE ====================

function requestPasswordReset(PDO $db, string $email): array {
    $email = strtolower(trim($email));

    $user = getUserByEmail($db, $email);
    if (!$user) {
        return ['message' => 'If that email exists, a reset code has been sent.'];
    }

    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);

    $expiresAt = date('Y-m-d H:i:s', time() + 600); // 10 minutes from now
    setResetToken($db, $user['id'], $code, $expiresAt);

    $emailSent = sendPasswordResetEmail($email, $code);

    return [
        'message' => 'If that email exists, a reset code has been sent.',
        'emailSent' => $emailSent,
    ];
}

// ==================== PASSWORD RESET - VERIFY CODE ====================

function verifyResetCode(PDO $db, string $email, string $code): bool {
    $email = strtolower(trim($email));

    $user = getUserByEmail($db, $email);
    if (!$user) {
        return false;
    }

    if ($user['reset_token'] !== $code) {
        return false;
    }

    if (strtotime($user['reset_expires']) < time()) {
        clearResetToken($db, $user['id']);
        return false;
    }

    return true;
}

// ==================== PASSWORD RESET - SET NEW PASSWORD ====================

function resetPassword(PDO $db, string $email, string $code, string $newPassword): array {
    $email = strtolower(trim($email));

    if (strlen($newPassword) < 6) {
        jsonResponse(['message' => 'Password must be at least 6 characters'], 400);
    }

    $isValid = verifyResetCode($db, $email, $code);
    if (!$isValid) {
        jsonResponse(['message' => 'Invalid or expired reset code'], 400);
    }

    $user = getUserByEmail($db, $email);
    $passwordHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
    updateUserPassword($db, $user['id'], $passwordHash);
    clearResetToken($db, $user['id']);

    return ['message' => 'Password reset successfully'];
}

// ==================== RATE LIMITING ====================

function checkRateLimit(string $key, int $maxAttempts = 5, int $windowSeconds = 900): bool {
    $cacheFile = sys_get_temp_dir() . '/rate_limit_' . md5($key) . '.json';

    $attempts = [];
    if (file_exists($cacheFile)) {
        $attempts = json_decode(file_get_contents($cacheFile), true) ?? [];
    }

    $cutoff = time() - $windowSeconds;
    $attempts = array_filter($attempts, function ($timestamp) use ($cutoff) {
        return $timestamp > $cutoff;
    });

    if (count($attempts) >= $maxAttempts) {
        return false; // Rate limit exceeded
    }

    $attempts[] = time();
    file_put_contents($cacheFile, json_encode(array_values($attempts)));
    return true; // Allowed
}

// ==================== EMAIL SENDING ====================

function sendPasswordResetEmail(string $toEmail, string $code): bool {
    $gmailUser = getenv('GMAIL_USER');
    $gmailPass = getenv('GMAIL_APP_PASSWORD');

    if (!$gmailUser || !$gmailPass) {
        error_log("[DEV] Password reset code for $toEmail: $code");
        return false;
    }

    $subject = "Your AcadEase Password Reset Code";
    $body = "
        <div style='font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;'>
            <h1 style='color: #e74c3c; font-size: 24px; text-align: center;'>AcadEase</h1>
            <p style='color: #666; text-align: center;'>Password Reset</p>
            <div style='background: #f9f9f9; border-radius: 12px; padding: 24px; text-align: center;'>
                <p>Your password reset code is:</p>
                <div style='font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #e74c3c;'>$code</div>
                <p style='color: #666; font-size: 13px;'>This code expires in 10 minutes.</p>
            </div>
        </div>
    ";

    $headers = [
        'From' => "AcadEase <$gmailUser>",
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/html; charset=UTF-8',
    ];
    $headerString = '';
    foreach ($headers as $key => $value) {
        $headerString .= "$key: $value\r\n";
    }

    $sent = mail($toEmail, $subject, $body, $headerString);

    if (!$sent) {
        error_log("[DEV] Password reset code for $toEmail: $code");
    }

    return $sent;
}
