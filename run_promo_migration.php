<?php
// Run this file once to add promo fields to the database
// Access it via: http://localhost/StaycationHaven/run_promo_migration.php

require_once 'php/db.php';

try {
    $db = new Database();

    echo "<h2>Running Promo Fields Migration...</h2>";

    // Read and execute the migration SQL
    $sql = file_get_contents('database/migrations/add_promo_fields.sql');

    // Split by semicolon and execute each statement
    $statements = array_filter(array_map('trim', explode(';', $sql)));

    foreach ($statements as $statement) {
        if (empty($statement) || strpos($statement, '--') === 0) continue;

        echo "<p>Executing: " . substr($statement, 0, 100) . "...</p>";
        $db->query($statement);
    }

    echo "<h3 style='color: green;'>✓ Migration completed successfully!</h3>";
    echo "<p>Promo fields have been added to the havens table:</p>";
    echo "<ul>";
    echo "<li><strong>promo_active</strong> - Whether promo is active (0 or 1)</li>";
    echo "<li><strong>promo_original_price</strong> - Original price before discount (default: ₱2,000)</li>";
    echo "<li><strong>promo_end_time</strong> - When promo ends for countdown timer (default: 24 hours from now)</li>";
    echo "</ul>";
    echo "<p><a href='admin/owner-dashboard.html'>Go to Owner Dashboard</a> to activate promos!</p>";

} catch (Exception $e) {
    echo "<h3 style='color: red;'>✗ Migration failed!</h3>";
    echo "<p>Error: " . $e->getMessage() . "</p>";
}
?>
