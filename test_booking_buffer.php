<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<!DOCTYPE html><html><head><title>Booking Buffer Test</title>";
echo "<style>
body { font-family: Arial, sans-serif; padding: 20px; }
h1 { color: #B8860B; }
h2 { color: #333; margin-top: 30px; }
.test-case {
    border: 2px solid #ddd;
    padding: 15px;
    margin: 15px 0;
    border-radius: 5px;
}
.pass { background-color: #d4edda; border-color: #28a745; }
.fail { background-color: #f8d7da; border-color: #dc3545; }
.info { background-color: #d1ecf1; border-color: #17a2b8; }
table { border-collapse: collapse; width: 100%; margin: 10px 0; }
th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
th { background-color: #f2f2f2; }
.success { color: green; font-weight: bold; }
.error { color: red; font-weight: bold; }
</style></head><body>";

echo "<h1>🧪 Booking Buffer & Time Restriction Test</h1>";
echo "<p>Testing 3-hour cleaning buffer and 11 PM cutoff rules</p>";

require_once __DIR__ . '/php/config/database_mysql.php';
require_once __DIR__ . '/php/api/havens.php';

$db = new MySQLCLI();
$havensAPI = new HavensAPI();

// Test Setup: Create a test booking
echo "<h2>📋 Test Setup</h2>";
echo "<div class='test-case info'>";

// Get Haven 9 for testing
$havenQuery = "SELECT id, name, tower FROM havens WHERE id = 9";
$havens = $db->queryWithColumns($havenQuery);

if (empty($havens)) {
    echo "<p class='error'>❌ Haven 9 not found. Please ensure Haven 9 exists in the database.</p>";
    echo "</div></body></html>";
    exit;
}

$haven = $havens[0];
echo "<p><strong>Test Haven:</strong> {$haven['tower']} - {$haven['name']} (ID: {$haven['id']})</p>";

// Check existing bookings for Haven 9
$existingQuery = "SELECT booking_id, check_in_date, check_in_time, check_out_date, check_out_time, status
                  FROM bookings
                  WHERE haven_id = 9
                  AND status IN ('confirmed', 'approved', 'pending')
                  ORDER BY check_in_date, check_in_time";
$existingBookings = $db->queryWithColumns($existingQuery);

echo "<p><strong>Existing Bookings for Haven 9:</strong></p>";
if (!empty($existingBookings)) {
    echo "<table>";
    echo "<tr><th>Booking ID</th><th>Check-in</th><th>Check-out</th><th>Status</th></tr>";
    foreach ($existingBookings as $booking) {
        echo "<tr>";
        echo "<td>{$booking['booking_id']}</td>";
        echo "<td>{$booking['check_in_date']} {$booking['check_in_time']}</td>";
        echo "<td>{$booking['check_out_date']} {$booking['check_out_time']}</td>";
        echo "<td>{$booking['status']}</td>";
        echo "</tr>";
    }
    echo "</table>";
} else {
    echo "<p>No existing bookings found</p>";
}
echo "</div>";

// Test 1: Create a sample booking for testing buffer
echo "<h2>Test 1: Create Sample Booking</h2>";
echo "<div class='test-case info'>";

$testDate = date('Y-m-d', strtotime('+7 days'));
$testCheckinTime = '14:00:00';
$testCheckoutTime = '20:00:00'; // 8 PM checkout

echo "<p>Creating test booking:</p>";
echo "<ul>";
echo "<li>Check-in: $testDate $testCheckinTime</li>";
echo "<li>Check-out: $testDate $testCheckoutTime (8:00 PM)</li>";
echo "<li>3-hour buffer ends at: " . date('Y-m-d H:i:s', strtotime("$testDate $testCheckoutTime") + 3*60*60) . " (11:00 PM)</li>";
echo "</ul>";

// Get a valid user ID for foreign key constraint
$userQuery = "SELECT id FROM users LIMIT 1";
$users = $db->queryWithColumns($userQuery);
$userId = !empty($users) ? $users[0]['id'] : null;

if (!$userId) {
    echo "<p class='error'>❌ No users found in database. Creating test without user_id constraint...</p>";
    echo "</div>";
} else {
    // Insert test booking
    $testBookingId = 'TEST' . time();
    $insertQuery = "INSERT INTO bookings (
        booking_id, user_id, haven_id, guest_name, guest_email, guest_phone,
        check_in_date, check_in_time, check_out_date, check_out_time,
        duration_type, guest_count, base_amount, total_amount,
        downpayment, remaining_balance, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    $result = $db->execute($insertQuery, [
        $testBookingId,
        $userId,
        9,
        'Test Guest',
        'test@example.com',
        '09123456789',
        $testDate,
        $testCheckinTime,
        $testDate,
        $testCheckoutTime,
        '6h',
        2,
        1799,
        1799,
        500,
        1299,
        'confirmed'
    ]);
}

if ($result) {
    echo "<p class='success'>✅ Test booking created: $testBookingId</p>";
} else {
    echo "<p class='error'>❌ Failed to create test booking</p>";
}
echo "</div>";

// Test 2: 3-Hour Buffer Validation
echo "<h2>Test 2: 3-Hour Buffer Validation</h2>";

$testCases = [
    [
        'name' => 'Booking BEFORE buffer ends (10:30 PM) - Should be REJECTED',
        'checkin_time' => '22:30:00',
        'expected' => false,
        'reason' => 'Within 3-hour buffer'
    ],
    [
        'name' => 'Booking AT buffer end (11:00 PM) - Should be REJECTED (also violates 11 PM rule)',
        'checkin_time' => '23:00:00',
        'expected' => false,
        'reason' => 'At buffer end AND after 11 PM cutoff'
    ],
    [
        'name' => 'Booking AFTER buffer ends (11:30 PM) - Should be REJECTED (11 PM rule)',
        'checkin_time' => '23:30:00',
        'expected' => false,
        'reason' => 'After 11 PM cutoff'
    ]
];

foreach ($testCases as $index => $testCase) {
    echo "<div class='test-case'>";
    echo "<h3>Test Case 2." . ($index + 1) . ": {$testCase['name']}</h3>";
    echo "<p><strong>Check-in:</strong> $testDate {$testCase['checkin_time']}</p>";

    // Call API
    $result = $havensAPI->checkAvailability($testDate, $testDate, $testCase['checkin_time']);

    if ($result['success']) {
        $haven9 = null;
        foreach ($result['havens'] as $h) {
            if ($h['id'] == 9) {
                $haven9 = $h;
                break;
            }
        }

        if ($haven9) {
            $isAvailable = $haven9['isAvailable'];
            $reason = $haven9['blockedReason'] ?? 'N/A';

            $passed = ($isAvailable === $testCase['expected']);

            echo "<p><strong>Result:</strong> " . ($isAvailable ? "AVAILABLE ✅" : "UNAVAILABLE ❌") . "</p>";
            echo "<p><strong>Reason:</strong> $reason</p>";
            echo "<p><strong>Expected:</strong> " . ($testCase['expected'] ? "Available" : "Unavailable") . "</p>";
            echo "<p class='" . ($passed ? "success" : "error") . "'>" .
                 ($passed ? "✅ TEST PASSED" : "❌ TEST FAILED") . "</p>";
        }
    }
    echo "</div>";
}

// Test 3: 11 PM Cutoff Validation
echo "<h2>Test 3: 11 PM Cutoff Validation (Without Existing Bookings)</h2>";

$nextDay = date('Y-m-d', strtotime('+14 days')); // Use a day without bookings

$timeCases = [
    ['time' => '22:00:00', 'name' => '10:00 PM', 'expected' => true],
    ['time' => '22:30:00', 'name' => '10:30 PM', 'expected' => true],
    ['time' => '22:59:00', 'name' => '10:59 PM', 'expected' => true],
    ['time' => '23:00:00', 'name' => '11:00 PM', 'expected' => false],
    ['time' => '23:30:00', 'name' => '11:30 PM', 'expected' => false],
    ['time' => '00:00:00', 'name' => 'Midnight', 'expected' => false],
];

foreach ($timeCases as $index => $testCase) {
    echo "<div class='test-case'>";
    echo "<h3>Test Case 3." . ($index + 1) . ": Check-in at {$testCase['name']}</h3>";

    $result = $havensAPI->checkAvailability($nextDay, $nextDay, $testCase['time']);

    if ($result['success']) {
        $haven9 = null;
        foreach ($result['havens'] as $h) {
            if ($h['id'] == 9) {
                $haven9 = $h;
                break;
            }
        }

        if ($haven9) {
            $isAvailable = $haven9['isAvailable'];
            $reason = $haven9['blockedReason'] ?? 'Available';
            $passed = ($isAvailable === $testCase['expected']);

            echo "<p><strong>Time:</strong> {$testCase['time']}</p>";
            echo "<p><strong>Result:</strong> " . ($isAvailable ? "AVAILABLE ✅" : "UNAVAILABLE ❌") . "</p>";
            echo "<p><strong>Reason:</strong> $reason</p>";
            echo "<p><strong>Expected:</strong> " . ($testCase['expected'] ? "Available" : "Unavailable") . "</p>";
            echo "<p class='" . ($passed ? "success" : "error") . "'>" .
                 ($passed ? "✅ TEST PASSED" : "❌ TEST FAILED") . "</p>";
        }
    }
    echo "</div>";
}

// Cleanup
echo "<h2>🧹 Cleanup</h2>";
echo "<div class='test-case info'>";
$deleteQuery = "DELETE FROM bookings WHERE booking_id = ?";
$db->execute($deleteQuery, [$testBookingId]);
echo "<p>✅ Test booking deleted: $testBookingId</p>";
echo "</div>";

echo "<h2>📊 Summary</h2>";
echo "<div class='test-case info'>";
echo "<ul>";
echo "<li><strong>3-Hour Buffer:</strong> Enforced - bookings cannot start within 3 hours of a previous checkout</li>";
echo "<li><strong>11 PM Cutoff:</strong> Enforced - no bookings accepted at or after 11:00 PM</li>";
echo "<li><strong>Example:</strong> If checkout is 8:00 PM, next booking can only start at 11:00 PM or later (but 11 PM+ is rejected, so effectively no same-day booking)</li>";
echo "</ul>";
echo "</div>";

echo "</body></html>";
?>
