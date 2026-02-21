<?php
/**
 * AcadEase - API Routes
 * 
 * Handles all REST API endpoints for subjects, assignments, exams,
 * study schedules, user stats, achievements, files, messaging, and dashboard.
 * Each route function validates input and calls database functions.
 */

require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/canvas.php';

// ==================== AUTH ROUTES ====================

function handleRegister(PDO $db): void {
    $data = getRequestBody();
    $user = registerUser($db, $data['email'], $data['password'], $data['firstName'], $data['lastName']);
    jsonResponse($user, 201);
}

function handleLogin(PDO $db): void {
    $data = getRequestBody();
    $rememberMe = $data['rememberMe'] ?? false;
    $user = loginUser($db, $data['email'], $data['password'], $rememberMe);
    jsonResponse($user);
}

function handleLogout(): void {
    logoutUser();
}

function handleGetCurrentUser(PDO $db): void {
    $user = getCurrentUser($db);
    if (!$user) {
        jsonResponse(['message' => 'Not authenticated'], 401);
    }
    jsonResponse($user);
}

function handleForgotPassword(PDO $db): void {
    $data = getRequestBody();
    $email = $data['email'] ?? '';

    $clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $rateLimitKey = "password_reset:$email:$clientIp";

    if (!checkRateLimit($rateLimitKey, 5, 900)) {
        jsonResponse(['message' => 'Too many attempts. Please try again later.'], 429);
    }

    $result = requestPasswordReset($db, $email);
    jsonResponse($result);
}

function handleVerifyResetCode(PDO $db): void {
    $data = getRequestBody();
    $isValid = verifyResetCode($db, $data['email'], $data['code']);
    jsonResponse(['valid' => $isValid]);
}

function handleResetPassword(PDO $db): void {
    $data = getRequestBody();
    $result = resetPassword($db, $data['email'], $data['code'], $data['newPassword']);
    jsonResponse($result);
}

// ==================== SUBJECT ROUTES ====================

function handleGetSubjects(PDO $db): void {
    $userId = requireAuth();
    $subjects = getSubjects($db, $userId);
    jsonResponse($subjects);
}

function handleCreateSubject(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $subject = createSubject(
        $db, $userId,
        $data['name'],
        $data['color'],
        $data['semester'] ?? null,
        $data['canvasUrl'] ?? null,
        $data['canvasCourseId'] ?? null
    );
    jsonResponse($subject, 201);
}

function handleUpdateSubject(PDO $db, int $id): void {
    $userId = requireAuth();
    $data = getRequestBody();
    verifyOwnership($db, 'subjects', $id, $userId);
    $subject = updateSubject($db, $id, $data);
    jsonResponse($subject);
}

function handleDeleteSubject(PDO $db, int $id): void {
    $userId = requireAuth();
    verifyOwnership($db, 'subjects', $id, $userId);
    deleteSubject($db, $id);
    jsonResponse(['message' => 'Subject deleted']);
}

// ==================== ASSIGNMENT ROUTES ====================

function handleGetAssignments(PDO $db): void {
    $userId = requireAuth();
    $assignments = getAssignments($db, $userId);
    jsonResponse($assignments);
}

function handleGetAssignment(PDO $db, int $id): void {
    $userId = requireAuth();
    $assignment = getAssignmentById($db, $id);
    if (!$assignment || $assignment['user_id'] !== $userId) {
        jsonResponse(['message' => 'Assignment not found'], 404);
    }
    jsonResponse($assignment);
}

function handleCreateAssignment(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $assignment = createAssignment(
        $db, $userId,
        $data['subjectId'],
        $data['title'],
        $data['content'] ?? null,
        $data['dueDate'] ?? null,
        $data['canvasAssignmentId'] ?? null,
        $data['canvasCourseId'] ?? null
    );
    jsonResponse($assignment, 201);
}

function handleUpdateAssignment(PDO $db, int $id): void {
    $userId = requireAuth();
    $data = getRequestBody();
    verifyOwnership($db, 'assignments', $id, $userId);
    $assignment = updateAssignment($db, $id, $data);
    jsonResponse($assignment);
}

function handleAnalyzeAssignment(PDO $db, int $id): void {
    $userId = requireAuth();
    verifyOwnership($db, 'assignments', $id, $userId);
    $data = getRequestBody();
    $content = $data['content'] ?? '';

    $feedback = analyzeWithAI("Analyze this student assignment and provide constructive feedback:\n\n$content");

    $assignment = updateAssignment($db, $id, [
        'feedback' => json_encode($feedback),
        'status' => 'reviewed',
    ]);
    jsonResponse($assignment);
}

// ==================== EXAM ROUTES ====================

function handleGetExams(PDO $db): void {
    $userId = requireAuth();
    $exams = getExams($db, $userId);
    jsonResponse($exams);
}

function handleGetExam(PDO $db, int $id): void {
    $userId = requireAuth();
    $exam = getExamById($db, $id);
    if (!$exam || $exam['user_id'] !== $userId) {
        jsonResponse(['message' => 'Exam not found'], 404);
    }
    jsonResponse($exam);
}

function handleGenerateExam(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $subjectId = $data['subjectId'];
    $topic = $data['topic'];
    $difficulty = $data['difficulty'] ?? 'medium';

    $prompt = "Generate 10 exam questions about '$topic' at $difficulty difficulty. Return as JSON array with fields: question, options (array of 4), correctAnswer.";
    $questions = analyzeWithAI($prompt);

    $exam = createExam($db, $userId, $subjectId, "Exam: $topic", 10, json_encode($questions));
    jsonResponse($exam, 201);
}

function handleSubmitExam(PDO $db, int $id): void {
    $userId = requireAuth();
    $data = getRequestBody();
    $answers = $data['answers'];

    $exam = getExamById($db, $id);
    if (!$exam || $exam['user_id'] !== $userId) {
        jsonResponse(['message' => 'Exam not found'], 404);
    }

    $questions = json_decode($exam['questions'], true);
    $score = 0;
    foreach ($questions as $index => $question) {
        if (isset($answers[$index]) && $answers[$index] === $question['correctAnswer']) {
            $score++;
        }
    }

    $updatedExam = updateExam($db, $id, [
        'user_answers' => json_encode($answers),
        'score' => $score,
        'status' => 'completed',
    ]);
    jsonResponse($updatedExam);
}

// ==================== SCHEDULE ROUTES ====================

function handleGetSchedules(PDO $db): void {
    $userId = requireAuth();
    $schedules = getSchedules($db, $userId);
    jsonResponse($schedules);
}

function handleCreateSchedule(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $schedule = createSchedule(
        $db, $userId,
        $data['subjectId'],
        $data['title'],
        $data['startTime'],
        $data['endTime'],
        $data['type']
    );
    jsonResponse($schedule, 201);
}

function handleUpdateSchedule(PDO $db, int $id): void {
    $userId = requireAuth();
    $data = getRequestBody();
    verifyOwnership($db, 'study_schedules', $id, $userId);
    $schedule = updateSchedule($db, $id, $data);
    jsonResponse($schedule);
}

// ==================== USER STATS ROUTES ====================

function handleGetUserStats(PDO $db): void {
    $userId = requireAuth();
    $stats = getUserStats($db, $userId);
    if (!$stats) {
        $stats = createUserStats($db, $userId);
    }
    jsonResponse($stats);
}

function handleUpdateUserStats(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();
    $stats = updateUserStats($db, $userId, $data);
    jsonResponse($stats);
}

// ==================== ACHIEVEMENT ROUTES ====================

function handleGetAchievements(PDO $db): void {
    $userId = requireAuth();
    $achievements = getAchievements($db, $userId);
    jsonResponse($achievements);
}

// ==================== FILE ROUTES ====================

function handleGetFiles(PDO $db): void {
    $userId = requireAuth();
    $files = getFiles($db, $userId);
    jsonResponse($files);
}

function handleUploadFile(PDO $db): void {
    $userId = requireAuth();

    if (!isset($_FILES['file'])) {
        jsonResponse(['message' => 'No file uploaded'], 400);
    }

    $uploadedFile = $_FILES['file'];
    $subjectId = $_POST['subjectId'] ?? null;

    $maxSize = 10 * 1024 * 1024; // 10MB
    if ($uploadedFile['size'] > $maxSize) {
        jsonResponse(['message' => 'File too large. Maximum 10MB allowed.'], 400);
    }

    $uploadDir = __DIR__ . '/../uploads/' . $userId;
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $fileName = uniqid() . '_' . basename($uploadedFile['name']);
    $filePath = $uploadDir . '/' . $fileName;
    move_uploaded_file($uploadedFile['tmp_name'], $filePath);

    $file = createFile(
        $db, $userId,
        $subjectId ? (int)$subjectId : null,
        $uploadedFile['name'],
        '/uploads/' . $userId . '/' . $fileName,
        $uploadedFile['type'],
        $uploadedFile['size']
    );
    jsonResponse($file, 201);
}

// ==================== MESSAGING ROUTES ====================

function handleGetChatRooms(PDO $db): void {
    $userId = requireAuth();
    $rooms = getUserChatRooms($db, $userId);
    jsonResponse($rooms);
}

function handleCreateChatRoom(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $type = $data['type'] ?? 'direct';
    $participantIds = $data['participantIds'] ?? [];

    if ($type === 'direct' && count($participantIds) === 1) {
        $existingRoom = getDirectRoom($db, $userId, $participantIds[0]);
        if ($existingRoom) {
            jsonResponse($existingRoom);
            return;
        }
    }

    $room = createChatRoom($db, $userId, $type, $data['name'] ?? null);

    addChatParticipant($db, $room['id'], $userId);
    foreach ($participantIds as $participantId) {
        addChatParticipant($db, $room['id'], $participantId);
    }

    jsonResponse($room, 201);
}

function handleGetChatMessages(PDO $db, int $roomId): void {
    requireAuth();
    $messages = getChatMessages($db, $roomId);
    jsonResponse($messages);
}

function handleSendChatMessage(PDO $db, int $roomId): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $message = createChatMessage(
        $db, $roomId, $userId,
        $data['content'] ?? null,
        $data['fileName'] ?? null,
        $data['fileUrl'] ?? null,
        $data['fileType'] ?? null,
        $data['fileSize'] ?? null
    );
    jsonResponse($message, 201);
}

function handleGetAllUsers(PDO $db): void {
    requireAuth();
    $users = getAllUsers($db);
    jsonResponse($users);
}

// ==================== DASHBOARD ROUTES ====================

function handleGetDashboard(PDO $db): void {
    $userId = requireAuth();
    $data = getDashboardData($db, $userId);
    jsonResponse($data);
}

// ==================== CANVAS ROUTES ====================

function handleGetCanvasSettings(PDO $db): void {
    $userId = requireAuth();
    $settings = getCanvasSettings($db, $userId);
    jsonResponse($settings ?? ['configured' => false]);
}

function handleSaveCanvasSettings(PDO $db): void {
    $userId = requireAuth();
    $data = getRequestBody();

    $settings = upsertCanvasSettings($db, $userId, $data['canvasDomain'], $data['canvasApiToken']);

    syncCanvasCourses($db, $userId, $data['canvasDomain'], $data['canvasApiToken']);

    jsonResponse($settings);
}

function handleTestCanvasConnection(PDO $db): void {
    $userId = requireAuth();
    $settings = getCanvasSettings($db, $userId);

    if (!$settings) {
        jsonResponse(['connected' => false, 'message' => 'No Canvas settings found'], 400);
    }

    $connected = testCanvasConnection($settings['canvas_domain'], $settings['canvas_api_token']);
    jsonResponse(['connected' => $connected]);
}

function handleSyncCanvasCourses(PDO $db): void {
    $userId = requireAuth();
    $settings = getCanvasSettings($db, $userId);

    if (!$settings) {
        jsonResponse(['message' => 'No Canvas settings found'], 400);
    }

    $synced = syncCanvasCourses($db, $userId, $settings['canvas_domain'], $settings['canvas_api_token']);
    jsonResponse(['synced' => $synced]);
}

// ==================== AI HELPER ====================

function analyzeWithAI(string $prompt): mixed {
    $apiKey = getenv('AI_INTEGRATIONS_OPENAI_API_KEY');
    $baseUrl = getenv('AI_INTEGRATIONS_OPENAI_BASE_URL') ?: 'https://api.openai.com/v1';

    $ch = curl_init("$baseUrl/chat/completions");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            "Authorization: Bearer $apiKey",
            "Content-Type: application/json",
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'model' => 'gpt-4o-mini',
            'messages' => [
                ['role' => 'system', 'content' => 'You are an academic assistant. Respond with helpful, constructive feedback.'],
                ['role' => 'user', 'content' => $prompt],
            ],
            'max_tokens' => 1500,
        ]),
        CURLOPT_RETURNTRANSFER => true,
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200) {
        return ['error' => 'AI request failed', 'status' => $httpCode];
    }

    $data = json_decode($response, true);
    return $data['choices'][0]['message']['content'] ?? 'No response from AI.';
}

// ==================== OWNERSHIP VERIFICATION ====================

function verifyOwnership(PDO $db, string $table, int $id, string $userId): void {
    $stmt = $db->prepare("SELECT user_id FROM $table WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $record = $stmt->fetch();
    if (!$record || $record['user_id'] !== $userId) {
        jsonResponse(['message' => 'Not found or access denied'], 403);
    }
}

// ==================== REQUEST HELPERS ====================

function getRequestBody(): array {
    $json = file_get_contents('php://input');
    $data = json_decode($json, true);
    if (!is_array($data)) {
        jsonResponse(['message' => 'Invalid JSON request body'], 400);
    }
    return $data;
}

// ==================== SIMPLE ROUTER ====================

function routeRequest(PDO $db): void {
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $path = rtrim($path, '/');

    // Auth routes
    if ($path === '/api/auth/register' && $method === 'POST') { handleRegister($db); return; }
    if ($path === '/api/auth/login' && $method === 'POST') { handleLogin($db); return; }
    if ($path === '/api/auth/logout' && $method === 'POST') { handleLogout(); return; }
    if ($path === '/api/auth/me' && $method === 'GET') { handleGetCurrentUser($db); return; }
    if ($path === '/api/auth/forgot-password' && $method === 'POST') { handleForgotPassword($db); return; }
    if ($path === '/api/auth/verify-code' && $method === 'POST') { handleVerifyResetCode($db); return; }
    if ($path === '/api/auth/reset-password' && $method === 'POST') { handleResetPassword($db); return; }

    // Subject routes
    if ($path === '/api/subjects' && $method === 'GET') { handleGetSubjects($db); return; }
    if ($path === '/api/subjects' && $method === 'POST') { handleCreateSubject($db); return; }
    if (preg_match('#^/api/subjects/(\d+)$#', $path, $m) && $method === 'PATCH') { handleUpdateSubject($db, (int)$m[1]); return; }
    if (preg_match('#^/api/subjects/(\d+)$#', $path, $m) && $method === 'DELETE') { handleDeleteSubject($db, (int)$m[1]); return; }

    // Assignment routes
    if ($path === '/api/assignments' && $method === 'GET') { handleGetAssignments($db); return; }
    if ($path === '/api/assignments' && $method === 'POST') { handleCreateAssignment($db); return; }
    if (preg_match('#^/api/assignments/(\d+)$#', $path, $m) && $method === 'GET') { handleGetAssignment($db, (int)$m[1]); return; }
    if (preg_match('#^/api/assignments/(\d+)$#', $path, $m) && $method === 'PATCH') { handleUpdateAssignment($db, (int)$m[1]); return; }
    if (preg_match('#^/api/assignments/(\d+)/analyze$#', $path, $m) && $method === 'POST') { handleAnalyzeAssignment($db, (int)$m[1]); return; }

    // Exam routes
    if ($path === '/api/exams' && $method === 'GET') { handleGetExams($db); return; }
    if ($path === '/api/exams' && $method === 'POST') { handleGenerateExam($db); return; }
    if (preg_match('#^/api/exams/(\d+)$#', $path, $m) && $method === 'GET') { handleGetExam($db, (int)$m[1]); return; }
    if (preg_match('#^/api/exams/(\d+)/submit$#', $path, $m) && $method === 'POST') { handleSubmitExam($db, (int)$m[1]); return; }

    // Schedule routes
    if ($path === '/api/schedules' && $method === 'GET') { handleGetSchedules($db); return; }
    if ($path === '/api/schedules' && $method === 'POST') { handleCreateSchedule($db); return; }
    if (preg_match('#^/api/schedules/(\d+)$#', $path, $m) && $method === 'PATCH') { handleUpdateSchedule($db, (int)$m[1]); return; }

    // Stats & achievements
    if ($path === '/api/stats' && $method === 'GET') { handleGetUserStats($db); return; }
    if ($path === '/api/stats' && $method === 'PATCH') { handleUpdateUserStats($db); return; }
    if ($path === '/api/achievements' && $method === 'GET') { handleGetAchievements($db); return; }

    // Files
    if ($path === '/api/files' && $method === 'GET') { handleGetFiles($db); return; }
    if ($path === '/api/files' && $method === 'POST') { handleUploadFile($db); return; }

    // Messaging
    if ($path === '/api/messages/rooms' && $method === 'GET') { handleGetChatRooms($db); return; }
    if ($path === '/api/messages/rooms' && $method === 'POST') { handleCreateChatRoom($db); return; }
    if (preg_match('#^/api/messages/rooms/(\d+)$#', $path, $m) && $method === 'GET') { handleGetChatMessages($db, (int)$m[1]); return; }
    if (preg_match('#^/api/messages/rooms/(\d+)$#', $path, $m) && $method === 'POST') { handleSendChatMessage($db, (int)$m[1]); return; }
    if ($path === '/api/messages/users' && $method === 'GET') { handleGetAllUsers($db); return; }

    // Dashboard
    if ($path === '/api/dashboard' && $method === 'GET') { handleGetDashboard($db); return; }

    // Canvas
    if ($path === '/api/canvas/settings' && $method === 'GET') { handleGetCanvasSettings($db); return; }
    if ($path === '/api/canvas/settings' && $method === 'POST') { handleSaveCanvasSettings($db); return; }
    if ($path === '/api/canvas/test' && $method === 'POST') { handleTestCanvasConnection($db); return; }
    if ($path === '/api/canvas/sync-courses' && $method === 'POST') { handleSyncCanvasCourses($db); return; }

    // Not found
    jsonResponse(['message' => 'Route not found'], 404);
}
