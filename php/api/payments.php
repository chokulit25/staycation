<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database.php';
require_once '../auth.php';

class PaymentsAPI {
    private $conn;
    private $auth;

    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
        $this->auth = new AuthHandler();
    }

    public function createPayment($data) {
        try {
            // Validate required fields
            $required = ['booking_id', 'payment_type', 'payment_method', 'amount'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Validate booking exists
            $bookingQuery = "SELECT id, user_id FROM bookings WHERE booking_id = ?";
            $bookingStmt = $this->conn->prepare($bookingQuery);
            $bookingStmt->execute([$data['booking_id']]);

            if ($bookingStmt->rowCount() === 0) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            $booking = $bookingStmt->fetch();

            // Handle file upload for payment proof
            $paymentProof = null;
            if (isset($_FILES['payment_proof']) && $_FILES['payment_proof']['error'] === UPLOAD_ERR_OK) {
                $uploadResult = $this->handleFileUpload($_FILES['payment_proof']);
                if ($uploadResult['success']) {
                    $paymentProof = $uploadResult['filename'];
                } else {
                    return $uploadResult;
                }
            }

            // Insert payment
            $query = "INSERT INTO payments (
                booking_id, user_id, payment_type, payment_method, amount,
                reference_number, payment_proof, notes, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')";

            $stmt = $this->conn->prepare($query);
            $result = $stmt->execute([
                $data['booking_id'],
                $booking['user_id'],
                $data['payment_type'],
                $data['payment_method'],
                $data['amount'],
                $data['reference_number'] ?? null,
                $paymentProof,
                $data['notes'] ?? null
            ]);

            if ($result) {
                $paymentId = $this->conn->lastInsertId();

                // Update booking payment status if needed
                $this->updateBookingPaymentStatus($data['booking_id']);

                return [
                    'success' => true,
                    'message' => 'Payment recorded successfully',
                    'payment_id' => $paymentId
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to record payment'];
            }

        } catch(Exception $e) {
            error_log("Create payment error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error occurred'];
        }
    }

    public function getPayments($filters = []) {
        try {
            $query = "SELECT p.*, b.guest_name, h.name as haven_name,
                            verifier.full_name as verified_by_name
                     FROM payments p
                     LEFT JOIN bookings b ON p.booking_id = b.booking_id
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users verifier ON p.verified_by = verifier.id
                     WHERE 1=1";
            $params = [];

            // Apply filters
            if (!empty($filters['booking_id'])) {
                $query .= " AND p.booking_id = ?";
                $params[] = $filters['booking_id'];
            }

            if (!empty($filters['status'])) {
                $query .= " AND p.status = ?";
                $params[] = $filters['status'];
            }

            if (!empty($filters['payment_type'])) {
                $query .= " AND p.payment_type = ?";
                $params[] = $filters['payment_type'];
            }

            if (!empty($filters['date_from'])) {
                $query .= " AND DATE(p.created_at) >= ?";
                $params[] = $filters['date_from'];
            }

            if (!empty($filters['date_to'])) {
                $query .= " AND DATE(p.created_at) <= ?";
                $params[] = $filters['date_to'];
            }

            $query .= " ORDER BY p.created_at DESC";

            $stmt = $this->conn->prepare($query);
            $stmt->execute($params);
            $payments = $stmt->fetchAll();

            return ['success' => true, 'payments' => $payments];

        } catch(Exception $e) {
            error_log("Get payments error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch payments'];
        }
    }

    public function verifyPayment($paymentId, $status, $userId, $notes = null) {
        try {
            $allowedStatuses = ['verified', 'rejected'];
            if (!in_array($status, $allowedStatuses)) {
                return ['success' => false, 'message' => 'Invalid verification status'];
            }

            $query = "UPDATE payments SET
                     status = ?, verified_by = ?, verified_at = CURRENT_TIMESTAMP, notes = ?
                     WHERE id = ?";

            $stmt = $this->conn->prepare($query);
            $result = $stmt->execute([$status, $userId, $notes, $paymentId]);

            if ($result && $stmt->rowCount() > 0) {
                // Get booking ID to update booking payment status
                $getBookingQuery = "SELECT booking_id FROM payments WHERE id = ?";
                $getBookingStmt = $this->conn->prepare($getBookingQuery);
                $getBookingStmt->execute([$paymentId]);
                $paymentData = $getBookingStmt->fetch();

                if ($paymentData) {
                    $this->updateBookingPaymentStatus($paymentData['booking_id']);
                }

                return ['success' => true, 'message' => 'Payment verification updated successfully'];
            } else {
                return ['success' => false, 'message' => 'Payment not found or no changes made'];
            }

        } catch(Exception $e) {
            error_log("Verify payment error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to verify payment'];
        }
    }

    public function getPaymentDetails($paymentId) {
        try {
            $query = "SELECT p.*, b.guest_name, b.guest_email, h.name as haven_name,
                            verifier.full_name as verified_by_name, u.full_name as user_name
                     FROM payments p
                     LEFT JOIN bookings b ON p.booking_id = b.booking_id
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users verifier ON p.verified_by = verifier.id
                     LEFT JOIN users u ON p.user_id = u.id
                     WHERE p.id = ?";

            $stmt = $this->conn->prepare($query);
            $stmt->execute([$paymentId]);

            if ($stmt->rowCount() === 0) {
                return ['success' => false, 'message' => 'Payment not found'];
            }

            $payment = $stmt->fetch();
            return ['success' => true, 'payment' => $payment];

        } catch(Exception $e) {
            error_log("Get payment details error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch payment details'];
        }
    }

    public function processDepositReturn($bookingId, $returnAmount, $userId, $notes = null) {
        try {
            // Validate booking and deposit
            $bookingQuery = "SELECT * FROM bookings WHERE booking_id = ? AND deposit_status = 'held'";
            $bookingStmt = $this->conn->prepare($bookingQuery);
            $bookingStmt->execute([$bookingId]);

            if ($bookingStmt->rowCount() === 0) {
                return ['success' => false, 'message' => 'Booking not found or deposit already processed'];
            }

            $booking = $bookingStmt->fetch();

            if ($returnAmount > $booking['security_deposit']) {
                return ['success' => false, 'message' => 'Return amount cannot exceed deposit amount'];
            }

            // Create refund payment record
            $paymentQuery = "INSERT INTO payments (
                booking_id, user_id, payment_type, payment_method, amount,
                status, verified_by, verified_at, notes
            ) VALUES (?, ?, 'refund', 'cash', ?, 'verified', ?, CURRENT_TIMESTAMP, ?)";

            $paymentStmt = $this->conn->prepare($paymentQuery);
            $paymentResult = $paymentStmt->execute([
                $bookingId,
                $booking['user_id'],
                $returnAmount,
                $userId,
                $notes
            ]);

            // Update booking deposit status
            $depositStatus = ($returnAmount == $booking['security_deposit']) ? 'returned' : 'returned';
            $updateBookingQuery = "UPDATE bookings SET deposit_status = ? WHERE booking_id = ?";
            $updateBookingStmt = $this->conn->prepare($updateBookingQuery);
            $updateBookingStmt->execute([$depositStatus, $bookingId]);

            if ($paymentResult) {
                return [
                    'success' => true,
                    'message' => 'Deposit return processed successfully',
                    'amount_returned' => $returnAmount
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to process deposit return'];
            }

        } catch(Exception $e) {
            error_log("Process deposit return error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to process deposit return'];
        }
    }

    private function updateBookingPaymentStatus($bookingId) {
        try {
            // Get booking details
            $bookingQuery = "SELECT total_amount, downpayment FROM bookings WHERE booking_id = ?";
            $bookingStmt = $this->conn->prepare($bookingQuery);
            $bookingStmt->execute([$bookingId]);
            $booking = $bookingStmt->fetch();

            // Calculate total verified payments
            $paymentsQuery = "SELECT SUM(amount) as total_paid FROM payments
                             WHERE booking_id = ? AND payment_type IN ('downpayment', 'balance')
                             AND status = 'verified'";
            $paymentsStmt = $this->conn->prepare($paymentsQuery);
            $paymentsStmt->execute([$bookingId]);
            $payments = $paymentsStmt->fetch();

            $totalPaid = $payments['total_paid'] ?? 0;
            $paymentStatus = 'pending';

            if ($totalPaid >= $booking['total_amount']) {
                $paymentStatus = 'paid';
            } elseif ($totalPaid >= $booking['downpayment']) {
                $paymentStatus = 'partial';
            }

            // Update booking payment status
            $updateQuery = "UPDATE bookings SET payment_status = ? WHERE booking_id = ?";
            $updateStmt = $this->conn->prepare($updateQuery);
            $updateStmt->execute([$paymentStatus, $bookingId]);

        } catch(Exception $e) {
            error_log("Update booking payment status error: " . $e->getMessage());
        }
    }

    private function handleFileUpload($file) {
        try {
            $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
            $maxSize = 10 * 1024 * 1024; // 10MB

            if (!in_array($file['type'], $allowedTypes)) {
                return ['success' => false, 'message' => 'Invalid file type. Only JPG, PNG, GIF, and PDF are allowed.'];
            }

            if ($file['size'] > $maxSize) {
                return ['success' => false, 'message' => 'File size too large. Maximum 10MB allowed.'];
            }

            $uploadDir = '../../uploads/payments/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }

            $fileExtension = pathinfo($file['name'], PATHINFO_EXTENSION);
            $fileName = 'payment_' . time() . '_' . rand(1000, 9999) . '.' . $fileExtension;
            $uploadPath = $uploadDir . $fileName;

            if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
                return ['success' => true, 'filename' => $fileName];
            } else {
                return ['success' => false, 'message' => 'Failed to upload file'];
            }

        } catch(Exception $e) {
            error_log("File upload error: " . $e->getMessage());
            return ['success' => false, 'message' => 'File upload failed'];
        }
    }
}

// Handle API requests
try {
    $paymentsAPI = new PaymentsAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    // Check authentication
    $authCheck = $paymentsAPI->auth->checkSession();
    if (!$authCheck['success']) {
        echo json_encode($authCheck);
        exit;
    }

    switch ($method . ':' . $action) {
        case 'POST:create':
            $data = $_POST; // Use $_POST for file uploads
            $result = $paymentsAPI->createPayment($data);
            echo json_encode($result);
            break;

        case 'GET:list':
            $filters = $_GET;
            unset($filters['action']);
            $result = $paymentsAPI->getPayments($filters);
            echo json_encode($result);
            break;

        case 'GET:details':
            $paymentId = $_GET['payment_id'] ?? '';
            if (empty($paymentId)) {
                echo json_encode(['success' => false, 'message' => 'Payment ID is required']);
                exit;
            }
            $result = $paymentsAPI->getPaymentDetails($paymentId);
            echo json_encode($result);
            break;

        case 'PUT:verify':
        case 'POST:verify':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $paymentId = $data['payment_id'] ?? '';
            $status = $data['status'] ?? '';
            $notes = $data['notes'] ?? null;
            $userId = $_SESSION['user_id'] ?? null;

            if (empty($paymentId) || empty($status)) {
                echo json_encode(['success' => false, 'message' => 'Payment ID and status are required']);
                exit;
            }

            $result = $paymentsAPI->verifyPayment($paymentId, $status, $userId, $notes);
            echo json_encode($result);
            break;

        case 'POST:deposit_return':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            $returnAmount = $data['return_amount'] ?? 0;
            $notes = $data['notes'] ?? null;
            $userId = $_SESSION['user_id'] ?? null;

            if (empty($bookingId) || empty($returnAmount)) {
                echo json_encode(['success' => false, 'message' => 'Booking ID and return amount are required']);
                exit;
            }

            $result = $paymentsAPI->processDepositReturn($bookingId, $returnAmount, $userId, $notes);
            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            break;
    }

} catch(Exception $e) {
    error_log("Payments API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>