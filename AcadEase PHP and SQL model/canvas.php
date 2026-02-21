<?php
/**
 * AcadEase - Canvas LMS Integration Functions
 * 
 * Provides functions to interact with the Canvas LMS REST API.
 * Handles course syncing, assignment syncing, grade retrieval,
 * module listing, and submission management.
 */

require_once __DIR__ . '/database.php';

// ==================== CANVAS API REQUEST ====================

function canvasApiRequest(string $domain, string $token, string $path, string $method = 'GET', ?array $body = null): mixed {
    $cleanDomain = preg_replace('#^https?://#', '', rtrim($domain, '/'));
    $url = "https://$cleanDomain/api/v1$path";

    $headers = [
        "Authorization: Bearer $token",
        "Content-Type: application/json",
    ];

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_CUSTOMREQUEST => $method,
    ]);

    if ($body !== null && in_array($method, ['POST', 'PUT', 'PATCH'])) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode < 200 || $httpCode >= 300) {
        throw new Exception("Canvas API error ($httpCode): $response");
    }

    return json_decode($response, true);
}

// ==================== TEST CONNECTION ====================

function testCanvasConnection(string $domain, string $token): bool {
    try {
        canvasApiRequest($domain, $token, '/users/self');
        return true;
    } catch (Exception $e) {
        return false;
    }
}

// ==================== GET COURSES ====================

function getCanvasCourses(string $domain, string $token): array {
    return canvasApiRequest($domain, $token, '/courses?enrollment_state=active&per_page=50');
}

// ==================== GET COURSE ====================

function getCanvasCourse(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId");
}

// ==================== GET ASSIGNMENTS FROM CANVAS ====================

function getCanvasAssignments(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments?per_page=50&order_by=due_at&include[]=submission");
}

// ==================== GET SINGLE ASSIGNMENT ====================

function getCanvasAssignment(string $domain, string $token, int $courseId, int $assignmentId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments/$assignmentId");
}

// ==================== GET MY SUBMISSION ====================

function getCanvasSubmission(string $domain, string $token, int $courseId, int $assignmentId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments/$assignmentId/submissions/self");
}

// ==================== SUBMIT TEXT ENTRY ====================

function submitCanvasTextEntry(string $domain, string $token, int $courseId, int $assignmentId, string $body): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments/$assignmentId/submissions", 'POST', [
        'submission' => [
            'submission_type' => 'online_text_entry',
            'body' => $body,
        ],
    ]);
}

// ==================== SUBMIT URL ====================

function submitCanvasUrl(string $domain, string $token, int $courseId, int $assignmentId, string $url): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments/$assignmentId/submissions", 'POST', [
        'submission' => [
            'submission_type' => 'online_url',
            'url' => $url,
        ],
    ]);
}

// ==================== GET MODULES ====================

function getCanvasModules(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/modules?per_page=50&include[]=items");
}

// ==================== GET MODULE ITEMS ====================

function getCanvasModuleItems(string $domain, string $token, int $courseId, int $moduleId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/modules/$moduleId/items?per_page=50");
}

// ==================== GET ENROLLMENTS (PEOPLE) ====================

function getCanvasEnrollments(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/enrollments?per_page=100&include[]=avatar_url&include[]=email");
}

// ==================== GET ANNOUNCEMENTS ====================

function getCanvasAnnouncements(string $domain, string $token, array $contextCodes): array {
    $codes = implode('&', array_map(function ($c) { return "context_codes[]=$c"; }, $contextCodes));
    return canvasApiRequest($domain, $token, "/announcements?$codes&per_page=50");
}

// ==================== GET COURSE GRADES ====================

function getCanvasCourseGrades(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/enrollments?user_id=self&include[]=grades");
}

// ==================== GET ASSIGNMENTS WITH GRADES ====================

function getCanvasAssignmentsWithGrades(string $domain, string $token, int $courseId): array {
    return canvasApiRequest($domain, $token, "/courses/$courseId/assignments?per_page=50&include[]=submission&order_by=due_at");
}

// ==================== SYNC COURSES TO DATABASE ====================

function syncCanvasCourses(PDO $db, string $userId, string $domain, string $token): int {
    $courses = getCanvasCourses($domain, $token);
    $colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];
    $synced = 0;

    foreach ($courses as $index => $course) {
        $existing = getSubjectByCanvasCourseId($db, $userId, $course['id']);

        if ($existing) {
            updateSubject($db, $existing['id'], ['name' => $course['name']]);
        } else {
            $color = $colors[$index % count($colors)];
            createSubject($db, $userId, $course['name'], $color, null, null, $course['id']);
        }
        $synced++;

        syncCanvasAssignmentsForCourse($db, $userId, $domain, $token, $course['id']);
    }

    return $synced;
}

// ==================== SYNC ASSIGNMENTS FOR A COURSE ====================

function syncCanvasAssignmentsForCourse(PDO $db, string $userId, string $domain, string $token, int $courseId): int {
    $subject = getSubjectByCanvasCourseId($db, $userId, $courseId);
    if (!$subject) {
        return 0;
    }

    $canvasAssignments = getCanvasAssignments($domain, $token, $courseId);
    $synced = 0;

    foreach ($canvasAssignments as $ca) {
        $existing = getAssignmentByCanvasId($db, $userId, $ca['id'], $courseId);

        if (!$existing) {
            createAssignment(
                $db, $userId,
                $subject['id'],
                $ca['name'],
                $ca['description'] ?? null,
                $ca['due_at'] ?? null,
                $ca['id'],
                $courseId
            );
            $synced++;
        }
    }

    return $synced;
}

// ==================== SUBMIT ASSIGNMENT TO CANVAS ====================

function submitAssignmentToCanvas(PDO $db, string $userId, int $assignmentId, string $submissionType, string $content): array {
    $assignment = getAssignmentById($db, $assignmentId);
    if (!$assignment || !$assignment['canvas_assignment_id'] || !$assignment['canvas_course_id']) {
        throw new Exception('Assignment is not linked to Canvas');
    }

    $settings = getCanvasSettings($db, $userId);
    if (!$settings) {
        throw new Exception('Canvas settings not configured');
    }

    $domain = $settings['canvas_domain'];
    $token = $settings['canvas_api_token'];
    $courseId = $assignment['canvas_course_id'];
    $canvasAssignmentId = $assignment['canvas_assignment_id'];

    if ($submissionType === 'url') {
        $result = submitCanvasUrl($domain, $token, $courseId, $canvasAssignmentId, $content);
    } else {
        $result = submitCanvasTextEntry($domain, $token, $courseId, $canvasAssignmentId, $content);
    }

    updateAssignment($db, $assignmentId, ['canvas_submitted' => true, 'status' => 'submitted']);

    return $result;
}
