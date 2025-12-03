<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Deliverables Workflow</h2>";

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    echo "<h3>1. Check if deliverables table has data:</h3>";
    $deliverables = $db->query("SELECT * FROM deliverables");

    if (empty($deliverables)) {
        echo "<p style='color: red;'>❌ No deliverables found in the table. CSR hasn't saved any deliverables yet.</p>";
    } else {
        echo "<p style='color: green;'>✅ Found " . count($deliverables) . " deliverable(s)</p>";
        echo "<table border='1' cellpadding='10'>";
        echo "<tr><th>ID</th><th>Booking ID</th><th>Item Name</th><th>Price</th><th>Quantity</th><th>Status</th><th>Created At</th></tr>";
        foreach ($deliverables as $item) {
            echo "<tr>";
            echo "<td>" . htmlspecialchars($item[0]) . "</td>";
            echo "<td>" . htmlspecialchars($item[1]) . "</td>";
            echo "<td>" . htmlspecialchars($item[2]) . "</td>";
            echo "<td>" . htmlspecialchars($item[3]) . "</td>";
            echo "<td>" . htmlspecialchars($item[4]) . "</td>";
            echo "<td>" . htmlspecialchars($item[5]) . "</td>";
            echo "<td>" . htmlspecialchars($item[7]) . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    }

    echo "<h3>2. Test Deliverables API (GET today's deliverables):</h3>";
    $_GET['action'] = 'today';
    ob_start();
    include __DIR__ . '/php/api/deliverables.php';
    $apiResponse = ob_get_clean();

    echo "<p>API Response:</p>";
    echo "<pre>" . htmlspecialchars($apiResponse) . "</pre>";

    $json = json_decode($apiResponse, true);
    if ($json && isset($json['success'])) {
        if ($json['success']) {
            echo "<p style='color: green;'>✅ API returned success</p>";
            if (isset($json['data']) && !empty($json['data'])) {
                echo "<p>Found " . count($json['data']) . " booking(s) with deliverables</p>";
            } else {
                echo "<p style='color: orange;'>⚠️ API returned success but no data</p>";
            }
        } else {
            echo "<p style='color: red;'>❌ API returned error: " . $json['message'] . "</p>";
        }
    }

    echo "<h3>3. Manual test - Insert a sample deliverable:</h3>";

    // Get first booking
    $bookings = $db->query("SELECT booking_id FROM bookings LIMIT 1");
    if (!empty($bookings)) {
        $bookingId = $bookings[0][0];
        echo "<p>Using booking ID: <strong>$bookingId</strong></p>";

        // Insert test deliverable
        $db->execute(
            "INSERT INTO deliverables (booking_id, item_name, item_price, quantity, status) VALUES (?, ?, ?, ?, 'pending')",
            [$bookingId, 'Pool Pass', 150.00, 1]
        );

        echo "<p style='color: green;'>✅ Inserted test deliverable (Pool Pass) for booking $bookingId</p>";
        echo "<p><a href='admin/guest-assistance.html'>Go to Guest Assistance Dashboard to check</a></p>";
    } else {
        echo "<p style='color: red;'>❌ No bookings found to test with</p>";
    }

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
?>
