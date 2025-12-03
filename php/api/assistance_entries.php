<?php
// Clean any output before this point
if (ob_get_level()) ob_end_clean();
ob_start();

session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class AssistanceEntryAPI {
    private $db;

    public function __construct() {
        $this->db = new Database();
    }

    // Create new assistance entry
    public function createEntry($data) {
        try {
            // Generate unique entry ID
            $entryId = 'AE' . date('Ymd') . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);

            // Get current user ID from session
            $userId = $_SESSION['user_id'] ?? 0;

            $query = "INSERT INTO assistance_entries
                      (entry_id, user_id, start_time, end_time, total_hours, guest_events, notes, entry_date, status)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')";

            $params = [
                $entryId,
                $userId,
                $data['start_time'],
                $data['end_time'],
                $data['total_hours'] ?? null,
                $data['guest_events'],
                $data['notes'] ?? null,
                $data['entry_date'] ?? date('Y-m-d')
            ];

            $this->db->execute($query, $params);

            // Log activity
            if ($userId) {
                $guestEvents = $data['guest_events'] ?? 0;
                $totalHours = $data['total_hours'] ?? 0;
                $activityDescription = "Completed guest assistance - {$guestEvents} guest(s) assisted ({$totalHours} hours)";

                $activityQuery = "INSERT INTO activity_logs (user_id, action_type, action_description, target_type, target_id, created_at)
                                 VALUES (?, ?, ?, ?, ?, NOW())";

                $this->db->execute($activityQuery, [
                    $userId,
                    'guest_assistance',
                    $activityDescription,
                    'assistance_entry',
                    $entryId
                ]);
            }

            return [
                'success' => true,
                'message' => 'Assistance entry recorded successfully',
                'entry_id' => $entryId
            ];
        } catch (Exception $e) {
            error_log("Create assistance entry error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to record assistance entry: ' . $e->getMessage()
            ];
        }
    }

    // Get all assistance entries
    public function getEntries($filters = []) {
        try {
            $query = "SELECT ae.id, ae.entry_id, ae.user_id, ae.start_time, ae.end_time,
                             ae.total_hours, ae.guest_events, ae.notes, ae.entry_date,
                             ae.status, ae.created_at, ae.updated_at,
                             u.full_name as staff_name, u.role as staff_role
                      FROM assistance_entries ae
                      LEFT JOIN users u ON ae.user_id = u.id
                      WHERE 1=1";
            $params = [];

            if (!empty($filters['date'])) {
                $query .= " AND ae.entry_date = ?";
                $params[] = $filters['date'];
            }

            if (!empty($filters['user_id'])) {
                $query .= " AND ae.user_id = ?";
                $params[] = $filters['user_id'];
            }

            $query .= " ORDER BY ae.entry_date DESC, ae.start_time DESC LIMIT 100";

            $entries = $this->db->queryWithColumns($query, $params);

            return [
                'success' => true,
                'data' => $entries
            ];
        } catch (Exception $e) {
            error_log("Get assistance entries error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve assistance entries'
            ];
        }
    }

    // Get today's entries
    public function getTodayEntries() {
        return $this->getEntries(['date' => date('Y-m-d')]);
    }
}

// Handle API requests
try {
    $api = new AssistanceEntryAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    // Get action from JSON body if not in URL
    if (empty($action) && $method === 'POST') {
        $jsonData = json_decode(file_get_contents('php://input'), true);
        $action = $jsonData['action'] ?? '';
    }

    $result = ['success' => false, 'message' => 'Invalid action'];

    switch ($method . ':' . $action) {
        case 'POST:create':
            $data = json_decode(file_get_contents('php://input'), true);
            $result = $api->createEntry($data);
            break;

        case 'GET:list':
            $filters = [];
            if (!empty($_GET['date'])) $filters['date'] = $_GET['date'];
            if (!empty($_GET['user_id'])) $filters['user_id'] = $_GET['user_id'];
            $result = $api->getEntries($filters);
            break;

        case 'GET:today':
            $result = $api->getTodayEntries();
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid API endpoint'];
            break;
    }

    // Clean output buffer and send only JSON
    ob_end_clean();
    echo json_encode($result);

} catch (Exception $e) {
    ob_end_clean();
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
?>
