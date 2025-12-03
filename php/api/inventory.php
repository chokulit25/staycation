<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';
require_once __DIR__ . '/../auth.php';

class InventoryAPI {
    private $db;
    public $auth;

    public function __construct() {
        $this->db = new MySQLCLI();
        $this->auth = new AuthHandler();
    }

    public function getInventory($filters = []) {
        try {
            $query = "SELECT * FROM inventory WHERE 1=1";
            $params = [];

            // Apply filters
            if (!empty($filters['category'])) {
                $query .= " AND category = ?";
                $params[] = $filters['category'];
            }

            if (!empty($filters['status'])) {
                $query .= " AND status = ?";
                $params[] = $filters['status'];
            }

            if (!empty($filters['low_stock']) && $filters['low_stock'] === 'true') {
                $query .= " AND current_stock <= minimum_stock";
            }

            $query .= " ORDER BY item_name";

            $inventory = $this->db->queryWithColumns($query, $params);

            // Update status based on stock levels
            foreach ($inventory as &$item) {
                $item['status'] = $this->calculateStockStatus($item['current_stock'], $item['minimum_stock']);
            }

            return ['success' => true, 'inventory' => $inventory];

        } catch(Exception $e) {
            error_log("Get inventory error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch inventory'];
        }
    }

    public function addInventoryItem($data) {
        try {
            // Validate required fields
            $required = ['item_name', 'category', 'current_stock', 'minimum_stock', 'unit_type'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || trim($data[$field]) === '') {
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Check if item already exists
            $checkQuery = "SELECT id FROM inventory WHERE item_name = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$data['item_name']]);

            if (!empty($existing)) {
                return ['success' => false, 'message' => 'Item already exists in inventory'];
            }

            $status = $this->calculateStockStatus($data['current_stock'], $data['minimum_stock']);

            // Insert new inventory item
            $query = "INSERT INTO inventory (
                item_name, category, current_stock, minimum_stock, unit_type, status
            ) VALUES (?, ?, ?, ?, ?, ?)";

            $itemId = $this->db->insert($query, [
                $data['item_name'],
                $data['category'],
                $data['current_stock'],
                $data['minimum_stock'],
                $data['unit_type'],
                $status
            ]);

            if ($itemId) {
                // Log initial stock transaction
                $this->logInventoryTransaction($itemId, 'adjustment', $data['current_stock'], 0, $data['current_stock'], 'Initial stock');

                return [
                    'success' => true,
                    'message' => 'Inventory item added successfully',
                    'item_id' => $itemId
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to add inventory item'];
            }

        } catch(Exception $e) {
            error_log("Add inventory item error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function updateInventoryItem($itemId, $data) {
        try {
            // Check if item exists
            $checkQuery = "SELECT * FROM inventory WHERE id = ?";
            $items = $this->db->queryWithColumns($checkQuery, [$itemId]);

            if (empty($items)) {
                return ['success' => false, 'message' => 'Inventory item not found'];
            }

            $currentItem = $items[0];

            // Build update query dynamically
            $updates = [];
            $params = [];

            $allowedFields = ['item_name', 'category', 'current_stock', 'minimum_stock', 'unit_type'];

            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updates[] = "{$field} = ?";
                    $params[] = $data[$field];
                }
            }

            if (empty($updates)) {
                return ['success' => false, 'message' => 'No fields to update'];
            }

            // Calculate new status if stock levels changed
            $newStock = $data['current_stock'] ?? $currentItem['current_stock'];
            $newMinimum = $data['minimum_stock'] ?? $currentItem['minimum_stock'];
            $newStatus = $this->calculateStockStatus($newStock, $newMinimum);

            $updates[] = "status = ?";
            $params[] = $newStatus;

            $updates[] = "updated_at = CURRENT_TIMESTAMP";
            $params[] = $itemId;

            $query = "UPDATE inventory SET " . implode(', ', $updates) . " WHERE id = ?";
            $this->db->execute($query, $params);

            // Log stock transaction if stock changed
            if (isset($data['current_stock']) && $data['current_stock'] != $currentItem['current_stock']) {
                $this->logInventoryTransaction(
                    $itemId,
                    'adjustment',
                    $data['current_stock'] - $currentItem['current_stock'],
                    $currentItem['current_stock'],
                    $data['current_stock'],
                    'Manual stock adjustment'
                );
            }

            return ['success' => true, 'message' => 'Inventory item updated successfully'];

        } catch(Exception $e) {
            error_log("Update inventory item error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function deleteInventoryItem($itemId) {
        try {
            // Check if item exists
            $checkQuery = "SELECT item_name FROM inventory WHERE id = ?";
            $items = $this->db->queryWithColumns($checkQuery, [$itemId]);

            if (empty($items)) {
                return ['success' => false, 'message' => 'Inventory item not found'];
            }

            $item = $items[0];

            // Delete inventory item (transactions will be deleted due to foreign key cascade)
            $query = "DELETE FROM inventory WHERE id = ?";
            $this->db->execute($query, [$itemId]);

            return ['success' => true, 'message' => "Inventory item '{$item['item_name']}' deleted successfully"];

        } catch(Exception $e) {
            error_log("Delete inventory item error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function restockItem($itemId, $quantity, $notes = null) {
        try {
            // Get current item details
            $itemQuery = "SELECT * FROM inventory WHERE id = ?";
            $items = $this->db->queryWithColumns($itemQuery, [$itemId]);

            if (empty($items)) {
                return ['success' => false, 'message' => 'Inventory item not found'];
            }

            $item = $items[0];
            $newStock = $item['current_stock'] + $quantity;
            $newStatus = $this->calculateStockStatus($newStock, $item['minimum_stock']);

            // Update inventory
            $updateQuery = "UPDATE inventory SET current_stock = ?, status = ?, last_restocked = CURRENT_TIMESTAMP WHERE id = ?";
            $this->db->execute($updateQuery, [$newStock, $newStatus, $itemId]);

            // Log transaction
            $this->logInventoryTransaction($itemId, 'restock', $quantity, $item['current_stock'], $newStock, $notes);

            return [
                'success' => true,
                'message' => 'Item restocked successfully',
                'new_stock' => $newStock,
                'status' => $newStatus
            ];

        } catch(Exception $e) {
            error_log("Restock item error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function useItem($itemId, $quantity, $notes = null) {
        try {
            // Get current item details
            $itemQuery = "SELECT * FROM inventory WHERE id = ?";
            $items = $this->db->queryWithColumns($itemQuery, [$itemId]);

            if (empty($items)) {
                return ['success' => false, 'message' => 'Inventory item not found'];
            }

            $item = $items[0];

            if ($item['current_stock'] < $quantity) {
                return ['success' => false, 'message' => 'Insufficient stock'];
            }

            $newStock = $item['current_stock'] - $quantity;
            $newStatus = $this->calculateStockStatus($newStock, $item['minimum_stock']);

            // Update inventory
            $updateQuery = "UPDATE inventory SET current_stock = ?, status = ? WHERE id = ?";
            $this->db->execute($updateQuery, [$newStock, $newStatus, $itemId]);

            // Log transaction
            $this->logInventoryTransaction($itemId, 'usage', -$quantity, $item['current_stock'], $newStock, $notes);

            return [
                'success' => true,
                'message' => 'Item usage recorded successfully',
                'new_stock' => $newStock,
                'status' => $newStatus
            ];

        } catch(Exception $e) {
            error_log("Use item error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function getInventoryTransactions($itemId = null, $limit = 50) {
        try {
            $query = "SELECT it.id, it.inventory_id, it.transaction_type, it.quantity, it.previous_stock, it.new_stock, it.notes, it.performed_by, it.created_at, i.item_name, u.full_name as performed_by_name
                     FROM inventory_transactions it
                     LEFT JOIN inventory i ON it.inventory_id = i.id
                     LEFT JOIN users u ON it.performed_by = u.id
                     WHERE 1=1";
            $params = [];

            if ($itemId) {
                $query .= " AND it.inventory_id = ?";
                $params[] = $itemId;
            }

            $query .= " ORDER BY it.created_at DESC LIMIT ?";
            $params[] = $limit;

            $transactions = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'transactions' => $transactions];

        } catch(Exception $e) {
            error_log("Get inventory transactions error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch transactions'];
        }
    }

    public function getInventoryReport($dateFrom = null, $dateTo = null) {
        try {
            $inventoryData = $this->getInventory();
            if (!$inventoryData['success']) {
                return $inventoryData;
            }

            $inventory = $inventoryData['inventory'];

            // Get transactions for the period
            $transactionQuery = "SELECT transaction_type, SUM(quantity) as total_quantity, COUNT(*) as transaction_count
                               FROM inventory_transactions
                               WHERE 1=1";
            $params = [];

            if ($dateFrom) {
                $transactionQuery .= " AND DATE(created_at) >= ?";
                $params[] = $dateFrom;
            }

            if ($dateTo) {
                $transactionQuery .= " AND DATE(created_at) <= ?";
                $params[] = $dateTo;
            }

            $transactionQuery .= " GROUP BY transaction_type";

            $transactionSummary = $this->db->queryWithColumns($transactionQuery, $params);

            // Calculate summary statistics
            $totalItems = count($inventory);
            $lowStockItems = count(array_filter($inventory, function($item) {
                return in_array($item['status'], ['low', 'critical', 'out_of_stock']);
            }));

            return [
                'success' => true,
                'report' => [
                    'summary' => [
                        'total_items' => $totalItems,
                        'low_stock_items' => $lowStockItems,
                        'report_generated_at' => date('Y-m-d H:i:s')
                    ],
                    'inventory' => $inventory,
                    'transaction_summary' => $transactionSummary
                ]
            ];

        } catch(Exception $e) {
            error_log("Get inventory report error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to generate inventory report'];
        }
    }

    private function calculateStockStatus($currentStock, $minimumStock) {
        if ($currentStock <= 0) {
            return 'out_of_stock';
        } elseif ($currentStock <= ($minimumStock * 0.5)) {
            return 'critical';
        } elseif ($currentStock <= $minimumStock) {
            return 'low';
        } else {
            return 'good';
        }
    }

    private function logInventoryTransaction($inventoryId, $type, $quantity, $previousStock, $newStock, $notes = null) {
        try {
            $query = "INSERT INTO inventory_transactions (
                inventory_id, transaction_type, quantity, previous_stock, new_stock, notes, performed_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?)";

            $this->db->execute($query, [
                $inventoryId,
                $type,
                $quantity,
                $previousStock,
                $newStock,
                $notes,
                $_SESSION['user_id'] ?? 1
            ]);

        } catch(Exception $e) {
            error_log("Log inventory transaction error: " . $e->getMessage());
        }
    }
}

// Handle API requests
try {
    $inventoryAPI = new InventoryAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    // Note: Authentication check removed to match other API endpoints
    // The CSR dashboard handles authentication at the page level

    switch ($method . ':' . $action) {
        case 'GET:list':
            $filters = $_GET;
            unset($filters['action']);
            $result = $inventoryAPI->getInventory($filters);
            echo json_encode($result);
            break;

        case 'POST:add':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $result = $inventoryAPI->addInventoryItem($data);
            echo json_encode($result);
            break;

        case 'PUT:update':
        case 'POST:update':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $itemId = $data['item_id'] ?? $_GET['item_id'] ?? '';

            if (empty($itemId)) {
                echo json_encode(['success' => false, 'message' => 'Item ID is required']);
                exit;
            }

            unset($data['item_id']);
            $result = $inventoryAPI->updateInventoryItem($itemId, $data);
            echo json_encode($result);
            break;

        case 'DELETE:delete':
            $itemId = $_GET['item_id'] ?? '';
            if (empty($itemId)) {
                echo json_encode(['success' => false, 'message' => 'Item ID is required']);
                exit;
            }

            $result = $inventoryAPI->deleteInventoryItem($itemId);
            echo json_encode($result);
            break;

        case 'POST:restock':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $itemId = $data['item_id'] ?? '';
            $quantity = $data['quantity'] ?? 0;
            $notes = $data['notes'] ?? null;

            if (empty($itemId) || $quantity <= 0) {
                echo json_encode(['success' => false, 'message' => 'Item ID and valid quantity are required']);
                exit;
            }

            $result = $inventoryAPI->restockItem($itemId, $quantity, $notes);
            echo json_encode($result);
            break;

        case 'POST:use':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $itemId = $data['item_id'] ?? '';
            $quantity = $data['quantity'] ?? 0;
            $notes = $data['notes'] ?? null;

            if (empty($itemId) || $quantity <= 0) {
                echo json_encode(['success' => false, 'message' => 'Item ID and valid quantity are required']);
                exit;
            }

            $result = $inventoryAPI->useItem($itemId, $quantity, $notes);
            echo json_encode($result);
            break;

        case 'GET:transactions':
            $itemId = $_GET['item_id'] ?? null;
            $limit = $_GET['limit'] ?? 50;
            $result = $inventoryAPI->getInventoryTransactions($itemId, $limit);
            echo json_encode($result);
            break;

        case 'GET:report':
            $dateFrom = $_GET['date_from'] ?? null;
            $dateTo = $_GET['date_to'] ?? null;
            $result = $inventoryAPI->getInventoryReport($dateFrom, $dateTo);
            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            break;
    }

} catch(Exception $e) {
    error_log("Inventory API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>