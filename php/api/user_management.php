<?php
// User Management API
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class UserManagement {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    // Get all users
    public function getUsers($role = null, $status = null, $search = null) {
        try {
            $query = "SELECT id, email, full_name, phone, role, status, created_at FROM users WHERE 1=1";
            $params = [];

            if ($role) {
                $query .= " AND role = ?";
                $params[] = $role;
            }

            if ($status) {
                $query .= " AND status = ?";
                $params[] = $status;
            }

            if ($search) {
                $query .= " AND (full_name LIKE ? OR email LIKE ?)";
                $params[] = "%{$search}%";
                $params[] = "%{$search}%";
            }

            $query .= " ORDER BY created_at DESC";

            $users = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'users' => $users];

        } catch(Exception $e) {
            error_log("Get users error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch users'];
        }
    }

    // Update user
    public function updateUser($userId, $data) {
        try {
            $allowedFields = ['email', 'full_name', 'phone', 'role', 'status'];
            $updates = [];
            $params = [];

            foreach ($allowedFields as $field) {
                if (isset($data[$field]) && $data[$field] !== '') {
                    $updates[] = "$field = ?";
                    $params[] = $data[$field];
                }
            }

            if (empty($updates)) {
                return ['success' => false, 'message' => 'No valid fields to update'];
            }

            $params[] = $userId;
            $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";

            $result = $this->db->execute($query, $params);

            if ($result) {
                return ['success' => true, 'message' => 'User updated successfully'];
            } else {
                return ['success' => false, 'message' => 'Failed to update user'];
            }

        } catch(Exception $e) {
            error_log("Update user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update user'];
        }
    }

    // Create user
    public function createUser($data) {
        try {
            $requiredFields = ['email', 'full_name', 'role'];
            foreach ($requiredFields as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    return ['success' => false, 'message' => "Field $field is required"];
                }
            }

            // Set default password if not provided
            $password = isset($data['password']) ? $data['password'] : 'password123';
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

            $query = "INSERT INTO users (email, password, full_name, phone, role, status) VALUES (?, ?, ?, ?, ?, ?)";
            $params = [
                $data['email'],
                $hashedPassword,
                $data['full_name'],
                $data['phone'] ?? null,
                $data['role'],
                $data['status'] ?? 'active'
            ];

            $result = $this->db->execute($query, $params);

            if ($result) {
                return ['success' => true, 'message' => 'User created successfully'];
            } else {
                return ['success' => false, 'message' => 'Failed to create user'];
            }

        } catch(Exception $e) {
            error_log("Create user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to create user: ' . $e->getMessage()];
        }
    }

    // Delete user
    public function deleteUser($userId) {
        try {
            $query = "DELETE FROM users WHERE id = ? AND role != 'owner'"; // Don't delete owner accounts
            $result = $this->db->execute($query, [$userId]);

            if ($result) {
                return ['success' => true, 'message' => 'User deleted successfully'];
            } else {
                return ['success' => false, 'message' => 'Failed to delete user'];
            }

        } catch(Exception $e) {
            error_log("Delete user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to delete user'];
        }
    }
}

// Handle API requests
try {
    $userManager = new UserManagement();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    switch ($method . ':' . $action) {
        case 'GET:users':
            $role = $_GET['role'] ?? null;
            $status = $_GET['status'] ?? null;
            $search = $_GET['search'] ?? null;
            $result = $userManager->getUsers($role, $status, $search);
            break;

        case 'POST:create':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $result = $userManager->createUser($data);
            break;

        case 'POST:update':
        case 'PUT:update':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['id'] ?? $_GET['id'] ?? null;

            if (!$userId) {
                $result = ['success' => false, 'message' => 'User ID is required'];
            } else {
                $result = $userManager->updateUser($userId, $data);
            }
            break;

        case 'POST:delete':
        case 'DELETE:delete':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['id'] ?? $_GET['id'] ?? null;

            if (!$userId) {
                $result = ['success' => false, 'message' => 'User ID is required'];
            } else {
                $result = $userManager->deleteUser($userId);
            }
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid API endpoint'];
            break;
    }

    while (ob_get_level()) ob_end_clean();
    echo json_encode($result);
    exit();

} catch (Exception $e) {
    error_log("User Management API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
    exit();
}
?>