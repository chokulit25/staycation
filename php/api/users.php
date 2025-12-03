<?php
if (session_status() == PHP_SESSION_NONE) {
    session_start();
}
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';
require_once '../config/database_file.php';
require_once '../config/database_mysql.php';
require_once '../auth.php';

class UsersAPI {
    private $conn;
    private $fileDb;
    private $mysqlCli;
    private $auth;

    public function __construct() {
        try {
            // Try MySQL CLI first (our new working method)
            $this->mysqlCli = new MySQLCLI();
            if ($this->mysqlCli->testConnection()) {
                $this->conn = null;
                $this->fileDb = null;
                $this->auth = null; // Skip session auth for now
                error_log("Using MySQL CLI database connection");
                return;
            }
        } catch (Exception $e) {
            error_log("MySQL CLI failed: " . $e->getMessage());
        }

        try {
            // Try PDO MySQL
            $database = new Database();
            $this->conn = $database->getConnection();
            $this->fileDb = null;
            $this->mysqlCli = null;
            $this->auth = new AuthHandler();
        } catch (Exception $e) {
            // Fall back to file-based database
            $this->conn = null;
            $this->mysqlCli = null;
            $this->fileDb = new FileDatabase();
            $this->auth = null; // Skip auth for file-based mode
            error_log("MySQL not available, using file-based database: " . $e->getMessage());
        }
    }

    public function handleRequest() {
        try {
            $method = $_SERVER['REQUEST_METHOD'];
            $path = isset($_GET['path']) ? $_GET['path'] : '';

            switch ($method) {
                case 'GET':
                    $this->handleGet($path);
                    break;
                case 'POST':
                    $this->handlePost($path);
                    break;
                case 'PUT':
                    $this->handlePut($path);
                    break;
                case 'DELETE':
                    $this->handleDelete($path);
                    break;
                default:
                    $this->sendResponse(405, ['error' => 'Method not allowed']);
            }
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    private function handleGet($path) {
        switch ($path) {
            case 'profile':
                $this->getUserProfile();
                break;
            case 'all':
                $this->getAllUsers();
                break;
            case 'activity':
                $this->getUserActivity();
                break;
            default:
                $this->sendResponse(404, ['error' => 'Endpoint not found']);
        }
    }

    private function handlePost($path) {
        $input = json_decode(file_get_contents('php://input'), true);

        switch ($path) {
            case 'create':
                $this->createUser($input);
                break;
            case 'login':
                $this->loginUser($input);
                break;
            default:
                $this->sendResponse(404, ['error' => 'Endpoint not found']);
        }
    }

    private function handlePut($path) {
        $input = json_decode(file_get_contents('php://input'), true);

        switch ($path) {
            case 'profile':
                $this->updateProfile($input);
                break;
            case 'password':
                $this->changePassword($input);
                break;
            case 'status':
                $this->updateUserStatus($input);
                break;
            default:
                $this->sendResponse(404, ['error' => 'Endpoint not found']);
        }
    }

    private function handleDelete($path) {
        $input = json_decode(file_get_contents('php://input'), true);

        switch ($path) {
            case 'user':
                $this->deleteUser($input);
                break;
            default:
                $this->sendResponse(404, ['error' => 'Endpoint not found']);
        }
    }

    public function getUserProfile() {
        try {
            // Use MySQL CLI if available
            if ($this->mysqlCli) {
                // Get first owner user from MySQL database
                $users = $this->mysqlCli->queryWithColumns("SELECT id, email, full_name, phone, role, status, created_at, updated_at FROM users WHERE role = 'owner' LIMIT 1");

                if (!empty($users)) {
                    $ownerUser = $users[0];

                    // Get recent activity (if activity table exists)
                    try {
                        $activity = $this->mysqlCli->queryWithColumns("SELECT action, details, created_at FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 10", [$ownerUser['id']]);
                        $ownerUser['recent_activity'] = $activity;
                    } catch (Exception $e) {
                        // Activity table might not exist yet, that's ok
                        $ownerUser['recent_activity'] = [];
                    }

                    $this->sendResponse(200, ['success' => true, 'data' => $ownerUser]);
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            // Use file-based database if MySQL not available
            if ($this->fileDb) {
                // For file-based mode, return first owner user (simulating logged-in user)
                $users = $this->fileDb->getAllUsers();
                $ownerUser = null;

                foreach ($users as $user) {
                    if ($user['role'] === 'owner') {
                        $ownerUser = $user;
                        break;
                    }
                }

                if ($ownerUser) {
                    $activity = $this->fileDb->getUserActivity($ownerUser['id'], 10);
                    $ownerUser['recent_activity'] = $activity;
                    $this->sendResponse(200, ['success' => true, 'data' => $ownerUser]);
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            $user = $this->auth->requireAuth();

            $query = "SELECT id, email, full_name, phone, role, status, created_at, updated_at FROM users WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$user['id']]);

            $profile = $stmt->fetch();

            if ($profile) {
                // Get recent activity
                $activityQuery = "SELECT 'login' as action, created_at as timestamp FROM user_sessions WHERE user_id = ?
                                 UNION ALL
                                 SELECT 'profile_update' as action, updated_at as timestamp FROM users WHERE id = ? AND updated_at > created_at
                                 ORDER BY timestamp DESC LIMIT 10";
                $activityStmt = $this->conn->prepare($activityQuery);
                $activityStmt->execute([$user['id'], $user['id']]);
                $activity = $activityStmt->fetchAll();

                $profile['recent_activity'] = $activity;
                $this->sendResponse(200, ['success' => true, 'data' => $profile]);
            } else {
                $this->sendResponse(404, ['error' => 'User not found']);
            }
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function getAllUsers() {
        try {
            // Use MySQL CLI if available
            if ($this->mysqlCli) {
                $users = $this->mysqlCli->queryWithColumns("SELECT id, email, full_name, phone, role, status, created_at, updated_at FROM users ORDER BY created_at DESC");
                $this->sendResponse(200, ['success' => true, 'data' => $users]);
                return;
            }

            // Use file-based database if MySQL not available
            if ($this->fileDb) {
                $users = $this->fileDb->getAllUsers();
                $this->sendResponse(200, ['success' => true, 'data' => $users]);
                return;
            }

            $user = $this->auth->requireAuth(['csr', 'owner']);

            $query = "SELECT id, email, full_name, phone, role, status, created_at, updated_at FROM users ORDER BY created_at DESC";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();

            $users = $stmt->fetchAll();
            $this->sendResponse(200, ['success' => true, 'data' => $users]);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function getUserActivity() {
        try {
            // Use MySQL CLI if available
            if ($this->mysqlCli) {
                $userId = isset($_GET['user_id']) ? $_GET['user_id'] : null;

                // If no user ID specified, get owner user activity
                if (!$userId) {
                    $users = $this->mysqlCli->queryWithColumns("SELECT id FROM users WHERE role = 'owner' LIMIT 1");
                    if (!empty($users)) {
                        $userId = $users[0]['id'];
                    }
                }

                if ($userId) {
                    try {
                        $this->createUserActivityTable();
                        $activity = $this->mysqlCli->queryWithColumns("SELECT action, details, created_at FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", [$userId]);
                        $this->sendResponse(200, ['success' => true, 'data' => $activity]);
                    } catch (Exception $e) {
                        // Activity table might not exist, return empty array
                        $this->sendResponse(200, ['success' => true, 'data' => []]);
                    }
                } else {
                    $this->sendResponse(404, ['error' => 'User not found']);
                }
                return;
            }

            // Use file-based database if MySQL not available
            if ($this->fileDb) {
                $userId = isset($_GET['user_id']) ? $_GET['user_id'] : null;

                // If no user ID specified, get owner user activity
                if (!$userId) {
                    $users = $this->fileDb->getAllUsers();
                    foreach ($users as $user) {
                        if ($user['role'] === 'owner') {
                            $userId = $user['id'];
                            break;
                        }
                    }
                }

                if ($userId) {
                    $activity = $this->fileDb->getUserActivity($userId, 50);
                    $this->sendResponse(200, ['success' => true, 'data' => $activity]);
                } else {
                    $this->sendResponse(404, ['error' => 'User not found']);
                }
                return;
            }

            $user = $this->auth->requireAuth();
            $userId = isset($_GET['user_id']) ? $_GET['user_id'] : $user['id'];

            // Check if user can view this activity
            if ($userId != $user['id'] && !in_array($user['role'], ['csr', 'owner'])) {
                $this->sendResponse(403, ['error' => 'Access denied']);
                return;
            }

            // Create activity log if it doesn't exist
            $this->createActivityLogTable();

            $query = "SELECT action, details, created_at FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 50";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$userId]);

            $activity = $stmt->fetchAll();
            $this->sendResponse(200, ['success' => true, 'data' => $activity]);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function updateProfile($data) {
        try {
            // Validate that required fields are present
            if (!isset($data['full_name']) || !isset($data['email'])) {
                $this->sendResponse(400, ['error' => 'Name and email are required']);
                return;
            }

            // Use MySQL CLI if available
            if ($this->mysqlCli) {
                // Find owner user first
                $users = $this->mysqlCli->queryWithColumns("SELECT id FROM users WHERE role = 'owner' LIMIT 1");

                if (!empty($users)) {
                    $ownerUserId = $users[0]['id'];

                    // Build update query
                    $updateFields = ['full_name = ?', 'email = ?'];
                    $params = [$data['full_name'], $data['email']];

                    if (isset($data['phone'])) {
                        $updateFields[] = 'phone = ?';
                        $params[] = $data['phone'];
                    }

                    $updateFields[] = 'updated_at = NOW()';
                    $params[] = $ownerUserId;

                    $updateQuery = "UPDATE users SET " . implode(', ', $updateFields) . " WHERE id = ?";
                    $result = $this->mysqlCli->execute($updateQuery, $params);

                    // Log activity (create table if needed)
                    try {
                        $this->createUserActivityTable();
                        $this->mysqlCli->execute("INSERT INTO user_activity (user_id, action, details, created_at) VALUES (?, ?, ?, NOW())", [$ownerUserId, 'profile_update', 'Profile information updated']);
                    } catch (Exception $e) {
                        // Activity logging failed, but update succeeded
                    }

                    $this->sendResponse(200, ['success' => true, 'message' => 'Profile updated successfully']);
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            // Use file-based database if MySQL not available
            if ($this->fileDb) {
                // Find owner user and update
                $users = $this->fileDb->getAllUsers();
                $ownerUserId = null;

                foreach ($users as $user) {
                    if ($user['role'] === 'owner') {
                        $ownerUserId = $user['id'];
                        break;
                    }
                }

                if ($ownerUserId) {
                    $updateData = [
                        'full_name' => $data['full_name'],
                        'email' => $data['email']
                    ];

                    if (isset($data['phone'])) {
                        $updateData['phone'] = $data['phone'];
                    }

                    $result = $this->fileDb->updateUser($ownerUserId, $updateData);

                    if ($result) {
                        $this->fileDb->logActivity($ownerUserId, 'profile_update', 'Profile information updated');
                        $this->sendResponse(200, ['success' => true, 'message' => 'Profile updated successfully']);
                    } else {
                        $this->sendResponse(500, ['error' => 'Failed to update profile']);
                    }
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            $user = $this->auth->requireAuth();
            $userId = isset($data['user_id']) ? $data['user_id'] : $user['id'];

            // Check if user can update this profile
            if ($userId != $user['id'] && !in_array($user['role'], ['csr', 'owner'])) {
                $this->sendResponse(403, ['error' => 'Access denied']);
                return;
            }

            $allowedFields = ['full_name', 'phone', 'email'];
            $updateFields = [];
            $values = [];

            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updateFields[] = "$field = ?";
                    $values[] = $data[$field];
                }
            }

            if (empty($updateFields)) {
                $this->sendResponse(400, ['error' => 'No valid fields to update']);
                return;
            }

            $values[] = $userId;
            $query = "UPDATE users SET " . implode(', ', $updateFields) . ", updated_at = CURRENT_TIMESTAMP WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute($values);

            // Log activity
            $this->logActivity($userId, 'profile_update', 'Profile information updated');

            $this->sendResponse(200, ['success' => true, 'message' => 'Profile updated successfully']);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function changePassword($data) {
        try {
            // Validate input
            if (!isset($data['new_password']) || strlen($data['new_password']) < 8) {
                $this->sendResponse(400, ['error' => 'New password must be at least 8 characters long']);
                return;
            }

            // Use MySQL CLI if available
            if ($this->mysqlCli) {
                // Find owner user first
                $users = $this->mysqlCli->queryWithColumns("SELECT id FROM users WHERE role = 'owner' LIMIT 1");

                if (!empty($users)) {
                    $ownerUserId = $users[0]['id'];
                    $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);

                    $updateQuery = "UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?";
                    $result = $this->mysqlCli->execute($updateQuery, [$hashedPassword, $ownerUserId]);

                    // Log activity
                    try {
                        $this->createUserActivityTable();
                        $this->mysqlCli->execute("INSERT INTO user_activity (user_id, action, details, created_at) VALUES (?, ?, ?, NOW())", [$ownerUserId, 'password_change', 'Password changed']);
                    } catch (Exception $e) {
                        // Activity logging failed, but password change succeeded
                    }

                    $this->sendResponse(200, ['success' => true, 'message' => 'Password changed successfully']);
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            // Use file-based database if MySQL not available
            if ($this->fileDb) {
                // Find owner user and update password
                $users = $this->fileDb->getAllUsers();
                $ownerUserId = null;

                foreach ($users as $user) {
                    if ($user['role'] === 'owner') {
                        $ownerUserId = $user['id'];
                        break;
                    }
                }

                if ($ownerUserId) {
                    $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);
                    $result = $this->fileDb->updateUser($ownerUserId, ['password' => $hashedPassword]);

                    if ($result) {
                        $this->fileDb->logActivity($ownerUserId, 'password_change', 'Password changed');
                        $this->sendResponse(200, ['success' => true, 'message' => 'Password changed successfully']);
                    } else {
                        $this->sendResponse(500, ['error' => 'Failed to change password']);
                    }
                } else {
                    $this->sendResponse(404, ['error' => 'Owner user not found']);
                }
                return;
            }

            $user = $this->auth->requireAuth();
            $userId = isset($data['user_id']) ? $data['user_id'] : $user['id'];

            // Check if user can change this password
            if ($userId != $user['id'] && !in_array($user['role'], ['csr', 'owner'])) {
                $this->sendResponse(403, ['error' => 'Access denied']);
                return;
            }

            // Validate input
            if (!isset($data['new_password']) || strlen($data['new_password']) < 8) {
                $this->sendResponse(400, ['error' => 'New password must be at least 8 characters long']);
                return;
            }

            // If changing own password, verify current password
            if ($userId == $user['id'] && isset($data['current_password'])) {
                $query = "SELECT password FROM users WHERE id = ?";
                $stmt = $this->conn->prepare($query);
                $stmt->execute([$userId]);
                $currentUser = $stmt->fetch();

                if (!password_verify($data['current_password'], $currentUser['password'])) {
                    $this->sendResponse(400, ['error' => 'Current password is incorrect']);
                    return;
                }
            }

            $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);

            $query = "UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$hashedPassword, $userId]);

            // Log activity
            $this->logActivity($userId, 'password_change', 'Password changed');

            $this->sendResponse(200, ['success' => true, 'message' => 'Password changed successfully']);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function updateUserStatus($data) {
        try {
            $user = $this->auth->requireAuth(['csr', 'owner']);

            if (!isset($data['user_id']) || !isset($data['status'])) {
                $this->sendResponse(400, ['error' => 'User ID and status are required']);
                return;
            }

            $allowedStatuses = ['active', 'inactive', 'suspended'];
            if (!in_array($data['status'], $allowedStatuses)) {
                $this->sendResponse(400, ['error' => 'Invalid status']);
                return;
            }

            $query = "UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$data['status'], $data['user_id']]);

            // Log activity
            $this->logActivity($data['user_id'], 'status_change', "Status changed to {$data['status']} by {$user['full_name']}");

            $this->sendResponse(200, ['success' => true, 'message' => 'User status updated successfully']);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function createUser($data) {
        try {
            $user = $this->auth->requireAuth(['csr', 'owner']);

            // Validate required fields
            $required = ['email', 'password', 'full_name', 'role'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    $this->sendResponse(400, ['error' => "Field $field is required"]);
                    return;
                }
            }

            // Validate email format
            if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
                $this->sendResponse(400, ['error' => 'Invalid email format']);
                return;
            }

            // Check if email already exists
            $query = "SELECT id FROM users WHERE email = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$data['email']]);
            if ($stmt->fetch()) {
                $this->sendResponse(409, ['error' => 'Email already exists']);
                return;
            }

            $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);

            $query = "INSERT INTO users (email, password, full_name, phone, role, status) VALUES (?, ?, ?, ?, ?, ?)";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([
                $data['email'],
                $hashedPassword,
                $data['full_name'],
                $data['phone'] ?? null,
                $data['role'],
                $data['status'] ?? 'active'
            ]);

            $newUserId = $this->conn->lastInsertId();

            // Log activity
            $this->logActivity($newUserId, 'account_created', "Account created by {$user['full_name']}");

            $this->sendResponse(201, ['success' => true, 'message' => 'User created successfully', 'user_id' => $newUserId]);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    public function deleteUser($data) {
        try {
            $user = $this->auth->requireAuth(['owner']);

            if (!isset($data['user_id'])) {
                $this->sendResponse(400, ['error' => 'User ID is required']);
                return;
            }

            // Prevent deleting own account
            if ($data['user_id'] == $user['id']) {
                $this->sendResponse(400, ['error' => 'Cannot delete your own account']);
                return;
            }

            $query = "DELETE FROM users WHERE id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$data['user_id']]);

            $this->sendResponse(200, ['success' => true, 'message' => 'User deleted successfully']);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => $e->getMessage()]);
        }
    }

    private function createActivityLogTable() {
        $query = "CREATE TABLE IF NOT EXISTS user_activity (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            action VARCHAR(50) NOT NULL,
            details TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )";
        $this->conn->exec($query);
    }

    private function logActivity($userId, $action, $details) {
        try {
            $this->createActivityLogTable();
            $query = "INSERT INTO user_activity (user_id, action, details) VALUES (?, ?, ?)";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([$userId, $action, $details]);
        } catch (Exception $e) {
            // Log error but don't fail the main operation
            error_log("Failed to log activity: " . $e->getMessage());
        }
    }

    private function createUserActivityTable() {
        if ($this->mysqlCli) {
            $createTableSQL = "CREATE TABLE IF NOT EXISTS user_activity (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                action VARCHAR(50) NOT NULL,
                details TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )";
            $this->mysqlCli->execute($createTableSQL);
        }
    }

    private function sendResponse($status, $data) {
        http_response_code($status);
        echo json_encode($data);
        exit;
    }
}

// Handle CORS preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    exit(0);
}

// Initialize API and handle request
$api = new UsersAPI();
$api->handleRequest();
?>