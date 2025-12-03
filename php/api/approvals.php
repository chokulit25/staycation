<?php
/**
 * Account Approvals API
 * Handles pending account approvals for staff/partner accounts
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once '../config/database_mysql.php';

$db = new MySQLCLI();
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'get_pending':
            // Get all pending accounts
            $query = "SELECT id, email, full_name, phone, role, status, created_at
                      FROM users
                      WHERE status = 'pending'
                      ORDER BY created_at DESC";
            $users = $db->queryWithColumns($query);

            echo json_encode([
                'success' => true,
                'users' => $users ?: []
            ]);
            break;

        case 'approve':
            // Approve account - set status to active
            $input = json_decode(file_get_contents('php://input'), true);
            $userId = $input['user_id'] ?? null;

            if (!$userId) {
                echo json_encode(['success' => false, 'message' => 'User ID is required']);
                exit;
            }

            // Check if user exists and is pending
            $checkQuery = "SELECT id, email, full_name, role FROM users WHERE id = ? AND status = 'pending'";
            $user = $db->queryWithColumns($checkQuery, [$userId]);

            if (empty($user)) {
                echo json_encode(['success' => false, 'message' => 'User not found or already approved']);
                exit;
            }

            // Update status to active
            $updateQuery = "UPDATE users SET status = 'active', updated_at = NOW() WHERE id = ?";
            $db->execute($updateQuery, [$userId]);

            echo json_encode([
                'success' => true,
                'message' => 'Account approved successfully',
                'user' => $user[0]
            ]);
            break;

        case 'reject':
            // Reject account - delete the user
            $input = json_decode(file_get_contents('php://input'), true);
            $userId = $input['user_id'] ?? null;

            if (!$userId) {
                echo json_encode(['success' => false, 'message' => 'User ID is required']);
                exit;
            }

            // Check if user exists and is pending
            $checkQuery = "SELECT id, email, full_name FROM users WHERE id = ? AND status = 'pending'";
            $user = $db->queryWithColumns($checkQuery, [$userId]);

            if (empty($user)) {
                echo json_encode(['success' => false, 'message' => 'User not found or already processed']);
                exit;
            }

            // Delete the user
            $deleteQuery = "DELETE FROM users WHERE id = ?";
            $db->execute($deleteQuery, [$userId]);

            echo json_encode([
                'success' => true,
                'message' => 'Account rejected and deleted'
            ]);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
            break;
    }
} catch (Exception $e) {
    error_log("Approvals API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>
