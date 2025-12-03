<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once 'config/database_mysql.php';

// Session timeout (24 hours)
define('SESSION_TIMEOUT', 24 * 60 * 60);

class AuthHandler {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    public function login($email, $password) {
        try {
            // Check if user exists
            $query = "SELECT id, email, password, full_name, role, status FROM users WHERE email = ? AND status = 'active'";
            $users = $this->db->queryWithColumns($query, [$email]);

            if (empty($users)) {
                return ['success' => false, 'message' => 'Invalid email or password'];
            }

            $user = $users[0];

            // Verify password
            if (!password_verify($password, $user['password'])) {
                return ['success' => false, 'message' => 'Invalid email or password'];
            }

            // Create session
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['user_email'] = $user['email'];
            $_SESSION['user_name'] = $user['full_name'];
            $_SESSION['user_role'] = $user['role'];
            $_SESSION['login_time'] = time();

            // Update last login
            $updateQuery = "UPDATE users SET updated_at = NOW() WHERE id = ?";
            $this->db->execute($updateQuery, [$user['id']]);

            return [
                'success' => true,
                'message' => 'Login successful',
                'user' => [
                    'id' => $user['id'],
                    'email' => $user['email'],
                    'name' => $user['full_name'],
                    'role' => $user['role']
                ]
            ];

        } catch(Exception $e) {
            error_log("Login error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Login failed. Please try again.'];
        }
    }

    public function register($email, $password, $fullName, $phone = null, $role = 'Guest') {
        try {
            // Check if email already exists
            $checkQuery = "SELECT id FROM users WHERE email = ?";
            $existingUsers = $this->db->queryWithColumns($checkQuery, [$email]);

            if (!empty($existingUsers)) {
                return ['success' => false, 'message' => 'Email already registered'];
            }

            // Validate role
            $allowedRoles = ['Owner', 'CSR', 'Cleaner', 'Guest Assistance', 'Partner'];
            if (!in_array($role, $allowedRoles)) {
                return ['success' => false, 'message' => 'Invalid role selected'];
            }

            // Hash password
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

            // Staff/Partner accounts require approval, set as pending
            $status = 'pending';

            // Insert new user with specified role and pending status
            $query = "INSERT INTO users (email, password, full_name, phone, role, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())";
            $userId = $this->db->insert($query, [$email, $hashedPassword, $fullName, $phone, $role, $status]);

            // Don't create session for pending accounts
            // They need to wait for admin approval

            return [
                'success' => true,
                'message' => 'Account created successfully! Please wait for admin approval before logging in.',
                'pending' => true,
                'user' => [
                    'id' => $userId,
                    'email' => $email,
                    'name' => $fullName,
                    'role' => $role,
                    'status' => 'pending'
                ]
            ];

        } catch(Exception $e) {
            error_log("Registration error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Registration failed. Please try again.'];
        }
    }

    public function logout() {
        session_destroy();
        return ['success' => true, 'message' => 'Logged out successfully'];
    }

    public function checkSession() {
        if (!isset($_SESSION['user_id'])) {
            return ['success' => false, 'message' => 'Not logged in'];
        }

        // Check session timeout
        if (isset($_SESSION['login_time']) && (time() - $_SESSION['login_time']) > SESSION_TIMEOUT) {
            session_destroy();
            return ['success' => false, 'message' => 'Session expired'];
        }

        return [
            'success' => true,
            'user' => [
                'id' => $_SESSION['user_id'],
                'email' => $_SESSION['user_email'],
                'name' => $_SESSION['user_name'],
                'role' => $_SESSION['user_role']
            ]
        ];
    }

    public function requireRole($allowedRoles) {
        $sessionCheck = $this->checkSession();
        if (!$sessionCheck['success']) {
            return $sessionCheck;
        }

        if (!in_array($_SESSION['user_role'], $allowedRoles)) {
            return ['success' => false, 'message' => 'Access denied'];
        }

        return ['success' => true];
    }

    public function requireAuth($allowedRoles = []) {
        $sessionCheck = $this->checkSession();
        if (!$sessionCheck['success']) {
            throw new Exception('Authentication required');
        }

        if (!empty($allowedRoles) && !in_array($_SESSION['user_role'], $allowedRoles)) {
            throw new Exception('Access denied');
        }

        return $sessionCheck['user'];
    }

    public function getCurrentUser() {
        $sessionCheck = $this->checkSession();
        if (!$sessionCheck['success']) {
            return null;
        }

        return $sessionCheck['user'];
    }

    public function forgotPassword($email) {
        try {
            // Check if user exists
            $query = "SELECT id, email, full_name FROM users WHERE email = ? AND status = 'active'";
            $users = $this->db->queryWithColumns($query, [$email]);

            if (empty($users)) {
                // Don't reveal if email exists or not for security
                return ['success' => true, 'message' => 'If this email is registered, you will receive reset instructions shortly.'];
            }

            $user = $users[0];

            // Generate reset token
            $resetToken = bin2hex(random_bytes(32));
            $expiresAt = date('Y-m-d H:i:s', strtotime('+1 hour'));

            // Create password_resets table if it doesn't exist
            $createTableSQL = "CREATE TABLE IF NOT EXISTS password_resets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                email VARCHAR(255) NOT NULL,
                token VARCHAR(64) NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX(email),
                INDEX(token)
            )";
            $this->db->execute($createTableSQL);

            // Delete any existing reset tokens for this email
            $deleteQuery = "DELETE FROM password_resets WHERE email = ?";
            $this->db->execute($deleteQuery, [$email]);

            // Insert new reset token
            $insertQuery = "INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)";
            $this->db->execute($insertQuery, [$email, $resetToken, $expiresAt]);

            // Provide direct reset link (no email needed)
            $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'staycationhaven.local';
            $reset_link = "http://" . $host . "/reset-password.html?token=" . $resetToken;

            return [
                'success' => true,
                'message' => 'Password reset link generated successfully.',
                'reset_link' => $reset_link,
                'expires_in' => '1 hour'
            ];

        } catch(Exception $e) {
            error_log("Forgot password error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Unable to process reset request. Please try again later.'];
        }
    }

    public function resetPassword($token, $newPassword) {
        try {
            // Validate token and check if not expired (using PHP time to avoid timezone issues)
            $currentTime = date('Y-m-d H:i:s');
            $query = "SELECT email, expires_at FROM password_resets WHERE token = ? AND expires_at > ?";
            $resets = $this->db->queryWithColumns($query, [$token, $currentTime]);

            if (empty($resets)) {
                return ['success' => false, 'message' => 'Invalid or expired reset token. Please request a new password reset.'];
            }

            $reset = $resets[0];
            $email = $reset['email'];

            // Hash the new password
            $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

            // Update user password
            $updateQuery = "UPDATE users SET password = ?, updated_at = NOW() WHERE email = ?";
            $this->db->execute($updateQuery, [$hashedPassword, $email]);

            // Delete the used reset token
            $deleteQuery = "DELETE FROM password_resets WHERE token = ?";
            $this->db->execute($deleteQuery, [$token]);

            // Also delete any other reset tokens for this email
            $deleteAllQuery = "DELETE FROM password_resets WHERE email = ?";
            $this->db->execute($deleteAllQuery, [$email]);

            return [
                'success' => true,
                'message' => 'Your password has been successfully reset. You can now sign in with your new password.'
            ];

        } catch(Exception $e) {
            error_log("Reset password error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Unable to reset password. Please try again later.'];
        }
    }

    public function resetPasswordByEmail($email, $newPassword) {
        try {
            // Check if user exists
            $query = "SELECT id FROM users WHERE email = ?";
            $users = $this->db->queryWithColumns($query, [$email]);

            if (empty($users)) {
                return ['success' => false, 'message' => 'No account found with this email address.'];
            }

            // Hash the new password
            $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

            // Update user password
            $updateQuery = "UPDATE users SET password = ?, updated_at = NOW() WHERE email = ?";
            $this->db->execute($updateQuery, [$hashedPassword, $email]);

            // Delete any pending reset tokens for this email
            $deleteQuery = "DELETE FROM password_resets WHERE email = ?";
            $this->db->execute($deleteQuery, [$email]);

            return [
                'success' => true,
                'message' => 'Your password has been successfully reset. You can now sign in with your new password.'
            ];

        } catch(Exception $e) {
            error_log("Reset password by email error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Unable to reset password. Please try again later.'];
        }
    }
}

// Handle requests only if this file is accessed directly
if (basename($_SERVER['SCRIPT_FILENAME']) === 'auth.php') {
try {
    $auth = new AuthHandler();
    $action = $_POST['action'] ?? $_GET['action'] ?? '';

    switch ($action) {
        case 'login':
            $email = $_POST['email'] ?? '';
            $password = $_POST['password'] ?? '';

            if (empty($email) || empty($password)) {
                echo json_encode(['success' => false, 'message' => 'Email and password are required']);
                exit;
            }

            $result = $auth->login($email, $password);

            // Redirect based on role if login successful
            if ($result['success']) {
                $role = $result['user']['role'];
                switch ($role) {
                    case 'Owner':
                        $result['redirect'] = 'admin/owner-dashboard.html';
                        break;
                    case 'CSR':
                        $result['redirect'] = 'admin/csr-dashboard.html';
                        break;
                    case 'Cleaner':
                        $result['redirect'] = 'admin/cleaner-dashboard.html';
                        break;
                    case 'Guest Assistance':
                        $result['redirect'] = 'admin/guest-assistance.html';
                        break;
                    case 'Partner':
                        $result['redirect'] = 'admin/partner-dashboard.html';
                        break;
                    default:
                        $result['redirect'] = 'index.html';
                        break;
                }
            }

            echo json_encode($result);
            break;

        case 'register':
            $email = $_POST['email'] ?? '';
            $password = $_POST['password'] ?? '';
            $fullName = $_POST['full_name'] ?? '';
            $phone = $_POST['phone'] ?? null;
            $role = $_POST['role'] ?? 'Guest';

            if (empty($email) || empty($password) || empty($fullName) || empty($role)) {
                echo json_encode(['success' => false, 'message' => 'All required fields must be filled']);
                exit;
            }

            $result = $auth->register($email, $password, $fullName, $phone, $role);
            echo json_encode($result);
            break;

        case 'logout':
            $result = $auth->logout();
            echo json_encode($result);
            break;

        case 'check':
            $result = $auth->checkSession();
            echo json_encode($result);
            break;

        case 'forgot_password':
            $email = $_POST['email'] ?? '';

            if (empty($email)) {
                echo json_encode(['success' => false, 'message' => 'Email is required']);
                exit;
            }

            $result = $auth->forgotPassword($email);
            echo json_encode($result);
            break;

        case 'reset_password':
            $token = $_POST['token'] ?? '';
            $email = $_POST['email'] ?? '';
            $password = $_POST['password'] ?? '';

            // Support both token-based and email-based reset
            if (empty($token) && empty($email)) {
                echo json_encode(['success' => false, 'message' => 'Token or email is required']);
                exit;
            }

            if (empty($password)) {
                echo json_encode(['success' => false, 'message' => 'Password is required']);
                exit;
            }

            if (strlen($password) < 8) {
                echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters long']);
                exit;
            }

            // If token provided, use token-based reset
            if (!empty($token)) {
                $result = $auth->resetPassword($token, $password);
            }
            // Otherwise use email-based reset (direct reset without token)
            else {
                $result = $auth->resetPasswordByEmail($email, $password);
            }

            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
            break;
    }

} catch(Exception $e) {
    error_log("Auth handler error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
}
?>