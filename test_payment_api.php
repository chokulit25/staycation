<?php
// Test payment collections API
require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Check if table exists
    $query = "SHOW TABLES LIKE 'payment_collections'";
    $result = $db->query($query);

    if (empty($result)) {
        echo "❌ Table 'payment_collections' does not exist!\n";
        echo "\nPlease run setup_payment_collections.php first\n";
    } else {
        echo "✅ Table 'payment_collections' exists\n";

        // Check table structure
        $query = "DESCRIBE payment_collections";
        $columns = $db->query($query);

        echo "\nTable structure:\n";
        foreach ($columns as $col) {
            echo "  - {$col['Field']} ({$col['Type']})\n";
        }
    }

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
