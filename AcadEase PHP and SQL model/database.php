<?php
/**
 * AcadEase - Database Connection & Helper Functions
 * 
 * This file handles the PostgreSQL database connection and provides
 * reusable CRUD helper functions used across the application.
 */

function getDBConnection(): PDO {
    $databaseUrl = getenv('DATABASE_URL');
    
    if (!$databaseUrl) {
        die("DATABASE_URL environment variable is not set.");
    }

    $parsed = parse_url($databaseUrl);
    $host = $parsed['host'];
    $port = $parsed['port'] ?? 5432;
    $dbname = ltrim($parsed['path'], '/');
    $user = $parsed['user'];
    $password = $parsed['pass'];

    $dsn = "pgsql:host=$host;port=$port;dbname=$dbname;sslmode=require";

    try {
        $pdo = new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        return $pdo;
    } catch (PDOException $e) {
        die("Database connection failed: " . $e->getMessage());
    }
}

// ==================== USER FUNCTIONS ====================

function getUserById(PDO $db, string $userId): ?array {
    $stmt = $db->prepare("SELECT id, email, first_name, last_name, profile_image_url, created_at, updated_at FROM users WHERE id = :id");
    $stmt->execute([':id' => $userId]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function getUserByEmail(PDO $db, string $email): ?array {
    $stmt = $db->prepare("SELECT * FROM users WHERE email = :email");
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function createUser(PDO $db, string $email, string $passwordHash, string $firstName, string $lastName): array {
    $id = generateUUID();
    $stmt = $db->prepare("
        INSERT INTO users (id, email, password_hash, first_name, last_name, created_at, updated_at)
        VALUES (:id, :email, :password_hash, :first_name, :last_name, NOW(), NOW())
        RETURNING id, email, first_name, last_name, profile_image_url
    ");
    $stmt->execute([
        ':id' => $id,
        ':email' => $email,
        ':password_hash' => $passwordHash,
        ':first_name' => $firstName,
        ':last_name' => $lastName,
    ]);
    return $stmt->fetch();
}

function updateUserPassword(PDO $db, string $userId, string $passwordHash): void {
    $stmt = $db->prepare("UPDATE users SET password_hash = :hash, updated_at = NOW() WHERE id = :id");
    $stmt->execute([':hash' => $passwordHash, ':id' => $userId]);
}

function getAllUsers(PDO $db): array {
    $stmt = $db->query("SELECT id, email, first_name, last_name, profile_image_url FROM users ORDER BY created_at DESC");
    return $stmt->fetchAll();
}

// ==================== CANVAS SETTINGS FUNCTIONS ====================

function getCanvasSettings(PDO $db, string $userId): ?array {
    $stmt = $db->prepare("SELECT * FROM canvas_settings WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $settings = $stmt->fetch();
    return $settings ?: null;
}

function upsertCanvasSettings(PDO $db, string $userId, string $domain, string $apiToken): array {
    $existing = getCanvasSettings($db, $userId);

    if ($existing) {
        $stmt = $db->prepare("
            UPDATE canvas_settings SET canvas_domain = :domain, canvas_api_token = :token
            WHERE user_id = :user_id RETURNING *
        ");
        $stmt->execute([':domain' => $domain, ':token' => $apiToken, ':user_id' => $userId]);
    } else {
        $stmt = $db->prepare("
            INSERT INTO canvas_settings (user_id, canvas_domain, canvas_api_token, created_at)
            VALUES (:user_id, :domain, :token, NOW()) RETURNING *
        ");
        $stmt->execute([':user_id' => $userId, ':domain' => $domain, ':token' => $apiToken]);
    }
    return $stmt->fetch();
}

// ==================== SUBJECT FUNCTIONS ====================

function getSubjects(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM subjects WHERE user_id = :user_id ORDER BY created_at DESC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function getSubjectByCanvasCourseId(PDO $db, string $userId, int $canvasCourseId): ?array {
    $stmt = $db->prepare("SELECT * FROM subjects WHERE user_id = :user_id AND canvas_course_id = :course_id");
    $stmt->execute([':user_id' => $userId, ':course_id' => $canvasCourseId]);
    $subject = $stmt->fetch();
    return $subject ?: null;
}

function createSubject(PDO $db, string $userId, string $name, string $color, ?string $semester = null, ?string $canvasUrl = null, ?int $canvasCourseId = null): array {
    $stmt = $db->prepare("
        INSERT INTO subjects (user_id, name, color, semester, canvas_url, canvas_course_id, created_at)
        VALUES (:user_id, :name, :color, :semester, :canvas_url, :canvas_course_id, NOW())
        RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':name' => $name,
        ':color' => $color,
        ':semester' => $semester,
        ':canvas_url' => $canvasUrl,
        ':canvas_course_id' => $canvasCourseId,
    ]);
    return $stmt->fetch();
}

function updateSubject(PDO $db, int $id, array $updates): array {
    $allowed = ['name', 'color', 'semester', 'canvas_url', 'canvas_course_id'];
    return safeUpdate($db, 'subjects', $id, $updates, $allowed);
}

function deleteSubject(PDO $db, int $id): void {
    $stmt = $db->prepare("DELETE FROM subjects WHERE id = :id");
    $stmt->execute([':id' => $id]);
}

// ==================== ASSIGNMENT FUNCTIONS ====================

function getAssignments(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM assignments WHERE user_id = :user_id ORDER BY created_at DESC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function getAssignmentById(PDO $db, int $id): ?array {
    $stmt = $db->prepare("SELECT * FROM assignments WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $assignment = $stmt->fetch();
    return $assignment ?: null;
}

function getAssignmentByCanvasId(PDO $db, string $userId, int $canvasAssignmentId, int $canvasCourseId): ?array {
    $stmt = $db->prepare("
        SELECT * FROM assignments 
        WHERE user_id = :user_id AND canvas_assignment_id = :assignment_id AND canvas_course_id = :course_id
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':assignment_id' => $canvasAssignmentId,
        ':course_id' => $canvasCourseId,
    ]);
    $assignment = $stmt->fetch();
    return $assignment ?: null;
}

function createAssignment(PDO $db, string $userId, int $subjectId, string $title, ?string $content = null, ?string $dueDate = null, ?int $canvasAssignmentId = null, ?int $canvasCourseId = null): array {
    $stmt = $db->prepare("
        INSERT INTO assignments (user_id, subject_id, title, content, due_date, canvas_assignment_id, canvas_course_id, status, created_at)
        VALUES (:user_id, :subject_id, :title, :content, :due_date, :canvas_assignment_id, :canvas_course_id, 'pending', NOW())
        RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':subject_id' => $subjectId,
        ':title' => $title,
        ':content' => $content,
        ':due_date' => $dueDate,
        ':canvas_assignment_id' => $canvasAssignmentId,
        ':canvas_course_id' => $canvasCourseId,
    ]);
    return $stmt->fetch();
}

function updateAssignment(PDO $db, int $id, array $updates): array {
    $allowed = ['title', 'content', 'feedback', 'grade', 'status', 'due_date', 'canvas_submitted'];
    return safeUpdate($db, 'assignments', $id, $updates, $allowed);
}

// ==================== EXAM FUNCTIONS ====================

function getExams(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM exams WHERE user_id = :user_id ORDER BY created_at DESC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function getExamById(PDO $db, int $id): ?array {
    $stmt = $db->prepare("SELECT * FROM exams WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $exam = $stmt->fetch();
    return $exam ?: null;
}

function createExam(PDO $db, string $userId, int $subjectId, string $title, int $totalQuestions, ?string $questionsJson = null): array {
    $stmt = $db->prepare("
        INSERT INTO exams (user_id, subject_id, title, total_questions, questions, status, created_at)
        VALUES (:user_id, :subject_id, :title, :total_questions, :questions, 'generated', NOW())
        RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':subject_id' => $subjectId,
        ':title' => $title,
        ':total_questions' => $totalQuestions,
        ':questions' => $questionsJson,
    ]);
    return $stmt->fetch();
}

function updateExam(PDO $db, int $id, array $updates): array {
    $allowed = ['title', 'questions', 'user_answers', 'score', 'total_questions', 'status'];
    return safeUpdate($db, 'exams', $id, $updates, $allowed);
}

// ==================== SCHEDULE FUNCTIONS ====================

function getSchedules(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM study_schedules WHERE user_id = :user_id ORDER BY start_time ASC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function createSchedule(PDO $db, string $userId, int $subjectId, string $title, string $startTime, string $endTime, string $type): array {
    $stmt = $db->prepare("
        INSERT INTO study_schedules (user_id, subject_id, title, start_time, end_time, type, is_completed)
        VALUES (:user_id, :subject_id, :title, :start_time, :end_time, :type, false)
        RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':subject_id' => $subjectId,
        ':title' => $title,
        ':start_time' => $startTime,
        ':end_time' => $endTime,
        ':type' => $type,
    ]);
    return $stmt->fetch();
}

function updateSchedule(PDO $db, int $id, array $updates): array {
    $allowed = ['title', 'start_time', 'end_time', 'type', 'is_completed', 'subject_id'];
    return safeUpdate($db, 'study_schedules', $id, $updates, $allowed);
}

// ==================== USER STATS FUNCTIONS ====================

function getUserStats(PDO $db, string $userId): ?array {
    $stmt = $db->prepare("SELECT * FROM user_stats WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $stats = $stmt->fetch();
    return $stats ?: null;
}

function createUserStats(PDO $db, string $userId): array {
    $stmt = $db->prepare("
        INSERT INTO user_stats (user_id, xp, level, streak_days)
        VALUES (:user_id, 0, 1, 0) RETURNING *
    ");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetch();
}

function updateUserStats(PDO $db, string $userId, array $updates): array {
    $allowed = ['xp', 'level', 'streak_days', 'last_study_date'];
    $filtered = array_intersect_key($updates, array_flip($allowed));
    $setClauses = [];
    $params = [':user_id' => $userId];
    foreach ($filtered as $column => $value) {
        $setClauses[] = "$column = :$column";
        $params[":$column"] = $value;
    }
    if (empty($setClauses)) {
        return getUserStats($db, $userId);
    }
    $setString = implode(', ', $setClauses);
    $stmt = $db->prepare("UPDATE user_stats SET $setString WHERE user_id = :user_id RETURNING *");
    $stmt->execute($params);
    return $stmt->fetch();
}

// ==================== ACHIEVEMENT FUNCTIONS ====================

function getAchievements(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM achievements WHERE user_id = :user_id ORDER BY unlocked_at DESC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function createAchievement(PDO $db, string $userId, string $title, string $description, string $badgeIcon): array {
    $stmt = $db->prepare("
        INSERT INTO achievements (user_id, title, description, badge_icon, unlocked_at)
        VALUES (:user_id, :title, :description, :badge_icon, NOW()) RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':title' => $title,
        ':description' => $description,
        ':badge_icon' => $badgeIcon,
    ]);
    return $stmt->fetch();
}

// ==================== FILE FUNCTIONS ====================

function getFiles(PDO $db, string $userId): array {
    $stmt = $db->prepare("SELECT * FROM files WHERE user_id = :user_id ORDER BY uploaded_at DESC");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function createFile(PDO $db, string $userId, ?int $subjectId, string $name, string $url, string $fileType, int $size): array {
    $stmt = $db->prepare("
        INSERT INTO files (user_id, subject_id, name, url, file_type, size, uploaded_at)
        VALUES (:user_id, :subject_id, :name, :url, :file_type, :size, NOW()) RETURNING *
    ");
    $stmt->execute([
        ':user_id' => $userId,
        ':subject_id' => $subjectId,
        ':name' => $name,
        ':url' => $url,
        ':file_type' => $fileType,
        ':size' => $size,
    ]);
    return $stmt->fetch();
}

// ==================== CHAT / MESSAGING FUNCTIONS ====================

function createChatRoom(PDO $db, string $createdBy, string $type, ?string $name = null): array {
    $stmt = $db->prepare("
        INSERT INTO chat_rooms (name, type, created_by, created_at)
        VALUES (:name, :type, :created_by, NOW()) RETURNING *
    ");
    $stmt->execute([':name' => $name, ':type' => $type, ':created_by' => $createdBy]);
    return $stmt->fetch();
}

function getUserChatRooms(PDO $db, string $userId): array {
    $stmt = $db->prepare("
        SELECT cr.* FROM chat_rooms cr
        INNER JOIN chat_participants cp ON cr.id = cp.room_id
        WHERE cp.user_id = :user_id
        ORDER BY cr.created_at DESC
    ");
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function getDirectRoom(PDO $db, string $userId1, string $userId2): ?array {
    $stmt = $db->prepare("
        SELECT cr.* FROM chat_rooms cr
        INNER JOIN chat_participants cp1 ON cr.id = cp1.room_id AND cp1.user_id = :user1
        INNER JOIN chat_participants cp2 ON cr.id = cp2.room_id AND cp2.user_id = :user2
        WHERE cr.type = 'direct'
        LIMIT 1
    ");
    $stmt->execute([':user1' => $userId1, ':user2' => $userId2]);
    $room = $stmt->fetch();
    return $room ?: null;
}

function addChatParticipant(PDO $db, int $roomId, string $userId): array {
    $stmt = $db->prepare("
        INSERT INTO chat_participants (room_id, user_id, joined_at)
        VALUES (:room_id, :user_id, NOW()) RETURNING *
    ");
    $stmt->execute([':room_id' => $roomId, ':user_id' => $userId]);
    return $stmt->fetch();
}

function getChatParticipants(PDO $db, int $roomId): array {
    $stmt = $db->prepare("SELECT * FROM chat_participants WHERE room_id = :room_id");
    $stmt->execute([':room_id' => $roomId]);
    return $stmt->fetchAll();
}

function createChatMessage(PDO $db, int $roomId, string $senderId, ?string $content = null, ?string $fileName = null, ?string $fileUrl = null, ?string $fileType = null, ?int $fileSize = null): array {
    $stmt = $db->prepare("
        INSERT INTO chat_messages (room_id, sender_id, content, file_name, file_url, file_type, file_size, created_at)
        VALUES (:room_id, :sender_id, :content, :file_name, :file_url, :file_type, :file_size, NOW())
        RETURNING *
    ");
    $stmt->execute([
        ':room_id' => $roomId,
        ':sender_id' => $senderId,
        ':content' => $content,
        ':file_name' => $fileName,
        ':file_url' => $fileUrl,
        ':file_type' => $fileType,
        ':file_size' => $fileSize,
    ]);
    return $stmt->fetch();
}

function getChatMessages(PDO $db, int $roomId): array {
    $stmt = $db->prepare("SELECT * FROM chat_messages WHERE room_id = :room_id ORDER BY created_at ASC");
    $stmt->execute([':room_id' => $roomId]);
    return $stmt->fetchAll();
}

// ==================== PASSWORD RESET FUNCTIONS ====================

function setResetToken(PDO $db, string $userId, string $token, string $expires): void {
    $stmt = $db->prepare("UPDATE users SET reset_token = :token, reset_expires = :expires WHERE id = :id");
    $stmt->execute([':token' => $token, ':expires' => $expires, ':id' => $userId]);
}

function getUserByResetToken(PDO $db, string $token): ?array {
    $stmt = $db->prepare("SELECT * FROM users WHERE reset_token = :token");
    $stmt->execute([':token' => $token]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function clearResetToken(PDO $db, string $userId): void {
    $stmt = $db->prepare("UPDATE users SET reset_token = NULL, reset_expires = NULL WHERE id = :id");
    $stmt->execute([':id' => $userId]);
}

// ==================== DASHBOARD FUNCTIONS ====================

function getDashboardData(PDO $db, string $userId): array {
    $studyHoursStmt = $db->prepare("
        SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time)) / 3600), 0) as hours
        FROM study_schedules WHERE user_id = :user_id AND is_completed = true
    ");
    $studyHoursStmt->execute([':user_id' => $userId]);
    $studyHours = round((float)$studyHoursStmt->fetch()['hours'], 1);

    $performanceStmt = $db->prepare("
        SELECT score, total_questions, created_at FROM exams
        WHERE user_id = :user_id AND status = 'completed' AND score IS NOT NULL
        ORDER BY created_at DESC LIMIT 7
    ");
    $performanceStmt->execute([':user_id' => $userId]);
    $performanceTrend = $performanceStmt->fetchAll();

    $assignmentStmt = $db->prepare("
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM assignments WHERE user_id = :user_id
    ");
    $assignmentStmt->execute([':user_id' => $userId]);
    $assignmentCounts = $assignmentStmt->fetch();

    return [
        'studyHours' => $studyHours,
        'performanceTrend' => $performanceTrend,
        'totalAssignments' => (int)$assignmentCounts['total'],
        'completedAssignments' => (int)$assignmentCounts['completed'],
        'pendingAssignments' => (int)$assignmentCounts['pending'],
    ];
}

// ==================== SAFE UPDATE HELPER ====================

function safeUpdate(PDO $db, string $table, int $id, array $updates, array $allowedColumns): array {
    $filtered = array_intersect_key($updates, array_flip($allowedColumns));
    if (empty($filtered)) {
        $stmt = $db->prepare("SELECT * FROM $table WHERE id = :id");
        $stmt->execute([':id' => $id]);
        return $stmt->fetch();
    }
    $setClauses = [];
    $params = [':id' => $id];
    foreach ($filtered as $column => $value) {
        $setClauses[] = "$column = :$column";
        $params[":$column"] = $value;
    }
    $setString = implode(', ', $setClauses);
    $stmt = $db->prepare("UPDATE $table SET $setString WHERE id = :id RETURNING *");
    $stmt->execute($params);
    return $stmt->fetch();
}

// ==================== HELPER FUNCTIONS ====================

function generateUUID(): string {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}

function jsonResponse(array $data, int $statusCode = 200): void {
    http_response_code($statusCode);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function getAuthenticatedUserId(): ?string {
    session_start();
    return $_SESSION['user_id'] ?? null;
}

function requireAuth(): string {
    $userId = getAuthenticatedUserId();
    if (!$userId) {
        jsonResponse(['message' => 'Unauthorized'], 401);
    }
    return $userId;
}
