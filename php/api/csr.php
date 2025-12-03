<?php
// Suppress all PHP errors and warnings to prevent HTML output
error_reporting(0);
ini_set('display_errors', 0);
ini_set('log_errors', 0);

// Clean output buffer to prevent any stray output
while (ob_get_level()) {
    ob_end_clean();
}
ob_start();

if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}

// Clear any previous output and set clean headers
ob_clean();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config/database_mysql.php';

class CSRAPI {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    public function getDashboardStats() {
        try {
            $today = date('Y-m-d');

            // Today's check-ins
            $checkinQuery = "SELECT COUNT(*) as count FROM bookings
                           WHERE check_in_date = ? AND status = 'approved'";
            $checkins = $this->db->queryWithColumns($checkinQuery, [$today]);
            $todayCheckins = $checkins[0]['count'] ?? 0;

            // Today's check-outs
            $checkoutQuery = "SELECT COUNT(*) as count FROM bookings
                            WHERE check_out_date = ? AND status IN ('approved', 'checked_in')";
            $checkouts = $this->db->queryWithColumns($checkoutQuery, [$today]);
            $todayCheckouts = $checkouts[0]['count'] ?? 0;

            // Pending payments
            $paymentsQuery = "SELECT COUNT(*) as count FROM payments WHERE status = 'pending'";
            $payments = $this->db->queryWithColumns($paymentsQuery);
            $pendingPayments = $payments[0]['count'] ?? 0;

            // Active bookings requiring attention
            $activeQuery = "SELECT COUNT(*) as count FROM bookings WHERE status = 'pending'";
            $active = $this->db->queryWithColumns($activeQuery);
            $tasksAssigned = $active[0]['count'] ?? 0;

            return [
                'success' => true,
                'stats' => [
                    'todayCheckins' => (int)$todayCheckins,
                    'todayCheckouts' => (int)$todayCheckouts,
                    'pendingPayments' => (int)$pendingPayments,
                    'tasksAssigned' => (int)$tasksAssigned
                ]
            ];

        } catch(Exception $e) {
            error_log("CSR Stats error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch dashboard stats'];
        }
    }

    public function getBookings($filters = []) {
        try {
            $query = "SELECT b.id, b.booking_id, b.user_id, b.haven_id, b.guest_name, b.guest_email,
                            b.guest_phone, b.guest_facebook, b.check_in_date, b.check_in_time, b.check_out_date,
                            b.check_out_time, b.duration_type, b.guest_count, b.base_amount,
                            b.extra_guest_fee, b.security_deposit, b.total_amount, b.downpayment,
                            b.remaining_balance, b.special_requests, b.payment_proof, b.status,
                            b.created_at, b.updated_at,
                            h.name as haven_name, h.tower, h.floor, h.color as haven_color,
                            u.full_name as guest_full_name
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users u ON b.user_id = u.id";

            $conditions = [];
            $params = [];

            // Status filter
            if (!empty($filters['status'])) {
                $conditions[] = "b.status = ?";
                $params[] = $filters['status'];
            }

            // Unit/Haven filter
            if (!empty($filters['unit'])) {
                $conditions[] = "h.name = ?";
                $params[] = $filters['unit'];
            }

            // Date filter (check-in date)
            if (!empty($filters['date'])) {
                $conditions[] = "b.check_in_date = ?";
                $params[] = $filters['date'];
            }

            // Guest name filter (search in guest_name and guest_full_name)
            if (!empty($filters['guest'])) {
                $conditions[] = "(b.guest_name LIKE ? OR u.full_name LIKE ?)";
                $searchTerm = '%' . $filters['guest'] . '%';
                $params[] = $searchTerm;
                $params[] = $searchTerm;
            }

            // Add WHERE clause if we have conditions
            if (!empty($conditions)) {
                $query .= " WHERE " . implode(" AND ", $conditions);
            }

            $query .= " ORDER BY b.created_at DESC";

            $bookings = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'bookings' => $bookings];

        } catch(Exception $e) {
            error_log("Get bookings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch bookings'];
        }
    }

    public function getPayments() {
        try {
            $query = "SELECT p.*, b.guest_name, h.name as haven_name
                     FROM payments p
                     LEFT JOIN bookings b ON p.booking_id = b.booking_id
                     LEFT JOIN havens h ON b.haven_id = h.id
                     ORDER BY p.created_at DESC";

            $payments = $this->db->queryWithColumns($query);

            return ['success' => true, 'payments' => $payments];

        } catch(Exception $e) {
            error_log("Get payments error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch payments'];
        }
    }

    public function getUsers() {
        try {
            $query = "SELECT id, email, full_name, phone, role, status, created_at
                     FROM users
                     ORDER BY created_at DESC";

            $users = $this->db->queryWithColumns($query);

            return ['success' => true, 'users' => $users];

        } catch(Exception $e) {
            error_log("Get users error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch users'];
        }
    }

    public function updateBookingStatus($bookingId, $status, $rejectionNotes = null) {
        try {
            // Get booking details BEFORE updating for email
            // Use explicit columns to ensure we get all data (SELECT * doesn't work properly)
            $bookingQuery = "SELECT
                           b.id, b.booking_id, b.user_id, b.haven_id,
                           b.guest_name, b.guest_email, b.guest_phone, b.guest_facebook,
                           b.check_in_date, b.check_in_time, b.check_out_date, b.check_out_time,
                           b.duration_type, b.guest_count,
                           b.base_amount, b.extra_guest_fee, b.security_deposit,
                           b.total_amount, b.downpayment, b.remaining_balance,
                           b.special_requests, b.payment_proof, b.guest_id_photo, b.guest_ids,
                           b.add_ons, b.status, b.rejection_notes,
                           b.created_at, b.updated_at,
                           h.name as haven_name
                           FROM bookings b
                           LEFT JOIN havens h ON b.haven_id = h.id
                           WHERE b.booking_id = ?";
            $bookingResult = $this->db->queryWithColumns($bookingQuery, [$bookingId]);

            if (empty($bookingResult)) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            $booking = $bookingResult[0];

            // DEBUG: Log the booking data
            error_log("CSR API: Booking data retrieved: " . json_encode($booking));
            error_log("CSR API: Guest email from booking: '{$booking['guest_email']}'");

            if ($status === 'rejected' && $rejectionNotes) {
                // Update with rejection notes
                $query = "UPDATE bookings SET status = ?, rejection_notes = ?, updated_at = NOW() WHERE booking_id = ?";
                $this->db->execute($query, [$status, $rejectionNotes, $bookingId]);
            } else {
                // Regular status update
                $query = "UPDATE bookings SET status = ?, updated_at = NOW() WHERE booking_id = ?";
                $this->db->execute($query, [$status, $bookingId]);
            }

            // Send email notification for approved or rejected status
            error_log("CSR API: Status is '{$status}' - checking if email should be sent");
            if (in_array($status, ['approved', 'rejected'])) {
                error_log("CSR API: ✅ Status matches - will send email to {$booking['guest_email']}");
                try {
                    require_once __DIR__ . '/../config/phpmailer_simple.php';
                    $mailer = new SimplePHPMailer();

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

                    // LOG DIAGNOSTIC DATA
                    require_once __DIR__ . '/diagnostic_log.php';
                    logEmailData('CSR_APPROVE_REJECT', $emailData, $status);

                    error_log("CSR API: Calling sendBookingStatusEmail with status: {$status}");
                    error_log("CSR API: Email data: " . json_encode($emailData));

                    // Send status update email
                    $emailResult = $mailer->sendBookingStatusEmail($emailData, $status);
                    error_log("CSR API: Email result: " . json_encode($emailResult));

                    if ($emailResult['success']) {
                        error_log("CSR API: ✅✅✅ SUCCESS - Email sent to {$booking['guest_email']}");
                    } else {
                        error_log("CSR API: ❌❌❌ FAILED - " . $emailResult['message']);
                    }
                } catch (Exception $emailError) {
                    // Log email error but don't fail the status update
                    error_log("CSR API: ❌ Exception: " . $emailError->getMessage());
                }
            } else {
                error_log("CSR API: ⚠️ Status '{$status}' doesn't trigger email (must be 'approved' or 'rejected')");
            }

            return ['success' => true, 'message' => "Booking $status successfully"];

        } catch(Exception $e) {
            error_log("Update booking status error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update booking status'];
        }
    }

    public function updatePaymentStatus($paymentId, $status) {
        try {
            $query = "UPDATE payments SET status = ?, verified_at = NOW() WHERE id = ?";
            $this->db->execute($query, [$status, $paymentId]);

            return ['success' => true, 'message' => "Payment $status successfully"];

        } catch(Exception $e) {
            error_log("Update payment status error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update payment status'];
        }
    }

    public function getCleaningTasks() {
        try {
            // Get bookings that need cleaning (checked out today or recently)
            $query = "SELECT b.booking_id, b.guest_name, h.name as haven_name, h.tower, h.floor,
                           b.check_out_date, b.check_out_time, b.status
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     WHERE b.status IN ('checked_out', 'approved')
                     AND b.check_out_date >= DATE_SUB(CURDATE(), INTERVAL 2 DAY)
                     ORDER BY b.check_out_date DESC, b.check_out_time DESC";

            $tasks = $this->db->queryWithColumns($query);

            return ['success' => true, 'tasks' => $tasks];

        } catch(Exception $e) {
            error_log("Get cleaning tasks error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch cleaning tasks'];
        }
    }

    public function getCleanerTasks() {
        try {
            // Get bookings with cleaning status
            $query = "SELECT b.booking_id, b.guest_name, b.check_out_date, b.check_out_time,
                           b.haven_id, b.cleaning_status, b.assigned_cleaner_id, b.assigned_by_csr_id,
                           h.name as haven_name, h.tower, h.floor, h.color as haven_color,
                           u.full_name as assigned_cleaner,
                           csr.full_name as assigned_by_csr_name
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users u ON b.assigned_cleaner_id = u.id
                     LEFT JOIN users csr ON b.assigned_by_csr_id = csr.id AND csr.role = 'csr'
                     WHERE b.status IN ('checked_out', 'approved')
                     AND b.check_out_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                     ORDER BY
                        CASE b.cleaning_status
                            WHEN 'pending' THEN 1
                            WHEN 'in_progress' THEN 2
                            WHEN 'completed' THEN 3
                            ELSE 4
                        END,
                        b.check_out_date DESC";

            $tasks = $this->db->queryWithColumns($query);

            // Set default cleaning status if null
            foreach ($tasks as &$task) {
                if (empty($task['cleaning_status'])) {
                    $task['cleaning_status'] = 'pending';
                }
            }

            return ['success' => true, 'tasks' => $tasks];

        } catch(Exception $e) {
            error_log("Get cleaner tasks error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch cleaner tasks'];
        }
    }

    public function getCleaners() {
        try {
            $query = "SELECT id, email, full_name, phone, status
                     FROM users
                     WHERE role = 'cleaner' AND status = 'active'
                     ORDER BY full_name";

            $cleaners = $this->db->queryWithColumns($query);

            return ['success' => true, 'cleaners' => $cleaners];

        } catch(Exception $e) {
            error_log("Get cleaners error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch cleaners'];
        }
    }

    public function assignCleaner($bookingId, $cleanerId, $csrId = null) {
        try {
            // Verify cleaner exists and is active
            $checkQuery = "SELECT id FROM users WHERE id = ? AND role = 'cleaner' AND status = 'active'";
            $cleaner = $this->db->queryWithColumns($checkQuery, [$cleanerId]);

            if (empty($cleaner)) {
                return ['success' => false, 'message' => 'Invalid or inactive cleaner'];
            }

            // Auto-add assigned_by_csr_id column to bookings if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE bookings ADD COLUMN assigned_by_csr_id INT NULL", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Use the CSR ID passed as parameter (already extracted from JSON body)
            // Fallback to session if not provided
            if (!$csrId) {
                $csrId = $_SESSION['user_id'] ?? null;
            }

            // Debug logging
            error_log("🔍 Assigning cleaner - Booking: {$bookingId}, Cleaner: {$cleanerId}, CSR: {$csrId}");

            // Update booking with assigned cleaner and set status to in_progress
            $query = "UPDATE bookings
                     SET assigned_cleaner_id = ?,
                         assigned_by_csr_id = ?,
                         cleaning_status = 'in_progress',
                         updated_at = NOW()
                     WHERE booking_id = ?";

            $this->db->execute($query, [$cleanerId, $csrId, $bookingId]);

            return ['success' => true, 'message' => 'Cleaner assigned successfully'];

        } catch(Exception $e) {
            error_log("Assign cleaner error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to assign cleaner'];
        }
    }

    public function updateCleaningStatus($bookingId, $status) {
        try {
            // Validate status
            $validStatuses = ['pending', 'in_progress', 'completed'];
            if (!in_array($status, $validStatuses)) {
                return ['success' => false, 'message' => 'Invalid cleaning status'];
            }

            $query = "UPDATE bookings SET cleaning_status = ?, updated_at = NOW() WHERE booking_id = ?";
            $this->db->execute($query, [$status, $bookingId]);

            return ['success' => true, 'message' => 'Cleaning status updated successfully'];

        } catch(Exception $e) {
            error_log("Update cleaning status error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update cleaning status'];
        }
    }

    public function getAllHavens() {
        try {
            // Auto-add needs_cleaning column if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            $query = "SELECT id, name, tower, floor, view_type, color, needs_cleaning, status
                     FROM havens
                     WHERE status != 'deleted'
                     ORDER BY tower, floor, name";

            $havens = $this->db->queryWithColumns($query);

            return ['success' => true, 'havens' => $havens];

        } catch(Exception $e) {
            error_log("Get all havens error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch havens', 'error' => $e->getMessage()];
        }
    }

    public function toggleHavenCleaning($havenId, $needsCleaning, $csrId = null) {
        try {
            // Auto-add needs_cleaning column if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Auto-add assigned_by_csr_id column if it doesn't exist
            try {
                $this->db->execute("ALTER TABLE havens ADD COLUMN assigned_by_csr_id INT NULL", []);
            } catch (Exception $e) {
                // Column already exists, ignore error
            }

            // Debug logging
            error_log("🔍 Toggle Haven Cleaning - Haven ID: {$havenId}, Needs Cleaning: {$needsCleaning}, CSR ID: " . ($csrId ?? 'NULL'));

            // Update haven cleaning status and track who assigned it
            if ($needsCleaning == 1) {
                $query = "UPDATE havens SET needs_cleaning = ?, assigned_by_csr_id = ?, updated_at = NOW() WHERE id = ?";
                $this->db->execute($query, [$needsCleaning, $csrId, $havenId]);
                error_log("✅ Haven marked for cleaning with CSR ID: " . ($csrId ?? 'NULL'));
            } else {
                // If unmarking, clear the assigned_by_csr_id
                $query = "UPDATE havens SET needs_cleaning = ?, assigned_by_csr_id = NULL, updated_at = NOW() WHERE id = ?";
                $this->db->execute($query, [$needsCleaning, $havenId]);
                error_log("✅ Haven unmarked for cleaning");
            }

            return ['success' => true, 'message' => 'Haven cleaning status updated successfully'];

        } catch(Exception $e) {
            error_log("Toggle haven cleaning error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update haven cleaning status', 'error' => $e->getMessage()];
        }
    }

    public function getCleaningHistory($filters = []) {
        try {
            // Base query to get cleaning history
            $query = "SELECT ch.task_type, ch.task_id, ch.haven_id, ch.haven_name, ch.tower, ch.floor,
                           ch.haven_color, ch.guest_name, ch.check_out_date, ch.check_out_time,
                           ch.completed_at, ch.cleaner_id, ch.assigned_by_csr_id,
                           u.full_name as cleaner_name,
                           csr.full_name as assigned_by_csr_name
                     FROM cleaning_history ch
                     LEFT JOIN users u ON ch.cleaner_id = u.id
                     LEFT JOIN users csr ON ch.assigned_by_csr_id = csr.id AND csr.role = 'csr'
                     WHERE 1=1";

            $params = [];

            // Apply filters
            if (!empty($filters['date'])) {
                $query .= " AND DATE(ch.completed_at) = ?";
                $params[] = $filters['date'];
            }

            if (!empty($filters['cleaner'])) {
                $query .= " AND u.full_name = ?";
                $params[] = $filters['cleaner'];
            }

            if (!empty($filters['haven'])) {
                $query .= " AND ch.haven_name = ?";
                $params[] = $filters['haven'];
            }

            $query .= " ORDER BY ch.completed_at DESC LIMIT 100";

            $history = $this->db->queryWithColumns($query, $params);

            return ['success' => true, 'history' => $history];

        } catch(Exception $e) {
            error_log("Get cleaning history error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch cleaning history', 'error' => $e->getMessage()];
        }
    }

    public function createUser($userData) {
        try {
            // Validate required fields
            $required = ['full_name', 'email', 'password', 'role'];
            foreach ($required as $field) {
                if (!isset($userData[$field]) || empty($userData[$field])) {
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Check if email already exists
            $checkQuery = "SELECT id FROM users WHERE email = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$userData['email']]);
            if (!empty($existing)) {
                return ['success' => false, 'message' => 'Email already exists'];
            }

            // Hash password
            $hashedPassword = password_hash($userData['password'], PASSWORD_DEFAULT);

            // Insert new user
            $query = "INSERT INTO users (email, password, full_name, phone, role, status, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, 'active', NOW(), NOW())";

            $this->db->execute($query, [
                $userData['email'],
                $hashedPassword,
                $userData['full_name'],
                $userData['phone'] ?? null,
                $userData['role']
            ]);

            return ['success' => true, 'message' => 'User created successfully'];

        } catch(Exception $e) {
            error_log("Create user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to create user'];
        }
    }

    public function updateUser($userId, $userData) {
        try {
            // Validate user exists
            $checkQuery = "SELECT id FROM users WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$userId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'User not found'];
            }

            // Build update query
            $updateFields = [];
            $params = [];

            if (isset($userData['full_name'])) {
                $updateFields[] = "full_name = ?";
                $params[] = $userData['full_name'];
            }
            if (isset($userData['email'])) {
                // Check if email is taken by another user
                $emailCheck = "SELECT id FROM users WHERE email = ? AND id != ?";
                $emailExists = $this->db->queryWithColumns($emailCheck, [$userData['email'], $userId]);
                if (!empty($emailExists)) {
                    return ['success' => false, 'message' => 'Email already exists'];
                }
                $updateFields[] = "email = ?";
                $params[] = $userData['email'];
            }
            if (isset($userData['phone'])) {
                $updateFields[] = "phone = ?";
                $params[] = $userData['phone'];
            }
            if (isset($userData['role'])) {
                $updateFields[] = "role = ?";
                $params[] = $userData['role'];
            }
            if (isset($userData['status'])) {
                $updateFields[] = "status = ?";
                $params[] = $userData['status'];
            }
            if (isset($userData['password']) && !empty($userData['password'])) {
                $updateFields[] = "password = ?";
                $params[] = password_hash($userData['password'], PASSWORD_DEFAULT);
            }

            if (empty($updateFields)) {
                return ['success' => false, 'message' => 'No fields to update'];
            }

            $updateFields[] = "updated_at = NOW()";
            $params[] = $userId;

            $query = "UPDATE users SET " . implode(', ', $updateFields) . " WHERE id = ?";
            $this->db->execute($query, $params);

            return ['success' => true, 'message' => 'User updated successfully'];

        } catch(Exception $e) {
            error_log("Update user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update user'];
        }
    }

    public function deleteBooking($bookingId) {
        try {
            // Check if booking exists
            $checkQuery = "SELECT booking_id FROM bookings WHERE booking_id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$bookingId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            // Delete booking
            $query = "DELETE FROM bookings WHERE booking_id = ?";
            $this->db->execute($query, [$bookingId]);

            return ['success' => true, 'message' => 'Booking deleted successfully'];

        } catch(Exception $e) {
            error_log("Delete booking error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to delete booking'];
        }
    }

    public function deleteUser($userId) {
        try {
            // Validate user exists and is not an owner
            $checkQuery = "SELECT id, role FROM users WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$userId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'User not found'];
            }

            if ($existing[0]['role'] === 'owner') {
                return ['success' => false, 'message' => 'Cannot delete owner accounts'];
            }

            // Delete user
            $query = "DELETE FROM users WHERE id = ?";
            $this->db->execute($query, [$userId]);

            return ['success' => true, 'message' => 'User deleted successfully'];

        } catch(Exception $e) {
            error_log("Delete user error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to delete user'];
        }
    }

    public function getBookingDetail($bookingId) {
        try {
            // Query without add_ons first to avoid errors if column doesn't exist
            $query = "SELECT b.id, b.booking_id, b.user_id, b.haven_id, b.guest_name, b.guest_email,
                            b.guest_phone, b.guest_facebook, b.check_in_date, b.check_in_time, b.check_out_date,
                            b.check_out_time, b.duration_type, b.guest_count, b.base_amount,
                            b.extra_guest_fee, b.security_deposit, b.total_amount, b.downpayment,
                            b.remaining_balance, b.special_requests, b.payment_proof, b.guest_ids, b.status,
                            b.rejection_notes, b.created_at, b.updated_at,
                            h.name as haven_name, h.tower, h.floor,
                            u.full_name as guest_full_name
                     FROM bookings b
                     LEFT JOIN havens h ON b.haven_id = h.id
                     LEFT JOIN users u ON b.user_id = u.id
                     WHERE b.booking_id = ?";

            $bookings = $this->db->queryWithColumns($query, [$bookingId]);

            if (empty($bookings)) {
                return ['success' => false, 'message' => 'Booking not found'];
            }

            $booking = $bookings[0];

            // Try to get add_ons if column exists
            $booking['add_ons'] = [];
            try {
                $addOnsQuery = "SELECT add_ons FROM bookings WHERE booking_id = ?";
                $addOnsResult = $this->db->queryWithColumns($addOnsQuery, [$bookingId]);
                if (!empty($addOnsResult) && !empty($addOnsResult[0]['add_ons'])) {
                    $decoded = json_decode($addOnsResult[0]['add_ons'], true);
                    if (is_array($decoded)) {
                        $booking['add_ons'] = $decoded;
                    }
                }
            } catch(Exception $e) {
                // Column doesn't exist or other error, ignore and continue
                error_log("Add-ons fetch warning: " . $e->getMessage());
            }

            return ['success' => true, 'booking' => $booking];

        } catch(Exception $e) {
            error_log("Get booking detail error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch booking details'];
        }
    }
}

// Handle API requests
try {
    $csrAPI = new CSRAPI();
    $method = $_SERVER['REQUEST_METHOD'];

    // Get action from GET, POST, or JSON body
    $action = $_GET['action'] ?? $_POST['action'] ?? '';
    if (empty($action) && $method === 'POST') {
        $jsonData = json_decode(file_get_contents('php://input'), true);
        $action = $jsonData['action'] ?? '';
    }

    switch ($method . ':' . $action) {
        case 'GET:stats':
            $result = $csrAPI->getDashboardStats();
            break;

        case 'GET:bookings':
            $filters = [];
            if (!empty($_GET['status'])) $filters['status'] = $_GET['status'];
            if (!empty($_GET['unit'])) $filters['unit'] = $_GET['unit'];
            if (!empty($_GET['date'])) $filters['date'] = $_GET['date'];
            if (!empty($_GET['guest'])) $filters['guest'] = $_GET['guest'];

            $result = $csrAPI->getBookings($filters);
            break;

        case 'GET:payments':
            $result = $csrAPI->getPayments();
            break;

        case 'GET:users':
            $result = $csrAPI->getUsers();
            break;

        case 'GET:cleaning':
            $result = $csrAPI->getCleaningTasks();
            break;

        case 'GET:cleaner_tasks':
            $result = $csrAPI->getCleanerTasks();
            break;

        case 'GET:get_cleaners':
            $result = $csrAPI->getCleaners();
            break;

        case 'GET:get_all_havens':
            $result = $csrAPI->getAllHavens();
            break;

        case 'GET:get_cleaning_history':
            $filters = [
                'date' => $_GET['date'] ?? null,
                'cleaner' => $_GET['cleaner'] ?? null,
                'haven' => $_GET['haven'] ?? null
            ];
            $result = $csrAPI->getCleaningHistory($filters);
            break;

        case 'GET:booking_detail':
            $bookingId = $_GET['booking_id'] ?? '';
            if (empty($bookingId)) {
                $result = ['success' => false, 'message' => 'Booking ID is required'];
            } else {
                $result = $csrAPI->getBookingDetail($bookingId);
            }
            break;

        case 'POST:update_booking':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            $status = $data['status'] ?? '';
            $rejectionNotes = $data['rejection_notes'] ?? null;

            if (empty($bookingId) || empty($status)) {
                $result = ['success' => false, 'message' => 'Booking ID and status are required'];
            } else {
                $result = $csrAPI->updateBookingStatus($bookingId, $status, $rejectionNotes);
            }
            break;

        case 'POST:update_payment':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $paymentId = $data['payment_id'] ?? '';
            $status = $data['status'] ?? '';

            if (empty($paymentId) || empty($status)) {
                $result = ['success' => false, 'message' => 'Payment ID and status are required'];
            } else {
                $result = $csrAPI->updatePaymentStatus($paymentId, $status);
            }
            break;

        case 'POST:create_user':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            if (empty($data)) {
                $result = ['success' => false, 'message' => 'User data is required'];
            } else {
                $result = $csrAPI->createUser($data);
            }
            break;

        case 'POST:update_user':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? '';
            if (empty($userId)) {
                $result = ['success' => false, 'message' => 'User ID is required'];
            } else {
                unset($data['user_id']); // Remove user_id from update data
                $result = $csrAPI->updateUser($userId, $data);
            }
            break;

        case 'POST:delete_user':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? '';
            if (empty($userId)) {
                $result = ['success' => false, 'message' => 'User ID is required'];
            } else {
                $result = $csrAPI->deleteUser($userId);
            }
            break;

        case 'POST:delete_booking':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            if (empty($bookingId)) {
                $result = ['success' => false, 'message' => 'Booking ID is required'];
            } else {
                $result = $csrAPI->deleteBooking($bookingId);
            }
            break;

        case 'POST:assign_cleaner':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            $cleanerId = $data['cleaner_id'] ?? '';
            $csrId = $data['csr_id'] ?? null;
            if (empty($bookingId) || empty($cleanerId)) {
                $result = ['success' => false, 'message' => 'Booking ID and cleaner ID are required'];
            } else {
                $result = $csrAPI->assignCleaner($bookingId, $cleanerId, $csrId);
            }
            break;

        case 'POST:update_cleaning_status':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $bookingId = $data['booking_id'] ?? '';
            $status = $data['status'] ?? '';
            if (empty($bookingId) || empty($status)) {
                $result = ['success' => false, 'message' => 'Booking ID and status are required'];
            } else {
                $result = $csrAPI->updateCleaningStatus($bookingId, $status);
            }
            break;

        case 'POST:toggle_haven_cleaning':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $needsCleaning = $data['needs_cleaning'] ?? 0;
            $csrId = $data['csr_id'] ?? null;
            if (empty($havenId)) {
                $result = ['success' => false, 'message' => 'Haven ID is required'];
            } else {
                $result = $csrAPI->toggleHavenCleaning($havenId, $needsCleaning, $csrId);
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
    @error_log("CSR API error: " . $e->getMessage());
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
    exit();
}
?>