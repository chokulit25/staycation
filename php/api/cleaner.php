<?php
// Suppress all PHP errors and warnings
error_reporting(0);
ini_set('display_errors', 0);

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

class CleanerAPI {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    public function getCleaningTasks($cleanerId = null) {
        try {
            // Auto-add needs_cleaning column to havens if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Auto-add cleaning_status column to bookings if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE bookings ADD COLUMN cleaning_status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending'", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Auto-add assigned_cleaner_id column to bookings if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE bookings ADD COLUMN assigned_cleaner_id INT NULL", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Get both booking-based tasks and haven-based tasks
            $tasks = [];

            // 1. Get bookings that need cleaning (checkout-based)
            // Filter by assigned_cleaner_id if cleanerId is provided
            $bookingQuery = "SELECT b.booking_id, b.guest_name, b.check_out_date, b.check_out_time,
                                  b.haven_id,
                                  COALESCE(b.cleaning_status, 'pending') as cleaning_status,
                                  b.assigned_cleaner_id,
                                  h.name as haven_name, h.tower, h.floor,
                                  COALESCE(h.color, '#F59E0B') as haven_color,
                                  'booking' as task_type
                           FROM bookings b
                           LEFT JOIN havens h ON b.haven_id = h.id
                           WHERE (b.cleaning_status IN ('pending', 'in_progress') OR b.cleaning_status IS NULL)
                           AND (b.check_out_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) OR b.assigned_cleaner_id IS NOT NULL)";

            // Add cleaner filter if cleanerId is provided
            $params = [];
            if ($cleanerId) {
                $bookingQuery .= " AND b.assigned_cleaner_id = ?";
                $params[] = intval($cleanerId);
            }

            $bookingQuery .= " ORDER BY b.check_out_date ASC";

            error_log("🔍 Booking Query: " . $bookingQuery);
            error_log("🔍 Params: " . json_encode($params));
            $bookingTasks = $this->db->queryWithColumns($bookingQuery, $params);
            error_log("🔍 Booking Tasks Found: " . count($bookingTasks));
            error_log("🔍 Booking Tasks Data: " . json_encode($bookingTasks));

            // 2. Get havens marked for cleaning (CSR-initiated)
            $havenQuery = "SELECT h.id as haven_id, h.name as haven_name, h.tower, h.floor,
                                 h.color as haven_color, h.needs_cleaning,
                                 'haven' as task_type,
                                 NULL as booking_id, NULL as guest_name,
                                 NULL as check_out_date, NULL as check_out_time,
                                 NULL as cleaning_status, NULL as assigned_cleaner_id
                          FROM havens h
                          WHERE h.needs_cleaning = 1
                          AND h.status != 'deleted'
                          ORDER BY h.tower, h.floor, h.name";

            $havenTasks = $this->db->queryWithColumns($havenQuery);

            // Merge both types of tasks
            $tasks = array_merge($bookingTasks, $havenTasks);

            return [
                'success' => true,
                'tasks' => $tasks,
                'debug' => [
                    'booking_tasks_count' => count($bookingTasks),
                    'haven_tasks_count' => count($havenTasks),
                    'total_tasks' => count($tasks),
                    'cleaner_id_filter' => $cleanerId,
                    'booking_query' => $bookingQuery,
                    'query_params' => $params,
                    'booking_tasks_raw' => $bookingTasks,
                    'haven_tasks_raw' => $havenTasks
                ]
            ];

        } catch(Exception $e) {
            error_log("Get cleaning tasks error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to fetch cleaning tasks',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ];
        }
    }

    public function getAllHavens() {
        try {
            $query = "SELECT id, name, tower, floor, view_type, color, status
                     FROM havens
                     WHERE status != 'deleted'
                     ORDER BY tower, floor, name";

            $havens = $this->db->queryWithColumns($query);

            return ['success' => true, 'havens' => $havens];

        } catch(Exception $e) {
            error_log("Get all havens error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch havens'];
        }
    }

    public function getCompletedTasks($cleanerId = null, $filters = []) {
        try {
            // Auto-add cleaning_status column to bookings if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE bookings ADD COLUMN cleaning_status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending'", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Create cleaning_history table if it doesn't exist
            try {
                $this->db->execute("CREATE TABLE IF NOT EXISTS cleaning_history (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    task_type ENUM('booking', 'haven') NOT NULL,
                    task_id VARCHAR(50) NOT NULL,
                    haven_id INT NOT NULL,
                    haven_name VARCHAR(255),
                    tower VARCHAR(50),
                    floor VARCHAR(50),
                    haven_color VARCHAR(50),
                    guest_name VARCHAR(255),
                    check_out_date DATE,
                    check_out_time TIME,
                    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    cleaner_id INT,
                    assigned_by_csr_id INT,
                    INDEX idx_completed_at (completed_at),
                    INDEX idx_task (task_type, task_id),
                    INDEX idx_cleaner (cleaner_id)
                )", []);
            } catch (Exception $e) {
                // Table already exists, might need to add columns
            }

            // Add missing columns to cleaning_history if they don't exist
            try {
                $this->db->execute("ALTER TABLE cleaning_history ADD COLUMN check_out_date DATE", []);
            } catch (Exception $e) {
                // Column already exists
            }
            try {
                $this->db->execute("ALTER TABLE cleaning_history ADD COLUMN check_out_time TIME", []);
            } catch (Exception $e) {
                // Column already exists
            }
            try {
                $this->db->execute("ALTER TABLE cleaning_history ADD COLUMN assigned_by_csr_id INT", []);
            } catch (Exception $e) {
                // Column already exists
            }

            // Get completed tasks from cleaning_history - filter by cleaner_id if provided
            $query = "SELECT ch.task_type, ch.task_id, ch.haven_id, ch.haven_name, ch.tower, ch.floor,
                           ch.haven_color, ch.guest_name, ch.check_out_date, ch.check_out_time,
                           ch.completed_at, ch.cleaner_id, ch.assigned_by_csr_id,
                           u.full_name as cleaner_name,
                           csr.full_name as assigned_by_csr_name
                     FROM cleaning_history ch
                     LEFT JOIN users u ON ch.cleaner_id = u.id
                     LEFT JOIN users csr ON ch.assigned_by_csr_id = csr.id AND csr.role = 'csr'
                     WHERE ch.completed_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                     AND ch.cleaner_id IS NOT NULL";

            $params = [];
            if ($cleanerId) {
                $query .= " AND ch.cleaner_id = ?";
                $params[] = $cleanerId;
            }

            // Apply filters
            if (!empty($filters['date'])) {
                $query .= " AND DATE(ch.completed_at) = ?";
                $params[] = $filters['date'];
            }

            if (!empty($filters['haven'])) {
                $query .= " AND ch.haven_name = ?";
                $params[] = $filters['haven'];
            }

            $query .= " ORDER BY ch.completed_at DESC";

            $tasks = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'tasks' => $tasks];

        } catch(Exception $e) {
            error_log("Get completed tasks error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch completed tasks'];
        }
    }

    public function markAsCompleted($taskId, $taskType, $cleanerId = null) {
        try {
            // Get task details before marking as complete
            $havenData = null;
            $guestName = null;
            $checkOutDate = null;
            $checkOutTime = null;

            if ($taskType === 'booking') {
                // Get booking and haven info including CSR who assigned it
                $bookingQuery = "SELECT b.booking_id, b.guest_name, b.haven_id, b.check_out_date, b.check_out_time,
                                      b.assigned_by_csr_id,
                                      h.name as haven_name, h.tower, h.floor, h.color as haven_color
                               FROM bookings b
                               LEFT JOIN havens h ON b.haven_id = h.id
                               WHERE b.booking_id = ?";
                $bookingData = $this->db->queryWithColumns($bookingQuery, [$taskId]);

                if (!empty($bookingData)) {
                    $havenData = $bookingData[0];
                    $guestName = $havenData['guest_name'] ?? null;
                    $checkOutDate = $havenData['check_out_date'] ?? null;
                    $checkOutTime = $havenData['check_out_time'] ?? null;
                }

                // Update booking cleaning status
                $query = "UPDATE bookings SET cleaning_status = 'completed', updated_at = NOW() WHERE booking_id = ?";
                $this->db->execute($query, [$taskId]);

            } else if ($taskType === 'haven') {
                // Get haven info including who assigned it
                $havenQuery = "SELECT h.id as haven_id, h.name as haven_name, h.tower, h.floor,
                                    h.color as haven_color, h.assigned_by_csr_id,
                                    u.full_name as assigned_by_csr_name
                             FROM havens h
                             LEFT JOIN users u ON h.assigned_by_csr_id = u.id
                             WHERE h.id = ?";
                $havenDataResult = $this->db->queryWithColumns($havenQuery, [$taskId]);

                if (!empty($havenDataResult)) {
                    $havenData = $havenDataResult[0];
                    error_log("🔍 Haven data when completing: " . json_encode($havenData));
                    error_log("🔍 CSR ID from haven: " . ($havenData['assigned_by_csr_id'] ?? 'NULL'));
                }

                // Update haven needs_cleaning status
                $query = "UPDATE havens SET needs_cleaning = 0, updated_at = NOW() WHERE id = ?";
                $this->db->execute($query, [$taskId]);
            }

            // Insert into cleaning_history
            if ($havenData) {
                // Add assigned_by_csr_id column to cleaning_history if it doesn't exist
                try {
                    $this->db->execute("ALTER TABLE cleaning_history ADD COLUMN assigned_by_csr_id INT NULL", []);
                } catch (Exception $e) {
                    // Column already exists, ignore error
                }

                $insertQuery = "INSERT INTO cleaning_history
                              (task_type, task_id, haven_id, haven_name, tower, floor, haven_color, guest_name, check_out_date, check_out_time, cleaner_id, assigned_by_csr_id)
                              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

                $this->db->execute($insertQuery, [
                    $taskType,
                    $taskId,
                    $havenData['haven_id'] ?? null,
                    $havenData['haven_name'] ?? null,
                    $havenData['tower'] ?? null,
                    $havenData['floor'] ?? null,
                    $havenData['haven_color'] ?? null,
                    $guestName,
                    $checkOutDate,
                    $checkOutTime,
                    $cleanerId,
                    $havenData['assigned_by_csr_id'] ?? null
                ]);

                // Log activity
                if ($cleanerId) {
                    $activityDescription = $taskType === 'haven'
                        ? "Completed CSR-assigned cleaning for {$havenData['haven_name']} (Tower {$havenData['tower']}, Floor {$havenData['floor']})"
                        : "Completed checkout cleaning for {$havenData['haven_name']} (Guest: {$guestName})";

                    $activityQuery = "INSERT INTO activity_logs (user_id, action_type, action_description, target_type, target_id, created_at)
                                     VALUES (?, ?, ?, ?, ?, NOW())";

                    $this->db->execute($activityQuery, [
                        $cleanerId,
                        'cleaning_completed',
                        $activityDescription,
                        $taskType === 'haven' ? 'haven' : 'booking',
                        $taskId
                    ]);
                }
            }

            return ['success' => true, 'message' => 'Task marked as completed'];

        } catch(Exception $e) {
            error_log("Mark as completed error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to mark task as completed'];
        }
    }
}

// Handle API requests
try {
    $cleanerAPI = new CleanerAPI();
    $method = $_SERVER['REQUEST_METHOD'];

    $action = $_GET['action'] ?? $_POST['action'] ?? '';
    if (empty($action) && $method === 'POST') {
        $jsonData = json_decode(file_get_contents('php://input'), true);
        $action = $jsonData['action'] ?? '';
    }

    switch ($method . ':' . $action) {
        case 'GET:get_cleaning_tasks':
            $cleanerId = $_GET['cleaner_id'] ?? null;
            $result = $cleanerAPI->getCleaningTasks($cleanerId);
            break;

        case 'GET:get_completed_tasks':
            $cleanerId = $_GET['cleaner_id'] ?? null;
            $filters = [
                'date' => $_GET['date'] ?? null,
                'haven' => $_GET['haven'] ?? null
            ];
            error_log("Get completed tasks - cleaner_id from request: " . ($cleanerId ?? 'NULL'));
            $result = $cleanerAPI->getCompletedTasks($cleanerId, $filters);
            $result['debug_cleaner_id'] = $cleanerId; // Add debug info
            break;

        case 'GET:get_all_havens':
            $result = $cleanerAPI->getAllHavens();
            break;

        case 'POST:mark_completed':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $taskId = $data['task_id'] ?? '';
            $taskType = $data['task_type'] ?? 'booking';
            $cleanerId = $data['cleaner_id'] ?? null;

            if (empty($taskId)) {
                $result = ['success' => false, 'message' => 'Task ID is required'];
            } else {
                $result = $cleanerAPI->markAsCompleted($taskId, $taskType, $cleanerId);
            }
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
    @error_log("Cleaner API error: " . $e->getMessage());
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
    exit();
}
?>
