<?php
/**
 * Test script to verify guest_facebook column exists and check data
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Check if column exists
    echo "<h2>Checking guest_facebook column...</h2>";
    $checkQuery = "SHOW COLUMNS FROM bookings LIKE 'guest_facebook'";
    $result = $db->queryWithColumns($checkQuery);

    if ($result && count($result) > 0) {
        echo "✅ Column 'guest_facebook' EXISTS<br><br>";
        echo "<pre>";
        print_r($result[0]);
        echo "</pre><br>";
    } else {
        echo "❌ Column 'guest_facebook' DOES NOT EXIST<br>";
        echo "Please run add_guest_facebook_column.php first!<br>";
        exit;
    }

    // Check recent bookings
    echo "<h2>Recent Bookings with Facebook data:</h2>";
    $bookingsQuery = "SELECT booking_id, guest_name, guest_email, guest_phone, guest_facebook, created_at
                      FROM bookings
                      ORDER BY created_at DESC
                      LIMIT 10";
    $bookings = $db->queryWithColumns($bookingsQuery);

    if ($bookings) {
        echo "<table border='1' cellpadding='10' style='border-collapse: collapse;'>";
        echo "<tr>
                <th>Booking ID</th>
                <th>Guest Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Facebook</th>
                <th>Created At</th>
              </tr>";

        foreach ($bookings as $booking) {
            $facebook = $booking['guest_facebook'] ?: '<span style="color: red;">NULL/Empty</span>';
            echo "<tr>
                    <td>{$booking['booking_id']}</td>
                    <td>{$booking['guest_name']}</td>
                    <td>{$booking['guest_email']}</td>
                    <td>{$booking['guest_phone']}</td>
                    <td>{$facebook}</td>
                    <td>{$booking['created_at']}</td>
                  </tr>";
        }
        echo "</table>";
    }

    echo "<br><hr><br>";
    echo "<h3>What this means:</h3>";
    echo "<ul>";
    echo "<li>If Facebook column shows NULL/Empty for all bookings: These bookings were created BEFORE the Facebook field was added</li>";
    echo "<li>You need to create a NEW booking to test the Facebook field</li>";
    echo "<li>Go to booking page and make a new booking WITH Facebook field filled in</li>";
    echo "</ul>";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage();
}
?>
