<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class DeliverablesAPI {
    private $db;

    public function __construct() {
        $this->db = new Database();
    }

    // Create/Update deliverables for a booking
    public function setDeliverables($data) {
        try {
            $bookingId = $data['booking_id'];
            $items = $data['items']; // Array of deliverable items

            // Delete existing deliverables for this booking
            $deleteQuery = "DELETE FROM deliverables WHERE booking_id = ?";
            $this->db->execute($deleteQuery, [$bookingId]);

            // Insert new deliverables
            if (!empty($items)) {
                $insertQuery = "INSERT INTO deliverables (booking_id, item_name, item_price, quantity, status) VALUES (?, ?, ?, ?, 'pending')";

                foreach ($items as $item) {
                    $this->db->execute($insertQuery, [
                        $bookingId,
                        $item['name'],
                        $item['price'],
                        $item['quantity']
                    ]);
                }
            }

            return [
                'success' => true,
                'message' => 'Deliverables updated successfully'
            ];
        } catch (Exception $e) {
            error_log("Set deliverables error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to update deliverables: ' . $e->getMessage()
            ];
        }
    }

    // Get deliverables for today
    public function getTodayDeliverables() {
        try {
            $query = "SELECT
                        d.id,
                        d.booking_id,
                        d.item_name,
                        d.item_price,
                        d.quantity,
                        d.status,
                        b.haven_id,
                        h.name as haven_name,
                        b.guest_name,
                        b.check_in_date,
                        b.check_in_time,
                        b.check_out_date,
                        b.check_out_time
                      FROM deliverables d
                      INNER JOIN bookings b ON d.booking_id = b.booking_id
                      LEFT JOIN havens h ON b.haven_id = h.id
                      WHERE d.status = 'pending'
                      ORDER BY b.check_in_date, h.name, d.item_name";

            $deliverables = $this->db->queryWithColumns($query, []);

            // Group by booking
            $grouped = [];
            foreach ($deliverables as $item) {
                $bookingId = $item['booking_id'];
                if (!isset($grouped[$bookingId])) {
                    $grouped[$bookingId] = [
                        'booking_id' => $bookingId,
                        'haven_id' => $item['haven_id'],
                        'haven_name' => $item['haven_name'],
                        'guest_name' => $item['guest_name'],
                        'check_in_date' => $item['check_in_date'],
                        'check_in_time' => $item['check_in_time'],
                        'check_out_date' => $item['check_out_date'],
                        'check_out_time' => $item['check_out_time'],
                        'items' => []
                    ];
                }
                $grouped[$bookingId]['items'][] = [
                    'id' => $item['id'],
                    'name' => $item['item_name'],
                    'price' => $item['item_price'],
                    'quantity' => $item['quantity']
                ];
            }

            return [
                'success' => true,
                'data' => array_values($grouped)
            ];
        } catch (Exception $e) {
            error_log("Get deliverables error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve deliverables'
            ];
        }
    }

    // Get all deliverables for today (both pending and completed)
    public function getAllTodayDeliverables() {
        try {
            $query = "SELECT
                        d.id,
                        d.booking_id,
                        d.item_name,
                        d.item_price,
                        d.quantity,
                        d.status,
                        b.haven_id,
                        h.name as haven_name,
                        b.guest_name,
                        b.check_in_date,
                        b.check_in_time,
                        b.check_out_date,
                        b.check_out_time
                      FROM deliverables d
                      INNER JOIN bookings b ON d.booking_id = b.booking_id
                      LEFT JOIN havens h ON b.haven_id = h.id
                      ORDER BY d.status ASC, b.check_in_date, h.name, d.item_name";

            $deliverables = $this->db->queryWithColumns($query, []);

            // Group by booking
            $grouped = [];
            foreach ($deliverables as $item) {
                $bookingId = $item['booking_id'];
                if (!isset($grouped[$bookingId])) {
                    $grouped[$bookingId] = [
                        'booking_id' => $bookingId,
                        'haven_id' => $item['haven_id'],
                        'haven_name' => $item['haven_name'],
                        'guest_name' => $item['guest_name'],
                        'check_in_date' => $item['check_in_date'],
                        'check_in_time' => $item['check_in_time'],
                        'check_out_date' => $item['check_out_date'],
                        'check_out_time' => $item['check_out_time'],
                        'items' => []
                    ];
                }
                $grouped[$bookingId]['items'][] = [
                    'id' => $item['id'],
                    'name' => $item['item_name'],
                    'price' => $item['item_price'],
                    'quantity' => $item['quantity'],
                    'status' => $item['status']
                ];
            }

            return [
                'success' => true,
                'data' => array_values($grouped)
            ];
        } catch (Exception $e) {
            error_log("Get all deliverables error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve deliverables'
            ];
        }
    }

    // Get ALL deliverables (all dates, both pending and completed)
    public function getAllDeliverables() {
        try {
            $query = "SELECT
                        d.id,
                        d.booking_id,
                        d.item_name,
                        d.item_price,
                        d.quantity,
                        d.status,
                        b.haven_id,
                        h.name as haven_name,
                        b.guest_name,
                        b.check_in_date,
                        b.check_in_time,
                        b.check_out_date,
                        b.check_out_time
                      FROM deliverables d
                      INNER JOIN bookings b ON d.booking_id = b.booking_id
                      LEFT JOIN havens h ON b.haven_id = h.id
                      ORDER BY b.check_in_date DESC, d.status ASC, h.name, d.item_name";

            $deliverables = $this->db->queryWithColumns($query, []);

            // Group by booking
            $grouped = [];
            foreach ($deliverables as $item) {
                $bookingId = $item['booking_id'];
                if (!isset($grouped[$bookingId])) {
                    $grouped[$bookingId] = [
                        'booking_id' => $bookingId,
                        'haven_id' => $item['haven_id'],
                        'haven_name' => $item['haven_name'],
                        'guest_name' => $item['guest_name'],
                        'check_in_date' => $item['check_in_date'],
                        'check_in_time' => $item['check_in_time'],
                        'check_out_date' => $item['check_out_date'],
                        'check_out_time' => $item['check_out_time'],
                        'items' => []
                    ];
                }
                $grouped[$bookingId]['items'][] = [
                    'id' => $item['id'],
                    'name' => $item['item_name'],
                    'price' => $item['item_price'],
                    'quantity' => $item['quantity'],
                    'status' => $item['status']
                ];
            }

            return [
                'success' => true,
                'data' => array_values($grouped)
            ];
        } catch (Exception $e) {
            error_log("Get all deliverables error: " . $e->getMessage());
            return [
                'success' => false,
                'message' => 'Failed to retrieve deliverables'
            ];
        }
    }

    // Mark deliverable as completed
    public function completeDeliverable($id) {
        try {
            $query = "UPDATE deliverables SET status = 'completed', completed_at = NOW() WHERE id = ?";
            $this->db->execute($query, [$id]);

            return [
                'success' => true,
                'message' => 'Deliverable marked as completed'
            ];
        } catch (Exception $e) {
            return [
                'success' => false,
                'message' => 'Failed to update deliverable'
            ];
        }
    }
}

// Handle API requests
try {
    $api = new DeliverablesAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    if (empty($action) && $method === 'POST') {
        $jsonData = json_decode(file_get_contents('php://input'), true);
        $action = $jsonData['action'] ?? '';
    }

    $result = ['success' => false, 'message' => 'Invalid action'];

    switch ($method . ':' . $action) {
        case 'POST:set':
            $data = json_decode(file_get_contents('php://input'), true);
            $result = $api->setDeliverables($data);
            break;

        case 'GET:today':
            $result = $api->getTodayDeliverables();
            break;

        case 'GET:all_today':
            $result = $api->getAllTodayDeliverables();
            break;

        case 'GET:all':
            $result = $api->getAllDeliverables();
            break;

        case 'POST:complete':
            $data = json_decode(file_get_contents('php://input'), true);
            $result = $api->completeDeliverable($data['id']);
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid API endpoint'];
            break;
    }

    echo json_encode($result);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
?>
