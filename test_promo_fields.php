<?php
// Test if promo fields exist in database
require_once 'php/db.php';

try {
    $db = new Database();

    echo "<h2>Testing Promo Fields in Database</h2>";

    // Try to query promo fields
    $query = "SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens LIMIT 1";
    $result = $db->queryWithColumns($query);

    if ($result) {
        echo "<p style='color: green;'>✓ Promo fields exist in database!</p>";
        echo "<pre>";
        print_r($result);
        echo "</pre>";
    }

} catch (Exception $e) {
    echo "<p style='color: red;'>✗ Error: " . $e->getMessage() . "</p>";
    echo "<p>This likely means the database migration hasn't been run yet.</p>";
    echo "<p><strong>Solution:</strong> Visit <a href='run_promo_migration.php'>run_promo_migration.php</a> to add promo fields to the database.</p>";
}
?>
