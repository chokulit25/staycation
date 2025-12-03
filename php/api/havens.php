<?php
// Clean output buffer to prevent any stray output
ob_start();

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Clear any previous output and set clean headers
ob_clean();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';
// require_once '../auth.php'; // Causing double output

class HavensAPI {
    private $db;
    private $auth;

    public function __construct() {
        $this->db = new MySQLCLI();
        // $this->auth = new AuthHandler(); // Temporarily disabled for testing
    }

    public function getAllHavens($includeDeleted = false, $ownerId = null) {
        try {
            // Build query based on filters
            if ($includeDeleted) {
                $query = "SELECT * FROM havens";
                $params = [];

                // Filter by owner_id if specified (only for partner dashboard)
                if ($ownerId !== null && $ownerId !== '') {
                    $query .= " WHERE owner_id = ?";
                    $params[] = $ownerId;
                }

                $query .= " ORDER BY tower, floor, name";
            } else {
                // Only show havens with valid status (not deleted, not empty, not NULL)
                $query = "SELECT * FROM havens WHERE status IN ('available', 'occupied', 'maintenance')";
                $params = [];

                // Filter by owner_id if specified (only for partner dashboard)
                // For public pages, show all havens regardless of owner
                if ($ownerId !== null && $ownerId !== '') {
                    $query .= " AND owner_id = ?";
                    $params[] = $ownerId;
                }

                $query .= " ORDER BY tower, floor, name";
            }

            $havens = $this->db->queryWithColumns($query, $params);

            // Parse images field from JSON
            foreach ($havens as &$haven) {
                $haven['images'] = !empty($haven['images']) ? json_decode($haven['images'], true) : [];
                $haven['amenities'] = !empty($haven['amenities']) ? explode(',', $haven['amenities']) : [];

                // Cast promo fields to proper types for JavaScript
                $haven['promo_active'] = (int)($haven['promo_active'] ?? 0);
                $haven['promo_original_price'] = (float)($haven['promo_original_price'] ?? 2000);
                $haven['promo_end_time'] = $haven['promo_end_time'] ?? null;
            }

            return ['success' => true, 'havens' => $havens];

        } catch(Exception $e) {
            error_log("Get havens error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch havens'];
        }
    }

    public function checkAvailability($checkinDate, $checkoutDate, $checkinTime = null) {
        file_put_contents('c:/xampppp/htdocs/StaycationHaven/debug.txt', "checkAvailability called: $checkinDate to $checkoutDate, Time: $checkinTime\n", FILE_APPEND);
        error_log("===== checkAvailability() CALLED with dates: $checkinDate to $checkoutDate, Time: $checkinTime =====");
        try {
            // Get all havens
            $havensResult = $this->getAllHavens(false);
            error_log("getAllHavens returned: " . json_encode($havensResult));
            if (!$havensResult['success']) {
                error_log("getAllHavens failed!");
                return $havensResult;
            }

            $havens = $havensResult['havens'];
            error_log("Processing " . count($havens) . " havens for availability check");

            // For each haven, check if it's available for the selected dates
            // A haven is unavailable if the selected date range overlaps with any blocked date range OR existing bookings
            foreach ($havens as &$haven) {
                $haven['isAvailable'] = true; // Default to available

                error_log("Checking availability for Haven ID: {$haven['id']}, Name: {$haven['name']}, Dates: $checkinDate to $checkoutDate");

                // 1. Check if dates overlap with blocked dates for this haven
                $blockedQuery = "SELECT * FROM haven_blocked_dates
                                WHERE haven_id = ?
                                AND NOT (
                                    end_date < ? OR start_date > ?
                                )";

                $blockedDates = $this->db->queryWithColumns($blockedQuery, [
                    $haven['id'],
                    $checkinDate,
                    $checkoutDate
                ]);

                error_log("Haven {$haven['id']} - Found " . count($blockedDates) . " blocked date conflicts");

                // 2. Check if dates overlap with existing approved/confirmed bookings (WITH 3-HOUR BUFFER)
                // Only check APPROVED bookings - pending bookings don't block availability until CSR approves
                $bookingQuery = "SELECT check_in_date, check_in_time, check_out_date, check_out_time, booking_id
                                FROM bookings
                                WHERE haven_id = ?
                                AND status IN ('confirmed', 'approved')";

                $existingBookings = $this->db->queryWithColumns($bookingQuery, [$haven['id']]);

                // Filter bookings that conflict with the requested time (including 3-hour buffer)
                $conflictingBookings = [];
                foreach ($existingBookings as $booking) {
                    // Calculate checkout timestamp + 3 hours buffer
                    $checkoutTimestamp = strtotime($booking['check_out_date'] . ' ' . $booking['check_out_time']);
                    $bufferEndTimestamp = $checkoutTimestamp + (3 * 60 * 60); // Add 3 hours

                    // Calculate requested checkin timestamp
                    $requestedCheckinTimestamp = strtotime($checkinDate . ' ' . ($checkinTime ?: '00:00:00'));

                    // Check if requested check-in is within the buffer period
                    if ($requestedCheckinTimestamp < $bufferEndTimestamp) {
                        // Also check if dates overlap
                        $dateOverlap = !(
                            strtotime($booking['check_out_date']) < strtotime($checkinDate) ||
                            strtotime($booking['check_in_date']) > strtotime($checkoutDate)
                        );

                        if ($dateOverlap || $requestedCheckinTimestamp < $bufferEndTimestamp) {
                            $conflictingBookings[] = $booking;
                            error_log("⚠️ Buffer conflict: Booking {$booking['booking_id']} checkout at " . date('Y-m-d H:i', $checkoutTimestamp) . ", buffer ends at " . date('Y-m-d H:i', $bufferEndTimestamp) . ", requested checkin at " . date('Y-m-d H:i', $requestedCheckinTimestamp));
                        }
                    }
                }

                // 3. Check if check-in time is at or after 11 PM (23:00) - reject midnight bookings
                $timeRestrictionViolation = false;
                if ($checkinTime) {
                    $checkinHour = (int)substr($checkinTime, 0, 2);
                    if ($checkinHour >= 23) {
                        $timeRestrictionViolation = true;
                        error_log("⚠️ Time restriction: Check-in at {$checkinTime} (hour: {$checkinHour}) is after 11 PM");
                    }
                }

                // Add debug info to the haven object
                $haven['_debug_booking_count'] = count($conflictingBookings);
                $haven['_debug_buffer_conflicts'] = count($conflictingBookings);

                // Mark as unavailable if blocked, booked (with buffer), or time restriction violated
                if (!empty($blockedDates)) {
                    $haven['isAvailable'] = false;
                    $haven['blockedReason'] = 'Blocked: ' . ($blockedDates[0]['reason'] ?? 'Not available');
                    error_log("✗ Haven {$haven['id']} ({$haven['name']}) is BLOCKED for $checkinDate to $checkoutDate");
                } elseif ($timeRestrictionViolation) {
                    $haven['isAvailable'] = false;
                    $haven['blockedReason'] = 'No bookings accepted after 11:00 PM';
                    error_log("✗ Haven {$haven['id']} ({$haven['name']}) REJECTED - check-in time {$checkinTime} is after 11 PM");
                } elseif (!empty($conflictingBookings)) {
                    $haven['isAvailable'] = false;
                    $haven['blockedReason'] = 'Already booked or within 3-hour cleaning buffer';
                    error_log("✗ Haven {$haven['id']} ({$haven['name']}) is BOOKED or IN BUFFER for $checkinDate to $checkoutDate");
                } else {
                    error_log("✓ Haven {$haven['id']} ({$haven['name']}) is AVAILABLE for $checkinDate to $checkoutDate at {$checkinTime}");
                }
            }

            return [
                'success' => true,
                'havens' => $havens
            ];

        } catch(Exception $e) {
            error_log("Check availability error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to check availability'];
        }
    }

    public function getHavenById($id) {
        try {
            error_log("=== getHavenById() CALLED for ID: $id ===");
            $query = "SELECT * FROM havens WHERE id = ?";
            $havens = $this->db->queryWithColumns($query, [$id]);

            if (empty($havens)) {
                error_log("Haven not found for ID: $id");
                return ['success' => false, 'message' => 'Haven not found'];
            }

            $haven = $havens[0];

            // Log raw images data from database
            error_log("Raw images field from DB (first 200 chars): " . substr($haven['images'] ?? 'NULL', 0, 200));
            error_log("Images field length: " . strlen($haven['images'] ?? ''));

            // Safely decode images - handle null/invalid JSON
            if (!empty($haven['images'])) {
                $decodedImages = json_decode($haven['images'], true);
                $haven['images'] = is_array($decodedImages) ? $decodedImages : [];
            } else {
                $haven['images'] = [];
            }

            error_log("After JSON decode - image count: " . count($haven['images']));
            if (count($haven['images']) > 0) {
                error_log("Image IDs retrieved: " . json_encode(array_column($haven['images'], 'id')));
            }

            $haven['amenities'] = !empty($haven['amenities']) ? explode(',', $haven['amenities']) : [];

            return ['success' => true, 'haven' => $haven];

        } catch(Exception $e) {
            error_log("Get haven error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch haven details'];
        }
    }

    public function updateHaven($id, $data) {
        try {
            error_log("=== updateHaven() CALLED for haven ID: $id ===");
            error_log("Data received: " . json_encode(array_keys($data)));

            // Validate required fields
            $required = ['name', 'tower', 'floor'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    error_log("VALIDATION FAILED: Missing required field '$field'");
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Handle amenities
            $amenities = isset($data['amenities']) && is_array($data['amenities'])
                ? implode(',', $data['amenities'])
                : '';

            // Handle images
            $images = isset($data['images']) && is_array($data['images'])
                ? json_encode($data['images'])
                : null;

            // Log image processing for debugging
            error_log("Processing images for haven $id: " . (isset($data['images']) ? count($data['images']) . " images" : "no images"));
            if ($images) {
                error_log("Images JSON size: " . strlen($images) . " characters");
                error_log("First 100 chars of images JSON: " . substr($images, 0, 100));
            } else {
                error_log("WARNING: Images is NULL!");
            }

            // Update haven
            $query = "UPDATE havens SET
                        name = ?,
                        tower = ?,
                        floor = ?,
                        view_type = ?,
                        weekday_rate_6h = ?,
                        weekday_rate_10h = ?,
                        weekday_rate_21h = ?,
                        weekend_rate_21h = ?,
                        amenities = ?,
                        images = ?,
                        video_url = ?,
                        status = ?,
                        color = ?,
                        updated_at = NOW()
                      WHERE id = ?";

            error_log("Executing UPDATE query for haven $id with images JSON length: " . ($images ? strlen($images) : '0'));

            $result = $this->db->execute($query, [
                $data['name'],
                $data['tower'],
                $data['floor'],
                $data['view_type'] ?? '',
                $data['weekday_rate_6h'] ?? 999.00,
                $data['weekday_rate_10h'] ?? 1599.00,
                $data['weekday_rate_21h'] ?? 1799.00,
                $data['weekend_rate_21h'] ?? 1999.00,
                $amenities,
                $images,
                $data['video_url'] ?? '',
                $data['status'] ?? 'available',
                $data['color'] ?? '#6B7280',
                $id
            ]);

            error_log("UPDATE query executed for haven $id - Result: " . ($result ? 'SUCCESS' : 'FAILED'));

            return ['success' => true, 'message' => 'Haven updated successfully'];

        } catch(Exception $e) {
            error_log("Update haven error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update haven'];
        }
    }

    public function uploadImage($havenId, $imageData) {
        try {
            // Validate image data
            if (!$imageData || !isset($imageData['data']) || !isset($imageData['name'])) {
                return ['success' => false, 'message' => 'Invalid image data'];
            }

            // Get current haven
            $havenResult = $this->getHavenById($havenId);
            if (!$havenResult['success']) {
                return $havenResult;
            }

            $haven = $havenResult['haven'];
            $currentImages = $haven['images'] ?? [];

            // Add new image
            $newImage = [
                'id' => uniqid(),
                'name' => $imageData['name'],
                'data' => $imageData['data'],
                'size' => $imageData['size'] ?? 0,
                'uploaded_at' => date('Y-m-d H:i:s')
            ];

            $currentImages[] = $newImage;

            // Update haven with new images
            $imagesJson = json_encode($currentImages);
            $query = "UPDATE havens SET images = ?, updated_at = NOW() WHERE id = ?";
            $this->db->execute($query, [$imagesJson, $havenId]);

            return [
                'success' => true,
                'message' => 'Image uploaded successfully',
                'image' => $newImage,
                'total_images' => count($currentImages)
            ];

        } catch(Exception $e) {
            error_log("Upload image error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to upload image'];
        }
    }

    public function deleteImage($havenId, $imageId) {
        try {
            // Get current haven
            $havenResult = $this->getHavenById($havenId);
            if (!$havenResult['success']) {
                return $havenResult;
            }

            $haven = $havenResult['haven'];
            $currentImages = $haven['images'] ?? [];

            // Remove image
            $updatedImages = array_filter($currentImages, function($img) use ($imageId) {
                return $img['id'] !== $imageId;
            });

            // Update haven
            $imagesJson = json_encode(array_values($updatedImages));
            $query = "UPDATE havens SET images = ?, updated_at = NOW() WHERE id = ?";
            $this->db->execute($query, [$imagesJson, $havenId]);

            return [
                'success' => true,
                'message' => 'Image deleted successfully',
                'total_images' => count($updatedImages)
            ];

        } catch(Exception $e) {
            error_log("Delete image error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to delete image'];
        }
    }

    public function createHaven($data) {
        try {
            // Validate required fields
            $required = ['name', 'tower', 'floor'];
            foreach ($required as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    return ['success' => false, 'message' => "Field {$field} is required"];
                }
            }

            // Check if haven name already exists
            $checkQuery = "SELECT id FROM havens WHERE name = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$data['name']]);
            if (!empty($existing)) {
                return ['success' => false, 'message' => 'Haven name already exists'];
            }

            // Handle amenities
            $amenities = isset($data['amenities']) && is_array($data['amenities'])
                ? implode(',', $data['amenities'])
                : '';

            // Get owner info if provided (from partner dashboard)
            $ownerId = isset($data['owner_id']) ? (int)$data['owner_id'] : null;
            $ownerName = isset($data['owner_name']) ? $data['owner_name'] : null;

            // Create new haven
            $query = "INSERT INTO havens (
                        name, tower, floor, view_type,
                        weekday_rate_6h, weekday_rate_10h, weekday_rate_21h, weekend_rate_21h,
                        amenities, status, owner_id, owner_name, created_at, updated_at
                      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, NOW(), NOW())";

            $havenId = $this->db->insert($query, [
                $data['name'],
                $data['tower'],
                $data['floor'],
                $data['view_type'] ?? '',
                $data['weekday_rate_6h'] ?? 999.00,
                $data['weekday_rate_10h'] ?? 1599.00,
                $data['weekday_rate_21h'] ?? 1799.00,
                $data['weekend_rate_21h'] ?? 1999.00,
                $amenities,
                $ownerId,
                $ownerName
            ]);

            return [
                'success' => true,
                'message' => 'Haven created successfully',
                'haven_id' => $havenId
            ];

        } catch(Exception $e) {
            error_log("Create haven error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to create haven'];
        }
    }

    public function deleteHaven($havenId) {
        try {
            // Check if haven exists
            $checkQuery = "SELECT id, name, status FROM havens WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$havenId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            // SOFT DELETE: Just change status to 'deleted' instead of removing from database
            // This keeps all data (bookings, history) for transparency
            $updateQuery = "UPDATE havens SET status = 'deleted', updated_at = CURRENT_TIMESTAMP WHERE id = ?";
            error_log("🗑️ Executing delete query for haven ID: " . $havenId);
            $result = $this->db->execute($updateQuery, [$havenId]);
            error_log("🗑️ Delete query result: " . print_r($result, true));

            // Verify the update worked
            $verify = $this->db->queryWithColumns("SELECT status FROM havens WHERE id = ?", [$havenId]);
            error_log("🗑️ Verified status after update: " . print_r($verify, true));

            return [
                'success' => true,
                'message' => 'Haven archived successfully. All data retained for records.'
            ];

        } catch(Exception $e) {
            error_log("Delete haven error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to archive haven'];
        }
    }

    public function updateHavenStatus($havenId, $status) {
        try {
            // Validate status
            $allowedStatuses = ['available', 'maintenance', 'unavailable'];
            if (!in_array($status, $allowedStatuses)) {
                return ['success' => false, 'message' => 'Invalid status. Allowed values: available, maintenance, unavailable'];
            }

            // Check if haven exists
            $checkQuery = "SELECT id, name FROM havens WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$havenId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            // Update haven status
            $updateQuery = "UPDATE havens SET status = ?, updated_at = NOW() WHERE id = ?";
            $this->db->execute($updateQuery, [$status, $havenId]);

            return [
                'success' => true,
                'message' => 'Haven status updated successfully',
                'haven_id' => $havenId,
                'new_status' => $status
            ];

        } catch(Exception $e) {
            error_log("Update haven status error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update haven status'];
        }
    }

    // Toggle promotional pricing for a haven
    public function togglePromo($havenId, $activate, $originalPrice = 2000, $durationHours = 24) {
        try {
            // Check if haven exists
            $checkQuery = "SELECT id, name FROM havens WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$havenId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            if ($activate) {
                // Activate promo with custom original price and duration
                $updateQuery = "UPDATE havens
                               SET promo_active = 1,
                                   promo_original_price = ?,
                                   promo_end_time = DATE_ADD(NOW(), INTERVAL ? HOUR),
                                   updated_at = NOW()
                               WHERE id = ?";
                $this->db->execute($updateQuery, [$originalPrice, $durationHours, $havenId]);
                $message = "Promo activated successfully! It will end in {$durationHours} hours.";
            } else {
                // Deactivate promo
                $updateQuery = "UPDATE havens
                               SET promo_active = 0,
                                   updated_at = NOW()
                               WHERE id = ?";
                $this->db->execute($updateQuery, [$havenId]);
                $message = 'Promo deactivated successfully';
            }

            return [
                'success' => true,
                'message' => $message,
                'haven_id' => $havenId,
                'promo_active' => $activate ? 1 : 0,
                'original_price' => $activate ? $originalPrice : null,
                'duration_hours' => $activate ? $durationHours : null
            ];

        } catch(Exception $e) {
            error_log("Toggle promo error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to toggle promo: ' . $e->getMessage()];
        }
    }

    // Get blocked dates for a haven (includes both manual blocks AND confirmed bookings)
    public function getBlockedDates($havenId) {
        try {
            // 1. Get manually blocked dates
            $query = "SELECT id, haven_id, start_date, end_date, reason, created_at
                      FROM haven_blocked_dates
                      WHERE haven_id = ?
                      ORDER BY start_date ASC";

            $blockedDates = $this->db->queryWithColumns($query, [$havenId]);

            // 2. Get approved/confirmed bookings and add them as blocked dates
            $bookingQuery = "SELECT booking_id as id, haven_id, check_in_date as start_date, check_out_date as end_date,
                            'Booked' as reason, created_at
                            FROM bookings
                            WHERE haven_id = ?
                            AND status IN ('confirmed', 'approved')
                            ORDER BY check_in_date ASC";

            $bookedDates = $this->db->queryWithColumns($bookingQuery, [$havenId]);

            // Combine both blocked and booked dates
            $allBlockedDates = array_merge($blockedDates ?: [], $bookedDates ?: []);

            return [
                'success' => true,
                'blocked_dates' => $allBlockedDates
            ];

        } catch(Exception $e) {
            error_log("Get blocked dates error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch blocked dates'];
        }
    }

    // Add blocked date range for a haven
    public function addBlockedDateRange($havenId, $startDate, $endDate, $reason = null, $userId = null) {
        try {
            // Validate dates
            if (empty($startDate) || empty($endDate)) {
                return ['success' => false, 'message' => 'Start date and end date are required'];
            }

            if (strtotime($startDate) > strtotime($endDate)) {
                return ['success' => false, 'message' => 'Start date must be before or equal to end date'];
            }

            // Check if haven exists
            $checkQuery = "SELECT id FROM havens WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$havenId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            // Check for overlapping blocked dates
            $overlapQuery = "SELECT id FROM haven_blocked_dates
                            WHERE haven_id = ?
                            AND (
                                (start_date <= ? AND end_date >= ?) OR
                                (start_date <= ? AND end_date >= ?) OR
                                (start_date >= ? AND end_date <= ?)
                            )";

            $overlapping = $this->db->queryWithColumns($overlapQuery, [
                $havenId,
                $startDate, $startDate,
                $endDate, $endDate,
                $startDate, $endDate
            ]);

            if (!empty($overlapping)) {
                return ['success' => false, 'message' => 'Date range overlaps with existing blocked dates'];
            }

            // Insert blocked date range
            $insertQuery = "INSERT INTO haven_blocked_dates
                           (haven_id, start_date, end_date, reason, created_by)
                           VALUES (?, ?, ?, ?, ?)";

            $blockId = $this->db->insert($insertQuery, [
                $havenId,
                $startDate,
                $endDate,
                $reason,
                $userId
            ]);

            return [
                'success' => true,
                'message' => 'Date range blocked successfully',
                'block_id' => $blockId
            ];

        } catch(Exception $e) {
            error_log("Add blocked date range error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to block date range'];
        }
    }

    // Remove blocked date range
    public function removeBlockedDateRange($blockId) {
        try {
            // Check if blocked date exists
            $checkQuery = "SELECT id FROM haven_blocked_dates WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$blockId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Blocked date range not found'];
            }

            // Delete blocked date range
            $deleteQuery = "DELETE FROM haven_blocked_dates WHERE id = ?";
            $this->db->execute($deleteQuery, [$blockId]);

            return [
                'success' => true,
                'message' => 'Blocked date range removed successfully'
            ];

        } catch(Exception $e) {
            error_log("Remove blocked date range error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to remove blocked date range'];
        }
    }

    // Update check-in times for a haven
    public function updateCheckInTimes($havenId, $checkin6h, $checkin10h, $checkin21h) {
        try {
            // Validate haven exists
            $checkQuery = "SELECT id FROM havens WHERE id = ?";
            $existing = $this->db->queryWithColumns($checkQuery, [$havenId]);
            if (empty($existing)) {
                return ['success' => false, 'message' => 'Haven not found'];
            }

            // Update check-in times
            $updateQuery = "UPDATE havens
                           SET checkin_6h = ?, checkin_10h = ?, checkin_21h = ?, updated_at = NOW()
                           WHERE id = ?";

            $this->db->execute($updateQuery, [
                $checkin6h ?: '08:00:00',
                $checkin10h ?: '08:00:00',
                $checkin21h ?: '14:00:00',
                $havenId
            ]);

            return [
                'success' => true,
                'message' => 'Check-in times updated successfully'
            ];

        } catch(Exception $e) {
            error_log("Update check-in times error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to update check-in times'];
        }
    }

    public function savePhotoTour($havenId, $images) {
        try {
            error_log("Saving photo tour for haven $havenId with " . count($images) . " images");

            // Delete existing photo tour images for this haven
            $deleteQuery = "DELETE FROM photo_tour WHERE haven_id = ?";
            $this->db->query($deleteQuery, [$havenId]);
            error_log("Deleted existing photo tour images");

            // Create images directory if it doesn't exist
            $imageDir = __DIR__ . '/../../images/havens';
            if (!file_exists($imageDir)) {
                mkdir($imageDir, 0755, true);
                error_log("Created directory: $imageDir");
            }

            // Insert new images - SAVE AS FILES, NOT BASE64!
            $insertQuery = "INSERT INTO photo_tour (haven_id, category, image_name, image_data, file_path, display_order)
                           VALUES (?, ?, ?, ?, ?, ?)";

            $displayOrder = 0;
            foreach ($images as $image) {
                $category = $image['category'] ?? 'Additional Photos';
                $imageName = $image['name'] ?? 'photo.jpg';
                $imageData = $image['data'] ?? '';

                // NEW: Convert Base64 to file automatically on upload
                $filePath = null;
                if (!empty($imageData)) {
                    // Check if imageData is already a file path (from previous save)
                    if (strpos($imageData, 'images/havens/') === 0 || strpos($imageData, '/images/havens/') === 0) {
                        // This is already a file path, not Base64 data - reuse it
                        $filePath = $imageData;
                        $imageData = ''; // Clear to avoid saving path in image_data column
                        error_log("♻️ Reusing existing file path: $filePath");
                    } else {
                        // This is Base64 data - decode and save as file
                        try {
                            // Remove data:image/xxx;base64, prefix if present
                            $base64Data = $imageData;
                            $imageType = 'jpeg';
                            if (preg_match('/^data:image\/(\w+);base64,/', $base64Data, $matches)) {
                                $imageType = $matches[1];
                                $base64Data = preg_replace('/^data:image\/\w+;base64,/', '', $base64Data);
                            }

                            // Decode Base64
                            $decodedData = base64_decode($base64Data, true);
                            if ($decodedData !== false && strlen($decodedData) > 100) {
                                // Generate unique filename
                                $timestamp = time() . '_' . rand(1000, 9999);
                                $safeName = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($imageName, PATHINFO_FILENAME));
                                $safeCategory = preg_replace('/[^a-zA-Z0-9_-]/', '_', $category);
                                $extension = ($imageType == 'png') ? 'png' : 'jpg';
                                $fileName = "haven{$havenId}_{$safeCategory}_{$safeName}_{$timestamp}.{$extension}";
                                $fullPath = $imageDir . '/' . $fileName;
                                $webPath = 'images/havens/' . $fileName;

                                // Save file to disk
                                $bytesWritten = file_put_contents($fullPath, $decodedData);
                                if ($bytesWritten && $bytesWritten > 100) {
                                    $filePath = $webPath;
                                    error_log("✅ Saved new image as file: $webPath ($bytesWritten bytes)");
                                    // Clear Base64 data since we have the file
                                    $imageData = '';
                                } else {
                                    error_log("⚠️ File too small or failed to write: $bytesWritten bytes");
                                }
                            } else {
                                error_log("⚠️ Base64 decode failed or data too small");
                            }
                        } catch (Exception $e) {
                            error_log("⚠️  Could not save image as file: " . $e->getMessage() . " - falling back to Base64");
                            // Keep Base64 as fallback if file save fails
                        }
                    }
                }

                $this->db->query($insertQuery, [
                    $havenId,
                    $category,
                    $imageName,
                    $imageData,  // Empty string if file saved, otherwise Base64
                    $filePath,   // File path if saved, NULL otherwise
                    $displayOrder++
                ]);

                if ($filePath) {
                    error_log("Inserted image as FILE: $imageName → $filePath");
                } else {
                    error_log("Inserted image as BASE64: $imageName");
                }
            }

            return [
                'success' => true,
                'message' => 'Photo tour saved successfully',
                'count' => count($images)
            ];

        } catch(Exception $e) {
            error_log("Save photo tour error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to save photo tour: ' . $e->getMessage()];
        }
    }

    public function getPhotoTour($havenId) {
        try {
            error_log("Getting photo tour for haven $havenId");

            $query = "SELECT id, category, image_name as name, image_data, file_path, display_order
                     FROM photo_tour
                     WHERE haven_id = ?
                     ORDER BY category, display_order";

            $images = $this->db->queryWithColumns($query, [$havenId]);

            // Use file_path if available (MUCH FASTER), otherwise fallback to Base64
            foreach ($images as &$image) {
                if (!empty($image['file_path'])) {
                    // Use file path - browser loads directly, much faster!
                    $image['data'] = $image['file_path'];
                    unset($image['image_data']); // Don't send huge Base64 to browser
                } else if (!empty($image['image_data'])) {
                    // Fallback to Base64 for images not yet converted
                    $image['data'] = $image['image_data'];
                }
                // Remove file_path from response (not needed by frontend)
                unset($image['file_path']);
            }

            error_log("Found " . count($images) . " photo tour images");

            return [
                'success' => true,
                'images' => $images,
                'count' => count($images)
            ];

        } catch(Exception $e) {
            error_log("Get photo tour error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get photo tour'];
        }
    }

    public function getPhotoTourByCategory($havenId, $category = null) {
        try {
            if ($category) {
                $query = "SELECT id, category, image_name as name, image_data, file_path, display_order
                         FROM photo_tour
                         WHERE haven_id = ? AND category = ?
                         ORDER BY display_order";
                $images = $this->db->queryWithColumns($query, [$havenId, $category]);

                // Use file_path if available (MUCH FASTER)
                foreach ($images as &$image) {
                    if (!empty($image['file_path'])) {
                        $image['data'] = $image['file_path'];
                        unset($image['image_data']);
                    } else if (!empty($image['image_data'])) {
                        $image['data'] = $image['image_data'];
                    }
                    unset($image['file_path']);
                }
            } else {
                // Get all categories grouped
                $query = "SELECT category, COUNT(*) as count
                         FROM photo_tour
                         WHERE haven_id = ?
                         GROUP BY category
                         ORDER BY category";
                $categories = $this->db->queryWithColumns($query, [$havenId]);

                return [
                    'success' => true,
                    'categories' => $categories
                ];
            }

            return [
                'success' => true,
                'images' => $images,
                'count' => count($images)
            ];

        } catch(Exception $e) {
            error_log("Get photo tour by category error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get photo tour'];
        }
    }
}

// Handle API requests
try {
    $havensAPI = new HavensAPI();
    $method = $_SERVER['REQUEST_METHOD'];

    // Check for action in GET, POST, or JSON body
    $jsonData = json_decode(file_get_contents('php://input'), true);
    $action = $_GET['action'] ?? $_POST['action'] ?? ($jsonData['action'] ?? '');

    error_log("API Request - Method: $method, Action: $action");
    error_log("GET params: " . json_encode($_GET));
    error_log("JSON data: " . json_encode($jsonData));

    // Check authentication for write operations - temporarily disabled
    /*
    if (in_array($action, ['update', 'upload_image', 'delete_image'])) {
        $authCheck = $havensAPI->auth->requireRole(['owner']);
        if (!$authCheck['success']) {
            echo json_encode(['success' => false, 'message' => 'Access denied. Owner privileges required.']);
            exit;
        }
    }
    */

    $switchKey = $method . ':' . $action;
    error_log("Switch key: $switchKey");

    switch ($switchKey) {
        case 'GET:list':
            // Check if we should include deleted havens (for dashboard)
            $includeDeleted = isset($_GET['include_deleted']) && $_GET['include_deleted'] === 'true';

            // Check if we should filter by owner_id (for partner dashboard)
            $ownerId = isset($_GET['owner_id']) && !empty($_GET['owner_id']) ? (int)$_GET['owner_id'] : null;

            $result = $havensAPI->getAllHavens($includeDeleted, $ownerId);
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'GET:details':
            $id = $_GET['id'] ?? '';
            if (empty($id)) {
                ob_clean();
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }
            $result = $havensAPI->getHavenById($id);
            ob_clean(); // Clear any stray output before sending JSON
            header('Content-Type: application/json');
            echo json_encode($result);
            ob_end_flush();
            exit;

        case 'GET:check_availability':
            error_log("============ CHECK_AVAILABILITY ENDPOINT HIT ============");
            $checkin = $_GET['checkin'] ?? '';
            $checkout = $_GET['checkout'] ?? '';
            $checkinTime = $_GET['checkin_time'] ?? null;
            error_log("Checkin: $checkin, Checkout: $checkout, Time: $checkinTime");
            if (empty($checkin) || empty($checkout)) {
                echo json_encode(['success' => false, 'message' => 'Check-in and check-out dates are required']);
                exit;
            }
            $result = $havensAPI->checkAvailability($checkin, $checkout, $checkinTime);
            error_log("Result from checkAvailability: " . json_encode($result));
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'POST:update':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $id = $data['id'] ?? '';
            if (empty($id)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }
            $result = $havensAPI->updateHaven($id, $data);
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'POST:upload_image':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $imageData = $data['image_data'] ?? null;

            if (empty($havenId) || !$imageData) {
                echo json_encode(['success' => false, 'message' => 'Haven ID and image data are required']);
                exit;
            }

            $result = $havensAPI->uploadImage($havenId, $imageData);
            echo json_encode($result);
            exit;

        case 'POST:delete_image':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $imageId = $data['image_id'] ?? '';

            if (empty($havenId) || empty($imageId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID and image ID are required']);
                exit;
            }

            $result = $havensAPI->deleteImage($havenId, $imageId);
            echo json_encode($result);
            exit;

        case 'POST:create':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            if (empty($data)) {
                echo json_encode(['success' => false, 'message' => 'Haven data is required']);
                exit;
            }
            $result = $havensAPI->createHaven($data);
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'POST:delete':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }
            $result = $havensAPI->deleteHaven($havenId);
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'POST:update_status':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $status = $data['status'] ?? '';
            if (empty($havenId) || empty($status)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID and status are required']);
                exit;
            }
            $result = $havensAPI->updateHavenStatus($havenId, $status);
            ob_clean(); // Clear any stray output
            echo json_encode($result);
            exit;

        case 'POST:toggle_promo':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $activate = $data['activate'] ?? false;
            $originalPrice = $data['original_price'] ?? 2000;
            $durationHours = $data['duration_hours'] ?? 24;

            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }

            $result = $havensAPI->togglePromo($havenId, $activate, $originalPrice, $durationHours);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'GET:blocked_dates':
            $havenId = $_GET['haven_id'] ?? '';
            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }
            $result = $havensAPI->getBlockedDates($havenId);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'POST:block_dates':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $startDate = $data['start_date'] ?? '';
            $endDate = $data['end_date'] ?? '';
            $reason = $data['reason'] ?? null;
            $userId = $_SESSION['user_id'] ?? null;

            if (empty($havenId) || empty($startDate) || empty($endDate)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID, start date, and end date are required']);
                exit;
            }

            $result = $havensAPI->addBlockedDateRange($havenId, $startDate, $endDate, $reason, $userId);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'POST:unblock_dates':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $blockId = $data['block_id'] ?? '';

            if (empty($blockId)) {
                echo json_encode(['success' => false, 'message' => 'Block ID is required']);
                exit;
            }

            $result = $havensAPI->removeBlockedDateRange($blockId);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'POST:update_checkin_times':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $checkin6h = $data['checkin_6h'] ?? '';
            $checkin10h = $data['checkin_10h'] ?? '';
            $checkin21h = $data['checkin_21h'] ?? '';

            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }

            $result = $havensAPI->updateCheckInTimes($havenId, $checkin6h, $checkin10h, $checkin21h);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'POST:save_photo_tour':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $havenId = $data['haven_id'] ?? '';
            $images = $data['images'] ?? [];

            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }

            $result = $havensAPI->savePhotoTour($havenId, $images);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'GET:get_photo_tour':
            $havenId = $_GET['haven_id'] ?? '';

            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }

            $result = $havensAPI->getPhotoTour($havenId);
            ob_clean();
            echo json_encode($result);
            exit;

        case 'GET:get_photo_tour_by_category':
            $havenId = $_GET['haven_id'] ?? '';
            $category = $_GET['category'] ?? null;

            if (empty($havenId)) {
                echo json_encode(['success' => false, 'message' => 'Haven ID is required']);
                exit;
            }

            $result = $havensAPI->getPhotoTourByCategory($havenId, $category);
            ob_clean();
            echo json_encode($result);
            exit;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            break;
    }

} catch(Exception $e) {
    error_log("Havens API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>