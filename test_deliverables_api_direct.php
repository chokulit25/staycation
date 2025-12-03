<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Deliverables API Query</h2>";

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    echo "<h3>1. Running the exact query from the API:</h3>";

    $query = "SELECT
                d.id,
                d.booking_id,
                d.item_name,
                d.item_price,
                d.quantity,
                d.status,
                b.haven_id,
                b.haven_name,
                b.guest_name,
                b.check_in_date,
                b.check_in_time,
                b.check_out_date,
                b.check_out_time
              FROM deliverables d
              INNER JOIN bookings b ON d.booking_id = b.booking_id
              WHERE d.status = 'pending'
              ORDER BY b.check_in_date, b.haven_name, d.item_name";

    echo "<p>Query:</p><pre>" . htmlspecialchars($query) . "</pre>";

    $deliverables = $db->queryWithColumns($query, []);

    echo "<h3>2. Results:</h3>";
    if (empty($deliverables)) {
        echo "<p style='color: red;'>❌ Query returned no results</p>";
    } else {
        echo "<p style='color: green;'>✅ Found " . count($deliverables) . " result(s)</p>";
        echo "<pre>";
        print_r($deliverables);
        echo "</pre>";
    }

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
?>
