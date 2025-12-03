<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

// Update all havens with empty status to 'available'
try {
    $result = $db->execute("UPDATE havens SET status = 'available' WHERE status = '' OR status IS NULL");
    echo "✅ Updated havens status to 'available'\n";

    // Check the result
    $havens = $db->queryWithColumns("SELECT id, name, status FROM havens");
    echo "\n📊 Current havens status:\n";
    foreach ($havens as $haven) {
        echo "  Haven {$haven['id']}: {$haven['name']} - Status: {$haven['status']}\n";
    }
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
