<?php
// Staff Activities API for Real-time Dashboard Updates
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class StaffActivities {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    // Get latest staff activities for real-time updates
    public function getLatestActivities() {
        try {
            $activities = [];

            // Get CSR activities
            $activities['csr_activities'] = $this->getCSRActivities();

            // Get cleaner activities
            $activities['cleaner_activities'] = $this->getCleanerActivities();

            // Get guest assistance activities
            $activities['assistance_activities'] = $this->getGuestAssistanceActivities();

            // Get last update timestamp
            $activities['last_update'] = time();

            return ['success' => true, 'data' => $activities];

        } catch(Exception $e) {
            error_log("Staff activities error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch staff activities'];
        }
    }

    private function getCSRActivities() {
        try {
            // Get today's CSR login sessions
            $loginQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'login'
                AND u.role = 'csr'
                AND DATE(al.created_at) = CURDATE()
            ";

            $loginResult = $this->db->queryWithColumns($loginQuery);
            $loginsToday = ($loginResult && isset($loginResult[0]['count'])) ? (int)$loginResult[0]['count'] : 0;

            // Get today's booking actions by CSR
            $bookingQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'booking_update'
                AND u.role = 'csr'
                AND DATE(al.created_at) = CURDATE()
            ";

            $bookingResult = $this->db->queryWithColumns($bookingQuery);
            $bookingActions = ($bookingResult && isset($bookingResult[0]['count'])) ? (int)$bookingResult[0]['count'] : 0;

            // Get today's payment verifications by CSR
            $paymentQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'payment_verification'
                AND u.role = 'csr'
                AND DATE(al.created_at) = CURDATE()
            ";

            $paymentResult = $this->db->queryWithColumns($paymentQuery);
            $paymentActions = ($paymentResult && isset($paymentResult[0]['count'])) ? (int)$paymentResult[0]['count'] : 0;

            // Get total CSR activities today
            $totalQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE u.role = 'csr'
                AND DATE(al.created_at) = CURDATE()
            ";

            $totalResult = $this->db->queryWithColumns($totalQuery);
            $totalActions = ($totalResult && isset($totalResult[0]['count'])) ? (int)$totalResult[0]['count'] : 0;

            return [
                'logins_today' => $loginsToday,
                'booking_actions' => $bookingActions,
                'payment_actions' => $paymentActions,
                'total_actions' => $totalActions
            ];

        } catch(Exception $e) {
            error_log("CSR activities error: " . $e->getMessage());
            return [
                'logins_today' => 0,
                'booking_actions' => 0,
                'payment_actions' => 0,
                'total_actions' => 0
            ];
        }
    }

    private function getCleanerActivities() {
        try {
            // Get cleaner task activities
            $taskQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'cleaning_task'
                AND u.role = 'cleaner'
                AND DATE(al.created_at) = CURDATE()
            ";

            $taskResult = $this->db->queryWithColumns($taskQuery);
            $tasksCompleted = ($taskResult && isset($taskResult[0]['count'])) ? (int)$taskResult[0]['count'] : 0;

            // Get cleaner login sessions today
            $loginQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'login'
                AND u.role = 'cleaner'
                AND DATE(al.created_at) = CURDATE()
            ";

            $loginResult = $this->db->queryWithColumns($loginQuery);
            $loginsToday = ($loginResult && isset($loginResult[0]['count'])) ? (int)$loginResult[0]['count'] : 0;

            return [
                'tasks_completed' => $tasksCompleted,
                'logins_today' => $loginsToday,
                'last_activity' => date('Y-m-d H:i:s')
            ];

        } catch(Exception $e) {
            error_log("Cleaner activities error: " . $e->getMessage());
            return [
                'tasks_completed' => 0,
                'logins_today' => 0,
                'last_activity' => date('Y-m-d H:i:s')
            ];
        }
    }

    private function getGuestAssistanceActivities() {
        try {
            // Get guest assistance activities
            $assistanceQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'guest_assistance'
                AND u.role = 'guest_assistance'
                AND DATE(al.created_at) = CURDATE()
            ";

            $assistanceResult = $this->db->queryWithColumns($assistanceQuery);
            $assistanceActions = ($assistanceResult && isset($assistanceResult[0]['count'])) ? (int)$assistanceResult[0]['count'] : 0;

            // Get guest assistance login sessions
            $loginQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.action_type = 'login'
                AND u.role = 'guest_assistance'
                AND DATE(al.created_at) = CURDATE()
            ";

            $loginResult = $this->db->queryWithColumns($loginQuery);
            $loginsToday = ($loginResult && isset($loginResult[0]['count'])) ? (int)$loginResult[0]['count'] : 0;

            return [
                'assistance_actions' => $assistanceActions,
                'logins_today' => $loginsToday,
                'last_activity' => date('Y-m-d H:i:s')
            ];

        } catch(Exception $e) {
            error_log("Guest assistance activities error: " . $e->getMessage());
            return [
                'assistance_actions' => 0,
                'logins_today' => 0,
                'last_activity' => date('Y-m-d H:i:s')
            ];
        }
    }

    // Log staff activity (to be called by other dashboards)
    public function logActivity($userId, $userRole, $action, $details = '') {
        try {
            $query = "
                INSERT INTO activity_logs (user_id, user_role, action, details, timestamp)
                VALUES (?, ?, ?, ?, NOW())
            ";

            $this->db->execute($query, [$userId, $userRole, $action, $details]);

            return ['success' => true, 'message' => 'Activity logged successfully'];

        } catch(Exception $e) {
            error_log("Log activity error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to log activity'];
        }
    }
}

// Handle API requests
try {
    $staffActivities = new StaffActivities();
    $action = $_GET['action'] ?? '';

    switch($action) {
        case 'get_latest':
            $result = $staffActivities->getLatestActivities();
            break;

        case 'log_activity':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? 0;
            $userRole = $data['user_role'] ?? '';
            $actionName = $data['action_name'] ?? '';
            $details = $data['details'] ?? '';

            if (!$userId || !$userRole || !$actionName) {
                $result = ['success' => false, 'message' => 'Missing required parameters'];
            } else {
                $result = $staffActivities->logActivity($userId, $userRole, $actionName, $details);
            }
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid action'];
            break;
    }

    echo json_encode($result);

} catch (Exception $e) {
    error_log("Staff Activities API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>