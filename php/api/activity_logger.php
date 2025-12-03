<?php
// Activity Logger API
error_reporting(0);
ini_set('display_errors', 0);
ini_set('log_errors', 0);

while (ob_get_level()) {
    ob_end_clean();
}
ob_start();

if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}

ob_clean();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database_mysql.php';

class ActivityLogger {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    public function logActivity($userId, $actionType, $description, $targetType = null, $targetId = null, $oldValue = null, $newValue = null) {
        try {
            $ipAddress = $this->getClientIP();
            $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';

            $query = "INSERT INTO activity_logs (user_id, action_type, action_description, target_type, target_id, old_value, new_value, ip_address, user_agent, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";

            $this->db->execute($query, [
                $userId,
                $actionType,
                $description,
                $targetType,
                $targetId,
                $oldValue,
                $newValue,
                $ipAddress,
                $userAgent
            ]);

            return ['success' => true, 'message' => 'Activity logged successfully'];

        } catch(Exception $e) {
            error_log("Activity logging error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to log activity'];
        }
    }

    public function getActivityLogs($limit = 100, $userId = null, $actionType = null, $startDate = null, $endDate = null) {
        try {
            $query = "SELECT al.id, al.user_id, al.action_type, al.action_description, al.target_type, al.target_id,
                            al.old_value, al.new_value, al.ip_address, al.user_agent, al.created_at,
                            u.full_name as user_name, u.role as user_role
                     FROM activity_logs al
                     LEFT JOIN users u ON al.user_id = u.id
                     WHERE 1=1";

            $params = [];

            if ($userId) {
                $query .= " AND al.user_id = ?";
                $params[] = $userId;
            }

            if ($actionType) {
                $query .= " AND al.action_type = ?";
                $params[] = $actionType;
            }

            if ($startDate) {
                $query .= " AND al.created_at >= ?";
                $params[] = $startDate;
            }

            if ($endDate) {
                $query .= " AND al.created_at <= ?";
                $params[] = $endDate;
            }

            $query .= " ORDER BY al.created_at DESC LIMIT " . intval($limit);

            $logs = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'logs' => $logs];

        } catch(Exception $e) {
            error_log("Get activity logs error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch activity logs'];
        }
    }

    public function getDashboardStats() {
        try {
            // Today's activities
            $todayQuery = "SELECT COUNT(*) as count FROM activity_logs WHERE DATE(created_at) = CURDATE()";
            $todayResult = $this->db->queryWithColumns($todayQuery);
            $todayActivities = $todayResult[0]['count'] ?? 0;

            // This week's activities
            $weekQuery = "SELECT COUNT(*) as count FROM activity_logs WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
            $weekResult = $this->db->queryWithColumns($weekQuery);
            $weekActivities = $weekResult[0]['count'] ?? 0;

            // Active users today
            $activeUsersQuery = "SELECT COUNT(DISTINCT user_id) as count FROM activity_logs WHERE DATE(created_at) = CURDATE()";
            $activeUsersResult = $this->db->queryWithColumns($activeUsersQuery);
            $activeUsers = $activeUsersResult[0]['count'] ?? 0;

            // Most active action type today
            $actionTypeQuery = "SELECT action_type, COUNT(*) as count FROM activity_logs
                               WHERE DATE(created_at) = CURDATE()
                               GROUP BY action_type
                               ORDER BY count DESC
                               LIMIT 1";
            $actionTypeResult = $this->db->queryWithColumns($actionTypeQuery);
            $mostActiveAction = $actionTypeResult[0]['action_type'] ?? 'None';

            return [
                'success' => true,
                'stats' => [
                    'todayActivities' => (int)$todayActivities,
                    'weekActivities' => (int)$weekActivities,
                    'activeUsers' => (int)$activeUsers,
                    'mostActiveAction' => $mostActiveAction
                ]
            ];

        } catch(Exception $e) {
            error_log("Activity stats error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch activity stats'];
        }
    }

    public function clearActivityLogs($userId = null, $beforeDate = null) {
        try {
            $query = "DELETE FROM activity_logs WHERE 1=1";
            $params = [];

            // Optional: only clear logs for specific user
            if ($userId) {
                $query .= " AND user_id = ?";
                $params[] = $userId;
            }

            // Optional: only clear logs before specific date
            if ($beforeDate) {
                $query .= " AND created_at < ?";
                $params[] = $beforeDate;
            }

            $result = $this->db->execute($query, $params);

            if ($result) {
                return ['success' => true, 'message' => 'Activity logs cleared successfully'];
            } else {
                return ['success' => false, 'message' => 'Failed to clear activity logs'];
            }

        } catch(Exception $e) {
            error_log("Clear activity logs error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to clear activity logs'];
        }
    }

    private function getClientIP() {
        $ipKeys = ['HTTP_CLIENT_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'];
        foreach ($ipKeys as $key) {
            if (array_key_exists($key, $_SERVER) === true) {
                foreach (explode(',', $_SERVER[$key]) as $ip) {
                    $ip = trim($ip);
                    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false) {
                        return $ip;
                    }
                }
            }
        }
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }
}

// Handle API requests
try {
    $logger = new ActivityLogger();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    switch ($method . ':' . $action) {
        case 'POST:log':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;

            $userId = $data['user_id'] ?? '';
            $actionType = $data['action_type'] ?? '';
            $description = $data['description'] ?? '';
            $targetType = $data['target_type'] ?? null;
            $targetId = $data['target_id'] ?? null;
            $oldValue = $data['old_value'] ?? null;
            $newValue = $data['new_value'] ?? null;

            if (empty($userId) || empty($actionType) || empty($description)) {
                $result = ['success' => false, 'message' => 'User ID, action type, and description are required'];
            } else {
                $result = $logger->logActivity($userId, $actionType, $description, $targetType, $targetId, $oldValue, $newValue);
            }
            break;

        case 'GET:logs':
            $limit = $_GET['limit'] ?? 100;
            $userId = $_GET['user_id'] ?? null;
            $actionType = $_GET['action_type'] ?? null;
            $startDate = $_GET['start_date'] ?? null;
            $endDate = $_GET['end_date'] ?? null;

            $result = $logger->getActivityLogs($limit, $userId, $actionType, $startDate, $endDate);
            break;

        case 'GET:stats':
            $result = $logger->getDashboardStats();
            break;

        case 'POST:clear':
        case 'DELETE:clear':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? null;
            $beforeDate = $data['before_date'] ?? null;

            $result = $logger->clearActivityLogs($userId, $beforeDate);
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid API endpoint'];
            break;
    }

    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/json');
    echo json_encode($result);
    exit();

} catch (Exception $e) {
    @error_log("Activity Logger API error: " . $e->getMessage());
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
    exit();
}
?>