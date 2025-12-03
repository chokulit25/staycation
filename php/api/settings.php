<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

class SettingsAPI {
    private $conn;

    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }

    public function getSettings($keys = null) {
        try {
            $query = "SELECT setting_key, setting_value, setting_type FROM system_settings";
            $params = [];

            if ($keys && is_array($keys)) {
                $placeholders = str_repeat('?,', count($keys) - 1) . '?';
                $query .= " WHERE setting_key IN ($placeholders)";
                $params = $keys;
            }

            $stmt = $this->conn->prepare($query);
            $stmt->execute($params);
            $results = $stmt->fetchAll();

            $settings = [];
            foreach ($results as $row) {
                $value = $row['setting_value'];

                // Convert based on type
                switch ($row['setting_type']) {
                    case 'json':
                        $value = json_decode($value, true);
                        break;
                    case 'number':
                        $value = is_numeric($value) ? (float)$value : $value;
                        break;
                    case 'boolean':
                        $value = filter_var($value, FILTER_VALIDATE_BOOLEAN);
                        break;
                }

                $settings[$row['setting_key']] = $value;
            }

            return ['success' => true, 'settings' => $settings];

        } catch(Exception $e) {
            error_log("Get settings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch settings'];
        }
    }

    public function updateSetting($key, $value, $type = 'string', $userId = null) {
        try {
            // Validate setting key
            $allowedKeys = [
                'payment_gcash_qr',
                'payment_bank_name',
                'payment_bank_account_name',
                'payment_bank_account_number',
                'payment_bank_branch',
                'terms_and_conditions',
                'cancellation_policy'
            ];

            if (!in_array($key, $allowedKeys)) {
                return ['success' => false, 'message' => 'Invalid setting key'];
            }

            // Convert value based on type
            $valueToStore = $value;
            if ($type === 'json') {
                $valueToStore = json_encode($value);
            } elseif ($type === 'boolean') {
                $valueToStore = $value ? '1' : '0';
            }

            $query = "INSERT INTO system_settings (setting_key, setting_value, setting_type, updated_by)
                     VALUES (?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                     setting_value = VALUES(setting_value),
                     setting_type = VALUES(setting_type),
                     updated_by = VALUES(updated_by),
                     updated_at = CURRENT_TIMESTAMP";

            $stmt = $this->conn->prepare($query);
            $result = $stmt->execute([$key, $valueToStore, $type, $userId]);

            if ($result) {
                return ['success' => true, 'message' => 'Setting updated successfully'];
            } else {
                return ['success' => false, 'message' => 'Failed to update setting'];
            }

        } catch(Exception $e) {
            error_log("Update setting error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update setting'];
        }
    }

    public function updateMultipleSettings($settings, $userId = null) {
        try {
            $this->conn->beginTransaction();

            $results = [];
            foreach ($settings as $key => $data) {
                $value = $data['value'] ?? $data;
                $type = $data['type'] ?? 'string';

                $result = $this->updateSetting($key, $value, $type, $userId);
                if (!$result['success']) {
                    $this->conn->rollback();
                    return $result;
                }
                $results[$key] = $result;
            }

            $this->conn->commit();
            return ['success' => true, 'message' => 'All settings updated successfully', 'results' => $results];

        } catch(Exception $e) {
            $this->conn->rollback();
            error_log("Update multiple settings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update settings'];
        }
    }

    public function getPaymentSettings() {
        $paymentKeys = [
            'payment_gcash_qr',
            'payment_bank_name',
            'payment_bank_account_name',
            'payment_bank_account_number',
            'payment_bank_branch'
        ];

        $result = $this->getSettings($paymentKeys);

        if ($result['success']) {
            // Format for frontend compatibility
            $formatted = [
                'gcashQRCode' => $result['settings']['payment_gcash_qr'] ?? '',
                'bankDetails' => [
                    'bankName' => $result['settings']['payment_bank_name'] ?? '',
                    'accountName' => $result['settings']['payment_bank_account_name'] ?? '',
                    'accountNumber' => $result['settings']['payment_bank_account_number'] ?? '',
                    'branch' => $result['settings']['payment_bank_branch'] ?? ''
                ]
            ];

            return ['success' => true, 'settings' => $formatted];
        }

        return $result;
    }

    public function updatePaymentSettings($data, $userId = null) {
        try {
            $settings = [];

            // Handle GCash QR Code
            if (isset($data['gcashQRCode'])) {
                $settings['payment_gcash_qr'] = [
                    'value' => $data['gcashQRCode'],
                    'type' => 'text'
                ];
            }

            // Handle bank details
            if (isset($data['bankDetails'])) {
                $bankDetails = $data['bankDetails'];

                if (isset($bankDetails['bankName'])) {
                    $settings['payment_bank_name'] = [
                        'value' => $bankDetails['bankName'],
                        'type' => 'string'
                    ];
                }

                if (isset($bankDetails['accountName'])) {
                    $settings['payment_bank_account_name'] = [
                        'value' => $bankDetails['accountName'],
                        'type' => 'string'
                    ];
                }

                if (isset($bankDetails['accountNumber'])) {
                    $settings['payment_bank_account_number'] = [
                        'value' => $bankDetails['accountNumber'],
                        'type' => 'string'
                    ];
                }

                if (isset($bankDetails['branch'])) {
                    $settings['payment_bank_branch'] = [
                        'value' => $bankDetails['branch'],
                        'type' => 'string'
                    ];
                }
            }

            if (empty($settings)) {
                return ['success' => false, 'message' => 'No valid settings provided'];
            }

            return $this->updateMultipleSettings($settings, $userId);

        } catch(Exception $e) {
            error_log("Update payment settings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update payment settings'];
        }
    }

    public function getPolicies() {
        $policyKeys = [
            'terms_and_conditions',
            'cancellation_policy'
        ];

        $result = $this->getSettings($policyKeys);

        if ($result['success']) {
            return [
                'success' => true,
                'policies' => [
                    'terms_and_conditions' => $result['settings']['terms_and_conditions'] ?? '',
                    'cancellation_policy' => $result['settings']['cancellation_policy'] ?? ''
                ]
            ];
        }

        return $result;
    }

    public function updatePolicies($data, $userId = null) {
        try {
            $settings = [];

            if (isset($data['terms_and_conditions'])) {
                $settings['terms_and_conditions'] = [
                    'value' => $data['terms_and_conditions'],
                    'type' => 'text'
                ];
            }

            if (isset($data['cancellation_policy'])) {
                $settings['cancellation_policy'] = [
                    'value' => $data['cancellation_policy'],
                    'type' => 'text'
                ];
            }

            if (empty($settings)) {
                return ['success' => false, 'message' => 'No valid policies provided'];
            }

            return $this->updateMultipleSettings($settings, $userId);

        } catch(Exception $e) {
            error_log("Update policies error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update policies'];
        }
    }
}

// Handle API requests
try {
    $settingsAPI = new SettingsAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    switch ($method . ':' . $action) {
        case 'GET:list':
        case 'GET:':
            $keys = isset($_GET['keys']) ? explode(',', $_GET['keys']) : null;
            $result = $settingsAPI->getSettings($keys);
            echo json_encode($result);
            break;

        case 'GET:payment':
            // Allow public access to payment settings (needed for booking page)
            $result = $settingsAPI->getPaymentSettings();
            echo json_encode($result);
            break;

        case 'POST:update':
        case 'PUT:update':
            // TODO: Add authentication check for updates later

            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $_SESSION['user_id'] ?? null;

            if (isset($data['key']) && isset($data['value'])) {
                // Single setting update
                $type = $data['type'] ?? 'string';
                $result = $settingsAPI->updateSetting($data['key'], $data['value'], $type, $userId);
            } elseif (isset($data['settings'])) {
                // Multiple settings update
                $result = $settingsAPI->updateMultipleSettings($data['settings'], $userId);
            } else {
                $result = ['success' => false, 'message' => 'Invalid request format'];
            }

            echo json_encode($result);
            break;

        case 'POST:payment':
        case 'PUT:payment':
            // TODO: Add authentication check for updates later
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $_SESSION['user_id'] ?? null;

            $result = $settingsAPI->updatePaymentSettings($data, $userId);
            echo json_encode($result);
            break;

        case 'GET:policies':
            $result = $settingsAPI->getPolicies();
            echo json_encode($result);
            break;

        case 'POST:policies':
        case 'PUT:policies':
            // TODO: Add authentication check for updates later
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $_SESSION['user_id'] ?? null;

            $result = $settingsAPI->updatePolicies($data, $userId);
            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            break;
    }

} catch(Exception $e) {
    error_log("Settings API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>