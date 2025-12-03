<?php
// Start output buffering to prevent any warnings/notices from breaking JSON
ob_start();

session_start();

// Clean any output that might have been generated
ob_clean();

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class BookingsAPI {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    private function generateBookingId() {
        return 'BK' . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
    }

    public function createBooking($data) {
        try {
            // Debug: Log received data
            error_log("Booking API received data: " . json_encode($data));

            // Handle payment proof upload (optional)
            $paymentProofPath = null;
            if (isset($_FILES['paymentProof']) && $_FILES['paymentProof']['error'] === UPLOAD_ERR_OK) {
                $uploadDir = __DIR__ . '/../../uploads/payment_proofs/';

                // Create directory if it doesn't exist
                if (!is_dir($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }

                // Generate unique filename
                $fileExtension = pathinfo($_FILES['paymentProof']['name'], PATHINFO_EXTENSION);
                $fileName = 'payment_' . time() . '_' . uniqid() . '.' . $fileExtension;
                $targetPath = $uploadDir . $fileName;

                // Validate file type
                $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
                if (!in_array($_FILES['paymentProof']['type'], $allowedTypes)) {
                    return ['success' => false, 'message' => 'Invalid file type. Only JPG, PNG, and GIF are allowed.'];
                }

                // Validate file size (10MB max)
                if ($_FILES['paymentProof']['size'] > 10 * 1024 * 1024) {
                    return ['success' => false, 'message' => 'File size too large. Maximum 10MB allowed.'];
                }

                // Move uploaded file
                if (move_uploaded_file($_FILES['paymentProof']['tmp_name'], $targetPath)) {
                    $paymentProofPath = 'uploads/payment_proofs/' . $fileName;
                    error_log("Payment proof uploaded successfully: " . $paymentProofPath);
                } else {
                    error_log("Failed to move uploaded file");
                    return ['success' => false, 'message' => 'Failed to upload payment proof'];
                }
            } else {
                error_log("No payment proof uploaded - proceeding without it");
            }

            // Handle guest ID photo upload (optional)
            $guestIdPhotoPath = null;
            if (isset($_FILES['guest_id_photo']) && $_FILES['guest_id_photo']['error'] === UPLOAD_ERR_OK) {
                $uploadDir = __DIR__ . '/../../uploads/guest_ids/';

                // Create directory if it doesn't exist
                if (!is_dir($uploadDir)) {
                    mkdir($uploadDir, 0777, true);
                }

                // Generate unique filename
                $fileExtension = pathinfo($_FILES['guest_id_photo']['name'], PATHINFO_EXTENSION);
                $fileName = 'guest_id_' . time() . '_' . uniqid() . '.' . $fileExtension;
                $targetPath = $uploadDir . $fileName;

                // Validate file type
                $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
                if (!in_array($_FILES['guest_id_photo']['type'], $allowedTypes)) {
                    return ['success' => false, 'message' => 'Invalid file type for ID photo. Only JPG, PNG, and GIF are allowed.'];
                }

                // Validate file size (10MB max)
                if ($_FILES['guest_id_photo']['size'] > 10 * 1024 * 1024) {
                    return ['success' => false, 'message' => 'ID photo file size too large. Maximum 10MB allowed.'];
                }

                // Move uploaded file
                if (move_uploaded_file($_FILES['guest_id_photo']['tmp_name'], $targetPath)) {
                    $guestIdPhotoPath = 'uploads/guest_ids/' . $fileName;
                    error_log("Guest ID photo uploaded successfully: " . $guestIdPhotoPath);
                } else {
                    error_log("Failed to move uploaded guest ID photo");
                    return ['success' => false, 'message' => 'Failed to upload guest ID photo'];
                }
            } else {
                error_log("No guest ID photo uploaded - proceeding without it");
            }

            // Handle multiple guest ID uploads (guest_0_id, guest_1_id, etc.)
            $guestIdsData = [];
            $uploadDir = __DIR__ . '/../../uploads/guest_ids/';

            // Create directory if it doesn't exist
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            // Check for guest ID files
            foreach ($_FILES as $key => $file) {
                if (strpos($key, 'guest_') === 0 && strpos($key, '_id') !== false && $file['error'] === UPLOAD_ERR_OK) {
                    // Extract guest index from key (e.g., "guest_0_id" -> 0)
                    preg_match('/guest_(\d+)_id/', $key, $matches);
                    $guestIndex = isset($matches[1]) ? $matches[1] : null;

                    if ($guestIndex !== null) {
                        // Validate file type
                        $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
                        if (!in_array($file['type'], $allowedTypes)) {
                            continue; // Skip invalid files
                        }

                        // Validate file size (10MB max)
                        if ($file['size'] > 10 * 1024 * 1024) {
                            continue; // Skip files that are too large
                        }

                        // Generate unique filename
                        $fileExtension = pathinfo($file['name'], PATHINFO_EXTENSION);
                        $fileName = 'guest_' . $guestIndex . '_id_' . time() . '_' . uniqid() . '.' . $fileExtension;
                        $targetPath = $uploadDir . $fileName;

                        // Move uploaded file
                        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                            $guestIdsData[$guestIndex] = [
                                'path' => 'uploads/guest_ids/' . $fileName,
                                'uploaded_at' => date('Y-m-d H:i:s')
                            ];
                            error_log("Guest $guestIndex ID uploaded successfully: uploads/guest_ids/$fileName");
                        }
                    }
                }
            }

            // Convert guest IDs data to JSON
            $guestIdsJson = !empty($guestIdsData) ? json_encode($guestIdsData) : null;
            error_log("Guest IDs data: " . ($guestIdsJson ?: 'None'));

            // Validate required fields
            $required = ['haven', 'guestName', 'guestEmail', 'guestPhone', 'checkInDate', 'checkOutDate', 'duration_type', 'guest_count'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    error_log("Missing required field: {$field}");
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Map form field names to database field names
            $data['haven_id'] = $data['haven'];
            $data['guest_name'] = $data['guestName'];
            $data['guest_email'] = $data['guestEmail'];
            $data['guest_phone'] = $data['guestPhone'];
            $data['guest_facebook'] = $data['guestFacebook'] ?? null;
            $data['check_in_date'] = $data['checkInDate'];
            $data['check_out_date'] = $data['checkOutDate'];
            $data['special_requests'] = $data['specialRequests'] ?? null;

            // Generate unique booking ID
            do {
                $bookingId = $this->generateBookingId();
                $checkQuery = "SELECT id FROM bookings WHERE booking_id = ?";
                $existing = $this->db->queryWithColumns($checkQuery, [$bookingId]);
            } while (!empty($existing));

            // Get haven rates
            $havenQuery = "SELECT * FROM havens WHERE id = ?";
            $havenResult = $this->db->queryWithColumns($havenQuery, [$data['haven_id']]);

            if (empty($havenResult)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            $haven = $havenResult[0];

            // Calculate amounts
            $baseAmount = 0;
            $isWeekend = in_array(date('w', strtotime($data['check_in_date'])), [5, 6]); // Friday=5, Saturday=6

            switch ($data['duration_type']) {
                case '6h':
                    $baseAmount = $haven['weekday_rate_6h'];
                    break;
                case '10h':
                    $baseAmount = $haven['weekday_rate_10h'];
                    break;
                case '21h':
                    $baseAmount = $isWeekend ? $haven['weekend_rate_21h'] : $haven['weekday_rate_21h'];
                    break;
            }

            $extraGuestFee = max(0, $data['guest_count'] - 2) * 300; // Fee for guests beyond 2
            $securityDeposit = 1000;
            $totalAmount = $baseAmount + $extraGuestFee;
            $downpayment = 500;
            $remainingBalance = $totalAmount - $downpayment;

            // Use check-in and check-out times from form data
            $checkInTime = $data['check_in_time'] ?? '14:00';
            $checkOutTime = $data['check_out_time'] ?? '12:00';

            // Process add-ons if present
            $addOnsJson = null;
            error_log("Add-ons received: " . print_r($data['add_ons'] ?? 'NOT SET', true));
            if (isset($data['add_ons']) && !empty($data['add_ons'])) {
                // If add_ons is already a JSON string, use it; otherwise encode it
                if (is_string($data['add_ons'])) {
                    $addOnsJson = $data['add_ons'];
                    error_log("Add-ons (string): " . $addOnsJson);
                } else if (is_array($data['add_ons'])) {
                    $addOnsJson = json_encode($data['add_ons']);
                    error_log("Add-ons (array encoded): " . $addOnsJson);
                }
            } else {
                error_log("No add-ons data provided");
            }

            // Insert booking
            $query = "INSERT INTO bookings (
                booking_id, user_id, haven_id, guest_name, guest_email, guest_phone, guest_facebook,
                check_in_date, check_in_time, check_out_date, check_out_time,
                duration_type, guest_count, base_amount, extra_guest_fee,
                security_deposit, total_amount, downpayment, remaining_balance,
                special_requests, payment_proof, guest_id_photo, guest_ids, add_ons, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

            // Log what status we received
            error_log("Status from data: " . ($data['status'] ?? 'NOT SET'));
            $bookingStatus = $data['status'] ?? 'pending_verification';
            error_log("Using status: " . $bookingStatus);

            $result = $this->db->execute($query, [
                $bookingId,
                $_SESSION['user_id'] ?? 1, // Default to 1 if no session
                $data['haven_id'],
                $data['guest_name'],
                $data['guest_email'],
                $data['guest_phone'],
                $data['guest_facebook'] ?? null,
                $data['check_in_date'],
                $checkInTime,
                $data['check_out_date'],
                $checkOutTime,
                $data['duration_type'],
                $data['guest_count'],
                $baseAmount,
                $extraGuestFee,
                $securityDeposit,
                $totalAmount,
                $downpayment,
                $remainingBalance,
                $data['special_requests'] ?? null,
                $paymentProofPath,  // Use uploaded file path
                $guestIdPhotoPath,  // Use uploaded guest ID photo path
                $guestIdsJson,  // Use uploaded guest IDs JSON
                $addOnsJson,
                $bookingStatus
            ]);

            if ($result) {
                // Send confirmation email to guest
                try {
                    require_once __DIR__ . '/../config/phpmailer_simple.php';
                    $mailer = new SimplePHPMailer();

                    // Prepare booking data for email
                    $emailData = [
                        'booking_id' => $bookingId,
                        'guest_email' => $data['guest_email'],
                        'guest_name' => $data['guest_name'],
                        'haven_name' => $haven['name'] ?? 'N/A',
                        'check_in_date' => $data['check_in_date'],
                        'check_in_time' => $checkInTime,
                        'check_out_date' => $data['check_out_date'],
                        'check_out_time' => $checkOutTime,
                        'duration_type' => $data['duration_type'],
                        'guest_count' => $data['guest_count'],
                        'total_amount' => $totalAmount,
                        'downpayment' => $downpayment
                    ];

                    // LOG DIAGNOSTIC DATA
                    require_once __DIR__ . '/diagnostic_log.php';
                    logEmailData('BOOKING_PENDING', $emailData, 'pending');

                    // Send booking confirmation email
                    error_log("📧 Attempting to send booking confirmation email to: " . $emailData['guest_email']);
                    error_log("📧 Email data: " . json_encode($emailData));
                    $emailResult = $mailer->sendBookingConfirmationEmail($emailData);
                    error_log("📧 Email result: " . json_encode($emailResult));
                } catch (Exception $emailError) {
                    // Log email error but don't fail the booking
                    error_log("Failed to send booking confirmation email: " . $emailError->getMessage());
                }

                return [
                    'success' => true,
                    'message' => 'Booking created successfully',
                    'booking_id' => $bookingId,
                    'total_amount' => $totalAmount,
                    'downpayment' => $downpayment
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to create booking'];
            }

        } catch(Exception $e) {
            error_log("Create booking error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Server error: ' . $e->getMessage()];
        }
    }

    public function getBookings($filters = []) {
        try {
            $query = "SELECT
                        b.id,
                        b.booking_id,
                        b.user_id,
                        b.haven_id,
                        b.guest_name,
                        b.guest_email,
                        b.guest_phone,
                        b.guest_facebook,
                        b.check_in_date,
                        b.check_in_time,
                        b.check_out_date,
                        b.check_out_time,
                        b.duration_type,
                        b.guest_count,
                        b.base_amount,
                        b.extra_guest_fee,
                        b.security_deposit,
                        b.total_amount,
                        b.downpayment,
                        b.remaining_balance,
                        b.special_requests,
                        b.payment_proof,
                        b.status,
                        b.created_at,
                        b.updated_at,
                        h.name as haven_name,
                        h.tower,
                        u.full_name as guest_full_name
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users u ON b.user_id = u.id
                     WHERE 1=1";
            $params = [];

            // Apply filters
            if (!empty($filters['status'])) {
                $query .= " AND b.status = ?";
                $params[] = $filters['status'];
            }

            if (!empty($filters['haven_id'])) {
                $query .= " AND b.haven_id = ?";
                $params[] = $filters['haven_id'];
            }

            if (!empty($filters['date'])) {
                $query .= " AND b.check_in_date = ?";
                $params[] = $filters['date'];
            }

            if (!empty($filters['guest_name'])) {
                $query .= " AND b.guest_name LIKE ?";
                $params[] = '%' . $filters['guest_name'] . '%';
            }

            $query .= " ORDER BY b.created_at DESC";

            $bookings = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'bookings' => $bookings];

        } catch(Exception $e) {
            error_log("Get bookings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch bookings'];
        }
    }

    public function updateBookingStatus($bookingId, $status, $userId = null) {
        try {
            $allowedStatuses = ['pending', 'approved', 'rejected', 'checked_in', 'checked_out', 'cancelled'];
            if (!in_array($status, $allowedStatuses)) {
                return ['success' => false, 'message' => 'Invalid status'];
            }

            // Get booking details before updating for email
            $bookingDetails = $this->getBookingDetails($bookingId);
            if (!$bookingDetails['success']) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            $query = "UPDATE bookings SET status = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP WHERE booking_id = ?";
            $result = $this->db->execute($query, [$status, $userId, $bookingId]);

            if ($result) {
                // Send email notification for approved or rejected status
                if (in_array($status, ['approved', 'rejected'])) {
                    try {
                        require_once __DIR__ . '/../config/smtp_config.php';
                        $mailer = new SMTPMailer();

                        $booking = $bookingDetails['booking'];

                        // Prepare booking data for email
                        $emailData = [
                            'booking_id' => $booking['booking_id'],
                            'guest_email' => $booking['guest_email'],
                            'guest_name' => $booking['guest_name'],
                            'haven_name' => $booking['haven_name'] ?? 'N/A',
                            'check_in_date' => $booking['check_in_date'],
                            'check_in_time' => $booking['check_in_time'],
                            'check_out_date' => $booking['check_out_date'],
                            'check_out_time' => $booking['check_out_time'],
                            'total_amount' => $booking['total_amount']
                        ];

                        // Send status update email
                        $emailResult = $mailer->sendBookingStatusEmail($emailData, $status);
                        error_log("Booking status email sent for {$bookingId} (status: {$status}): " . json_encode($emailResult));
                    } catch (Exception $emailError) {
                        // Log email error but don't fail the status update
                        error_log("Failed to send booking status email: " . $emailError->getMessage());
                    }
                }

                return ['success' => true, 'message' => 'Booking status updated successfully'];
            } else {
                return ['success' => false, 'message' => 'Booking not found or no changes made'];
            }

        } catch(Exception $e) {
            error_log("Update booking status error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update booking status'];
        }
    }

    public function getBookingDetails($bookingId) {
        try {
            // List all fields explicitly (same as getBookings)
            $query = "SELECT
                        b.id,
                        b.booking_id,
                        b.user_id,
                        b.haven_id,
                        b.guest_name,
                        b.guest_email,
                        b.guest_phone,
                        b.guest_facebook,
                        b.check_in_date,
                        b.check_in_time,
                        b.check_out_date,
                        b.check_out_time,
                        b.duration_type,
                        b.guest_count,
                        b.base_amount,
                        b.extra_guest_fee,
                        b.security_deposit,
                        b.total_amount,
                        b.downpayment,
                        b.remaining_balance,
                        b.special_requests,
                        b.payment_proof,
                        b.guest_id_photo,
                        b.guest_ids,
                        b.add_ons,
                        b.status,
                        b.approved_by,
                        b.approved_at,
                        b.rejection_notes,
                        b.created_at,
                        b.updated_at,
                        h.name as haven_name,
                        h.tower,
                        h.floor,
                        u.full_name as guest_full_name,
                        approver.full_name as approved_by_name
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users u ON b.user_id = u.id
                     LEFT JOIN users approver ON b.approved_by = approver.id
                     WHERE b.booking_id = ?";

            $result = $this->db->queryWithColumns($query, [$bookingId]);

            if (empty($result)) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            $booking = $result[0];
            return ['success' => true, 'booking' => $booking];

        } catch(Exception $e) {
            error_log("Get booking details error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch booking details'];
        }
    }

    public function getAvailableHavens($checkInDate, $checkOutDate, $durationType) {
        try {
            // For now, let's simplify and just get all available havens
            // Later we can add booking conflict checking
            $query = "SELECT id, name, tower, floor, weekday_rate_6h, weekday_rate_10h, weekday_rate_21h, weekend_rate_21h, status FROM havens WHERE status = 'available' ORDER BY name";

            $havens = $this->db->queryWithColumns($query);

            return ['success' => true, 'havens' => $havens];

        } catch(Exception $e) {
            error_log("Get available havens error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch available havens'];
        }
    }

    public function getHavenBookingsForMonth($havenId, $month, $year) {
        try {
            // Get first and last day of the month
            $firstDay = sprintf('%04d-%02d-01', $year, $month);
            $lastDay = date('Y-m-t', strtotime($firstDay));

            // Query to get all bookings that overlap with the specified month
            $query = "SELECT
                        b.id,
                        b.booking_id,
                        b.guest_name,
                        b.check_in_date as check_in,
                        b.check_out_date as check_out,
                        b.check_in_time,
                        b.check_out_time,
                        b.duration_type,
                        b.status,
                        b.total_amount as total_price,
                        b.guest_phone,
                        b.guest_email
                     FROM bookings b
                     WHERE b.haven_id = ?
                     AND (
                         (b.check_in_date BETWEEN ? AND ?)
                         OR (b.check_out_date BETWEEN ? AND ?)
                         OR (b.check_in_date <= ? AND b.check_out_date >= ?)
                     )
                     ORDER BY b.check_in_date";

            $bookings = $this->db->queryWithColumns($query, [
                $havenId,
                $firstDay, $lastDay,  // check_in_date between
                $firstDay, $lastDay,  // check_out_date between
                $firstDay, $lastDay   // booking spans entire month
            ]);

            return ['success' => true, 'bookings' => $bookings];

        } catch(Exception $e) {
            error_log("Get haven bookings for month error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch haven bookings'];
        }
    }
}

// Handle API requests
try {
    $bookingsAPI = new BookingsAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    // Skip authentication for create action (public booking form)
    // Authentication can be added later for admin operations

    switch ($method . ':' . $action) {
        case 'POST:create':
            // Check if it's a file upload (multipart/form-data) or JSON
            $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
            if (strpos($contentType, 'multipart/form-data') !== false) {
                // File upload - use $_POST for data
                $data = $_POST;
            } else {
                // JSON request
                $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            }
            $result = $bookingsAPI->createBooking($data);
            echo json_encode($result);
            break;

        case 'GET:list':
            $filters = $_GET;
            unset($filters['action']);
            $result = $bookingsAPI->getBookings($filters);
            echo json_encode($result);
            break;

        case 'GET:details':
            $bookingId = $_GET['booking_id'] ?? '';
            if (empty($bookingId)) {
                echo json_encode(['success' => false, 'message' => 'Booking ID is required']);
                exit;
            }
            $result = $bookingsAPI->getBookingDetails($bookingId);
            echo json_encode($result);
            break;

        case 'PUT:status':
        case 'POST:status':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            $status = $data['status'] ?? '';
            $userId = $_SESSION['user_id'] ?? null;

            if (empty($bookingId) || empty($status)) {
                echo json_encode(['success' => false, 'message' => 'Booking ID and status are required']);
                exit;
            }

            $result = $bookingsAPI->updateBookingStatus($bookingId, $status, $userId);
            echo json_encode($result);
            break;

        case 'GET:available':
            $checkIn = $_GET['check_in'] ?? '';
            $checkOut = $_GET['check_out'] ?? '';
            $duration = $_GET['duration'] ?? '';

            if (empty($checkIn) || empty($checkOut)) {
                echo json_encode(['success' => false, 'message' => 'Check-in and check-out dates are required']);
                exit;
            }

            $result = $bookingsAPI->getAvailableHavens($checkIn, $checkOut, $duration);
            echo json_encode($result);
            break;

        case 'GET:haven_bookings':
            $havenId = $_GET['haven_id'] ?? '';
            $month = $_GET['month'] ?? '';
            $year = $_GET['year'] ?? '';

            if (empty($havenId) || empty($month) || empty($year)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID, month, and year are required']);
                exit;
            }

            $result = $bookingsAPI->getHavenBookingsForMonth($havenId, $month, $year);
            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            break;
    }

} catch(Exception $e) {
    error_log("Bookings API error: " . $e->getMessage());
    ob_clean(); // Clean any output before sending error
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}

// Flush the output buffer
ob_end_flush();
?>