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

class PaymentCollectionAPI {
    private $db;

    public function __construct() {
        $this->db = new Database();
    }

    // Create new payment collection
    public function createCollection($data) {
        try {
            // Generate unique collection ID
            $collectionId = 'PC' . date('Ymd') . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);

            // Get current user ID from session
            $userId = $_SESSION['user_id'] ?? 0;

            $query = "INSERT INTO payment_collections
                      (collection_id, booking_id, guest_name, amount, payment_mode, payment_time, payment_date, photo_path, notes, collected_by, status)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')";

            $params = [
                $collectionId,
                $data['booking_id'] ?? null,
                $data['guest_name'],
                $data['amount'],
                $data['payment_mode'],
                $data['payment_time'],
                $data['payment_date'] ?? date('Y-m-d'),
                $data['photo_path'] ?? null,
                $data['notes'] ?? null,
                $userId
            ];

            $this->db->execute($query, $params);

            return [
                'success' => true,
                'message' => 'Payment collection recorded successfully',
                'collection_id' => $collectionId
            ];
        } catch (Exception $e) {
            error_log("Create payment collection error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to record payment collection: ' . $e->getMessage()
            ];
        }
    }

    // Get all payment collections
    public function getCollections($filters = []) {
        try {
            $query = "SELECT pc.id, pc.collection_id, pc.booking_id, pc.guest_name, pc.amount,
                             pc.payment_mode, pc.payment_time, pc.payment_date, pc.photo_path,
                             pc.notes, pc.collected_by, pc.status, pc.created_at, pc.updated_at,
                             u.full_name as collector_name, u.role as collector_role
                      FROM payment_collections pc
                      LEFT JOIN users u ON pc.collected_by = u.id
                      WHERE 1=1";
            $params = [];

            if (!empty($filters['date'])) {
                $query .= " AND pc.payment_date = ?";
                $params[] = $filters['date'];
            }

            if (!empty($filters['status'])) {
                $query .= " AND pc.status = ?";
                $params[] = $filters['status'];
            }

            if (!empty($filters['collector_id'])) {
                $query .= " AND pc.collected_by = ?";
                $params[] = $filters['collector_id'];
            }

            $query .= " ORDER BY pc.payment_date DESC, pc.payment_time DESC LIMIT 100";

            $collections = $this->db->queryWithColumns($query, $params);

            return [
                'success' => true,
                'data' => $collections
            ];
        } catch (Exception $e) {
            error_log("Get payment collections error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve payment collections'
            ];
        }
    }

    // Get today's payment collections
    public function getTodayCollections() {
        return $this->getCollections(['date' => date('Y-m-d')]);
    }

    // Get payment collection stats
    public function getStats($date = null) {
        try {
            $dateFilter = $date ?? date('Y-m-d');

            $query = "SELECT
                        COUNT(*) as total_collections,
                        SUM(amount) as total_amount,
                        COUNT(CASE WHEN payment_mode = 'Cash' THEN 1 END) as cash_count,
                        SUM(CASE WHEN payment_mode = 'Cash' THEN amount ELSE 0 END) as cash_amount,
                        COUNT(CASE WHEN payment_mode = 'GCash' THEN 1 END) as gcash_count,
                        SUM(CASE WHEN payment_mode = 'GCash' THEN amount ELSE 0 END) as gcash_amount
                      FROM payment_collections
                      WHERE payment_date = ?";

            $stats = $this->db->queryWithColumns($query, [$dateFilter]);

            return [
                'success' => true,
                'data' => $stats[0] ?? []
            ];
        } catch (Exception $e) {
            error_log("Get payment stats error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve payment stats'
            ];
        }
    }

    // Update payment collection status
    public function updateStatus($collectionId, $status) {
        try {
            $query = "UPDATE payment_collections SET status = ? WHERE collection_id = ?";
            $this->db->execute($query, [$status, $collectionId]);

            return [
                'success' => true,
                'message' => 'Payment collection status updated successfully'
            ];
        } catch (Exception $e) {
            error_log("Update collection status error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to update status'
            ];
        }
    }
}

// Handle API requests
try {
    $api = new PaymentCollectionAPI();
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
            $result = $api->createCollection($data);
            break;

        case 'GET:list':
            $filters = [];
            if (!empty($_GET['date'])) $filters['date'] = $_GET['date'];
            if (!empty($_GET['status'])) $filters['status'] = $_GET['status'];
            if (!empty($_GET['collector_id'])) $filters['collector_id'] = $_GET['collector_id'];
            $result = $api->getCollections($filters);
            break;

        case 'GET:today':
            $result = $api->getTodayCollections();
            break;

        case 'GET:stats':
            $date = $_GET['date'] ?? null;
            $result = $api->getStats($date);
            break;

        case 'POST:update_status':
            $data = json_decode(file_get_contents('php://input'), true);
            $result = $api->updateStatus($data['collection_id'], $data['status']);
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
