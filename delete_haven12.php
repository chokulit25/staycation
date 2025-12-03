<?php
header('Content-Type: text/plain');
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== Deleting Haven ID 12 (haven6) ===\n\n";

// Check current status
echo "Before:\n";
$before = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 12");
print_r($before);

// Update to deleted
echo "\nDeleting Haven 12...\n";
$result = $db->execute("UPDATE havens SET status = 'deleted' WHERE id = 12");
echo "Update result: " . ($result ? "SUCCESS" : "FAILED") . "\n";

// Verify
echo "\nAfter:\n";
$after = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 12");
print_r($after);

// Check active havens
echo "\n=== Active Havens (should NOT include haven6) ===\n";
$active = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE status = 'available' OR status = 'occupied' OR status = 'maintenance' ORDER BY id");
echo "Count: " . count($active) . "\n";
foreach ($active as $h) {
    echo "  - ID {$h['id']}: {$h['name']} (status: {$h['status']})\n";
}

echo "\n✅ DONE - Hard refresh dashboard (Ctrl+Shift+R)\n";
?>
