<?php
// Recent Activities API for Owner Dashboard
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class RecentActivities {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    // Get recent activities from all portal systems
    public function getRecentActivities($limit = 50, $filters = []) {
        try {
            // Build query with optional filters using string concatenation (not parameters)
            $query = "
                SELECT
                    al.id,
                    al.action_type,
                    al.action_description,
                    al.target_type,
                    al.target_id,
                    al.created_at,
                    COALESCE(u.full_name, 'System User') as user_name,
                    COALESCE(u.role, 'system') as user_role
                FROM activity_logs al
                LEFT JOIN users u ON al.user_id = u.id
            ";

            // Add WHERE conditions if filters are provided
            $whereConditions = [];

            if (!empty($filters['role']) && $filters['role'] !== '') {
                $whereConditions[] = "u.role = '" . $this->db->escapeString($filters['role']) . "'";
            }

            if (!empty($filters['user_id']) && $filters['user_id'] !== '') {
                $whereConditions[] = "al.user_id = " . intval($filters['user_id']);
            }

            if (!empty($filters['action_type']) && $filters['action_type'] !== '') {
                $whereConditions[] = "al.action_type = '" . $this->db->escapeString($filters['action_type']) . "'";
            }

            if (!empty($filters['start_date']) && $filters['start_date'] !== '') {
                $whereConditions[] = "DATE(al.created_at) >= '" . $this->db->escapeString($filters['start_date']) . "'";
            }

            if (!empty($filters['end_date']) && $filters['end_date'] !== '') {
                $whereConditions[] = "DATE(al.created_at) <= '" . $this->db->escapeString($filters['end_date']) . "'";
            }

            if (!empty($whereConditions)) {
                $query .= " WHERE " . implode(' AND ', $whereConditions);
            }

            $query .= " ORDER BY al.created_at DESC LIMIT " . intval($limit);

            $rawResult = $this->db->query($query);

            // Debug logging
            error_log("Activity Logs Debug - Query: " . $query);
            error_log("Recent activities raw result count: " . (is_array($rawResult) ? count($rawResult) : 'null'));
            if (is_array($rawResult) && count($rawResult) > 0) {
                error_log("Sample raw activity: " . json_encode($rawResult[0]));
            }

            if (!$rawResult || !is_array($rawResult)) {
                error_log("Activity Logs Debug - No results or invalid format");
                return [];
            }

            // Manual column mapping for the JOIN query
            $result = [];
            foreach ($rawResult as $row) {
                if (count($row) >= 8) {
                    $result[] = [
                        'id' => $row[0],
                        'action_type' => $row[1],
                        'action_description' => $row[2],
                        'target_type' => $row[3],
                        'target_id' => $row[4],
                        'created_at' => $row[5],
                        'user_name' => $row[6],
                        'user_role' => $row[7]
                    ];
                }
            }

            $activities = [];
            foreach ($result as $row) {
                $activities[] = [
                    'id' => (int)$row['id'],
                    'time' => $this->formatTime($row['created_at']),
                    'full_timestamp' => $this->formatFullTimestamp($row['created_at']),
                    'action' => $this->formatAction($row['action_type'], $row['action_description']),
                    'user' => $this->extractUserFromDescription($row['action_description']) ?: ($row['user_name'] ?: 'System User'),
                    'user_role' => $this->formatRole($row['user_role'] ?: 'system'),
                    'details' => $this->formatDetails($row['target_type'], $row['target_id'], $row['action_description']),
                    'status' => $this->determineStatus($row['action_type'], $row['action_description']),
                    'raw_timestamp' => $row['created_at'],
                    'action_description' => $row['action_description'], // Full description for backtracking
                    'action_type' => $row['action_type'], // Include action type for sync
                    'target_type' => $row['target_type'],
                    'target_id' => $row['target_id']
                ];
            }

            return $activities;

        } catch(Exception $e) {
            error_log("Recent activities error: " . $e->getMessage());
            return [];
        }
    }

    // Format time for display (actual date and time)
    private function formatTime($timestamp) {
        $date = new DateTime($timestamp);

        // Always show the actual date and time - no relative time
        return $date->format('M j, Y - g:i:s A');
    }

    // Format full timestamp for backtracking
    private function formatFullTimestamp($timestamp) {
        $date = new DateTime($timestamp);
        return $date->format('F j, Y - g:i:s A (D)'); // e.g., "September 24, 2025 - 4:30:15 PM (Tue)"
    }

    // Format user role for display
    private function formatRole($role) {
        $roleMap = [
            'owner' => 'Owner/Admin',
            'csr' => 'CSR Staff',
            'cleaner' => 'Cleaner',
            'guest_assistance' => 'Guest Assistance',
            'assistance' => 'Guest Assistance',
            'system' => 'System'
        ];

        return $roleMap[$role] ?? ucwords(str_replace('_', ' ', $role));
    }

    // Format action for display
    private function formatAction($actionType, $description) {
        $actionMap = [
            'login' => 'Staff Login',
            'logout' => 'Staff Logout',
            'booking_update' => 'Booking Update',
            'payment_verification' => 'Payment Verified',
            'user_management' => 'User Management',
            'cleaning_task' => 'Cleaning Task',
            'cleaning_completed' => 'Cleaned',
            'guest_assistance' => 'Guest Assistance',
            'inventory_update' => 'Inventory Update'
        ];

        $baseAction = $actionMap[$actionType] ?? ucwords(str_replace('_', ' ', $actionType));

        // Extract specific action from description if available
        if (strpos($description, 'approved') !== false) {
            return 'Booking Approved';
        } elseif (strpos($description, 'rejected') !== false) {
            return 'Booking Rejected';
        } elseif (strpos($description, 'verified') !== false) {
            return 'Payment Verified';
        } elseif (strpos($description, 'Completed CSR-assigned cleaning') !== false || strpos($description, 'Completed checkout cleaning') !== false) {
            return 'Cleaned';
        } elseif (strpos($description, 'completed') !== false) {
            return 'Task Completed';
        } elseif (strpos($description, 'created') !== false) {
            return 'Account Created';
        } elseif (strpos($description, 'updated') !== false) {
            return 'Record Updated';
        }

        return $baseAction;
    }

    // Format details for display
    private function formatDetails($targetType, $targetId, $description) {
        if ($targetType && $targetId) {
            switch ($targetType) {
                case 'booking':
                    return "Booking #" . $targetId;
                case 'payment':
                    return "Payment #" . $targetId;
                case 'user':
                    return "User ID " . $targetId;
                case 'task':
                    return "Task #" . $targetId;
                case 'ticket':
                    return "Ticket #" . $targetId;
                case 'inventory':
                    return "Item #" . $targetId;
                case 'haven':
                case 'assistance_entry':
                    // Extract details from description for these types
                    break;
                default:
                    return $targetId;
            }
        }

        // Extract meaningful details from description
        if (strpos($description, 'Haven') !== false) {
            preg_match('/Haven (\d+|[A-Z]+\d*)/i', $description, $matches);
            if ($matches) {
                return $matches[0];
            }
        }

        // Extract guest count for assistance entries
        if (strpos($description, 'guest(s) assisted') !== false) {
            preg_match('/(\d+)\s+guest\(s\)\s+assisted/', $description, $matches);
            if ($matches) {
                return $matches[1] . " guest(s) assisted";
            }
        }

        if (strpos($description, 'BK\d+') !== false) {
            preg_match('/BK\d+/', $description, $matches);
            if ($matches) {
                return $matches[0];
            }
        }

        // Return truncated description as fallback
        return substr($description, 0, 30) . (strlen($description) > 30 ? '...' : '');
    }

    // Determine status based on action type and description
    private function determineStatus($actionType, $description = '') {
        // Check description for rejected/approved keywords first
        if (stripos($description, 'rejected') !== false || stripos($description, 'reject') !== false) {
            return 'Rejected';
        }

        if (stripos($description, 'approved') !== false || stripos($description, 'approve') !== false) {
            return 'Approved';
        }

        // Default status map based on action type
        $statusMap = [
            'login' => 'Active',
            'logout' => 'Completed',
            'booking_update' => 'Pending',
            'payment_verification' => 'Verified',
            'user_management' => 'Completed',
            'cleaning_task' => 'Completed',
            'guest_assistance' => 'Resolved',
            'inventory_update' => 'Updated'
        ];

        return $statusMap[$actionType] ?? 'Completed';
    }

    // Extract user name from activity description
    private function extractUserFromDescription($description) {
        // For login/logout activities, extract the actual user name from description
        if (strpos($description, 'logged in') !== false) {
            // Pattern: "John Doe logged in" -> extract "John Doe"
            if (preg_match('/^(.+) logged in$/', $description, $matches)) {
                return trim($matches[1]);
            }
        }

        if (strpos($description, 'logged out') !== false) {
            // Pattern: "John Doe logged out" -> extract "John Doe"
            if (preg_match('/^(.+) logged out$/', $description, $matches)) {
                return trim($matches[1]);
            }
        }

        // For other activities, try to extract name from start of description
        // Pattern: "John Doe did something" -> extract "John Doe"
        if (preg_match('/^([A-Za-z\s\.]+?)\s+(created|completed|approved|verified|updated|processed)/', $description, $matches)) {
            return trim($matches[1]);
        }

        // Return null if we can't extract the name
        return null;
    }

    // Log new activity (called by other systems)
    public function logActivity($userId, $actionType, $description, $targetType = null, $targetId = null) {
        try {
            $query = "
                INSERT INTO activity_logs (user_id, action_type, action_description, target_type, target_id, created_at)
                VALUES (?, ?, ?, ?, ?, NOW())
            ";

            $this->db->execute($query, [$userId, $actionType, $description, $targetType, $targetId]);

            return ['success' => true, 'message' => 'Activity logged successfully'];

        } catch(Exception $e) {
            error_log("Log activity error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to log activity'];
        }
    }

    // Get activity statistics
    public function getActivityStats() {
        try {
            $stats = [];

            // Today's total activities
            $todayQuery = "
                SELECT COUNT(*) as count
                FROM activity_logs
                WHERE DATE(created_at) = CURDATE()
            ";
            $todayResult = $this->db->queryWithColumns($todayQuery);
            $stats['today_total'] = ($todayResult && isset($todayResult[0]['count'])) ? (int)$todayResult[0]['count'] : 0;

            // Activities by type today
            $typeQuery = "
                SELECT action_type, COUNT(*) as count
                FROM activity_logs
                WHERE DATE(created_at) = CURDATE()
                GROUP BY action_type
                ORDER BY count DESC
            ";
            $typeResult = $this->db->queryWithColumns($typeQuery);
            $stats['by_type'] = $typeResult ?: [];

            // Most active users today
            $userQuery = "
                SELECT u.full_name, u.role, COUNT(*) as count
                FROM activity_logs al
                LEFT JOIN users u ON al.user_id = u.id
                WHERE DATE(al.created_at) = CURDATE()
                GROUP BY al.user_id
                ORDER BY count DESC
                LIMIT 5
            ";
            $userResult = $this->db->queryWithColumns($userQuery);
            $stats['top_users'] = $userResult ?: [];

            return $stats;

        } catch(Exception $e) {
            error_log("Activity stats error: " . $e->getMessage());
            return [
                'today_total' => 0,
                'by_type' => [],
                'top_users' => []
            ];
        }
    }
}

// Handle API requests
try {
    $activities = new RecentActivities();
    $action = $_GET['action'] ?? 'recent';

    switch($action) {
        case 'recent':
            $limit = $_GET['limit'] ?? 20;

            // Prepare filters from GET parameters
            $filters = [];
            if (!empty($_GET['role'])) $filters['role'] = $_GET['role'];
            if (!empty($_GET['user_id'])) $filters['user_id'] = $_GET['user_id'];
            if (!empty($_GET['action_type'])) $filters['action_type'] = $_GET['action_type'];
            if (!empty($_GET['start_date'])) $filters['start_date'] = $_GET['start_date'];
            if (!empty($_GET['end_date'])) $filters['end_date'] = $_GET['end_date'];

            $result = [
                'success' => true,
                'data' => $activities->getRecentActivities((int)$limit, $filters)
            ];
            break;

        case 'stats':
            $result = [
                'success' => true,
                'data' => $activities->getActivityStats()
            ];
            break;

        case 'log':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? 0;
            $actionType = $data['action_type'] ?? '';
            $description = $data['description'] ?? '';
            $targetType = $data['target_type'] ?? null;
            $targetId = $data['target_id'] ?? null;

            if (!$userId || !$actionType || !$description) {
                $result = ['success' => false, 'message' => 'Missing required parameters'];
            } else {
                $result = $activities->logActivity($userId, $actionType, $description, $targetType, $targetId);
            }
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid action'];
            break;
    }

    echo json_encode($result);

} catch (Exception $e) {
    error_log("Recent Activities API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>