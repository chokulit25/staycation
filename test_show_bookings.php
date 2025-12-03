<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Bookings for Deliverables</h2>";

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    echo "<h3>1. All Bookings in Database:</h3>";
    $allBookings = $db->query("SELECT booking_id, guest_name, haven_id, check_in_date, status FROM bookings ORDER BY check_in_date DESC LIMIT 10");

    if (empty($allBookings)) {
        echo "<p style='color: red;'>❌ No bookings found in database</p>";
    } else {
        echo "<table border='1' cellpadding='10'>";
        echo "<tr><th>Booking ID</th><th>Guest Name</th><th>Haven ID</th><th>Check-in Date</th><th>Status</th></tr>";
        foreach ($allBookings as $booking) {
            echo "<tr>";
            echo "<td>" . htmlspecialchars($booking[0]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[1]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[2]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[3]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[4]) . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    }

    echo "<h3>2. Today's Date:</h3>";
    $today = date('Y-m-d');
    echo "<p>Today: <strong>$today</strong></p>";

    echo "<h3>3. Upcoming Bookings (check-in >= today, approved or pending_verification):</h3>";
    $upcomingBookings = $db->query("SELECT booking_id, guest_name, haven_id, check_in_date, status FROM bookings WHERE check_in_date >= ? AND (status = 'approved' OR status = 'pending_verification') ORDER BY check_in_date", [$today]);

    if (empty($upcomingBookings)) {
        echo "<p style='color: orange;'>⚠️ No upcoming bookings found with status 'approved' or 'pending_verification'</p>";
    } else {
        echo "<table border='1' cellpadding='10'>";
        echo "<tr><th>Booking ID</th><th>Guest Name</th><th>Haven ID</th><th>Check-in Date</th><th>Status</th></tr>";
        foreach ($upcomingBookings as $booking) {
            echo "<tr>";
            echo "<td>" . htmlspecialchars($booking[0]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[1]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[2]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[3]) . "</td>";
            echo "<td>" . htmlspecialchars($booking[4]) . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    }

    echo "<h3>4. Testing Bookings API:</h3>";
    $_GET['action'] = 'list';
    ob_start();
    include __DIR__ . '/php/api/bookings.php';
    $apiResponse = ob_get_clean();

    echo "<p>API Response:</p>";
    echo "<pre>" . htmlspecialchars($apiResponse) . "</pre>";

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
}
?>
