<?php
// Database Fix Script
// Access this at: http://staycationhaven.local/fix_database.php

echo "<h2>StaycationHaven Database Fix Script</h2>";

require_once 'php/config/database_mysql.php';

try {
    $db = new MySQLCLI();
    echo "<h3>Checking and Fixing Database Structure...</h3>";

    // Check if bookings table exists
    $result = $db->query("SHOW TABLES LIKE 'bookings'");

    if (empty($result)) {
        echo "❌ Bookings table does not exist. Creating it...<br>";

        // Create bookings table
        $createTable = "
        CREATE TABLE `bookings` (
          `id` int(11) NOT NULL AUTO_INCREMENT,
          `booking_id` varchar(20) NOT NULL,
          `user_id` int(11) DEFAULT 1,
          `haven_id` int(11) NOT NULL,
          `guest_name` varchar(255) NOT NULL,
          `guest_email` varchar(255) NOT NULL,
          `guest_phone` varchar(20) NOT NULL,
          `check_in_date` date NOT NULL,
          `check_in_time` time NOT NULL DEFAULT '14:00:00',
          `check_out_date` date NOT NULL,
          `check_out_time` time NOT NULL DEFAULT '12:00:00',
          `duration_type` enum('6h','10h','21h') NOT NULL DEFAULT '21h',
          `guest_count` int(11) NOT NULL DEFAULT 1,
          `base_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
          `extra_guest_fee` decimal(10,2) NOT NULL DEFAULT 0.00,
          `security_deposit` decimal(10,2) NOT NULL DEFAULT 0.00,
          `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
          `downpayment` decimal(10,2) NOT NULL DEFAULT 0.00,
          `remaining_balance` decimal(10,2) NOT NULL DEFAULT 0.00,
          `special_requests` text,
          `payment_proof` longtext,
          `status` enum('pending','pending_verification','approved','rejected','confirmed','checked_in','checked_out','cancelled') DEFAULT 'pending_verification',
          `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          UNIQUE KEY `booking_id` (`booking_id`),
          KEY `haven_id` (`haven_id`),
          KEY `status` (`status`),
          KEY `check_in_date` (`check_in_date`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

        $db->execute($createTable);
        echo "✅ Bookings table created successfully!<br>";

    } else {
        echo "✅ Bookings table exists.<br>";

        // Check table structure
        $columns = $db->query("DESCRIBE bookings");
        echo "<h4>Current table structure:</h4><ul>";

        $hasPaymentProof = false;
        $columnNames = [];

        foreach ($columns as $column) {
            $columnNames[] = $column[0];
            if ($column[0] === 'payment_proof') {
                $hasPaymentProof = true;
            }
            echo "<li>{$column[0]} - {$column[1]}</li>";
        }
        echo "</ul>";

        // Add missing columns
        if (!$hasPaymentProof) {
            echo "❌ payment_proof column missing. Adding it...<br>";
            $db->execute("ALTER TABLE `bookings` ADD COLUMN `payment_proof` LONGTEXT NULL AFTER `special_requests`");
            echo "✅ payment_proof column added!<br>";
        }

        // Check if status enum has pending_verification
        $statusColumn = null;
        foreach ($columns as $column) {
            if ($column[0] === 'status') {
                $statusColumn = $column[1];
                break;
            }
        }

        if ($statusColumn && strpos($statusColumn, 'pending_verification') === false) {
            echo "❌ Status enum missing 'pending_verification'. Updating...<br>";
            $db->execute("ALTER TABLE `bookings` MODIFY COLUMN `status` ENUM('pending','pending_verification','approved','rejected','confirmed','checked_in','checked_out','cancelled') DEFAULT 'pending_verification'");
            echo "✅ Status enum updated!<br>";
        }
    }

    // Test booking creation
    echo "<h3>Testing Booking Creation...</h3>";

    // Try to insert a test booking
    $testData = [
        'booking_id' => 'TEST' . time(),
        'user_id' => 1,
        'haven_id' => 1,
        'guest_name' => 'Test User',
        'guest_email' => 'test@example.com',
        'guest_phone' => '09123456789',
        'check_in_date' => '2025-01-01',
        'check_in_time' => '14:00:00',
        'check_out_date' => '2025-01-02',
        'check_out_time' => '12:00:00',
        'duration_type' => '21h',
        'guest_count' => 2,
        'base_amount' => 2500.00,
        'extra_guest_fee' => 0.00,
        'security_deposit' => 1000.00,
        'total_amount' => 2500.00,
        'downpayment' => 500.00,
        'remaining_balance' => 2000.00,
        'special_requests' => 'Test booking',
        'payment_proof' => 'test_data',
        'status' => 'pending_verification'
    ];

    $query = "INSERT INTO bookings (
        booking_id, user_id, haven_id, guest_name, guest_email, guest_phone,
        check_in_date, check_in_time, check_out_date, check_out_time,
        duration_type, guest_count, base_amount, extra_guest_fee,
        security_deposit, total_amount, downpayment, remaining_balance,
        special_requests, payment_proof, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    try {
        $insertId = $db->insert($query, array_values($testData));
        if ($insertId > 0) {
            echo "✅ Test booking created successfully! ID: {$insertId}<br>";

            // Clean up test booking
            $db->execute("DELETE FROM bookings WHERE booking_id = ?", [$testData['booking_id']]);
            echo "✅ Test booking cleaned up.<br>";
        } else {
            echo "❌ Failed to create test booking.<br>";
        }
    } catch (Exception $e) {
        echo "❌ Error creating test booking: " . $e->getMessage() . "<br>";
    }

    echo "<hr>";
    echo "<h3>✅ Database Fix Complete!</h3>";
    echo "<p>The booking table should now work properly. Try submitting a booking again.</p>";

} catch (Exception $e) {
    echo "❌ Database Error: " . $e->getMessage() . "<br>";
}

echo "<p><a href='booking.html?haven=4&checkin=2025-09-29&checkout=2025-09-29&checkinTime=9%3A00+AM&checkoutTime=3%3A00+PM&nextDay=false&duration=6+hours&stayType=6h&adults=1&children=0&infants=0'>← Back to Booking Form</a></p>";
?>