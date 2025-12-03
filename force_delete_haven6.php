<?php
header('Content-Type: text/plain');
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== Forcing Haven 6 Deletion ===\n\n";

// Check current status
echo "Before:\n";
$before = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 6");
print_r($before);

// Force update to deleted
echo "\nUpdating...\n";
$result = $db->execute("UPDATE havens SET status = 'deleted' WHERE id = 6");
echo "Update result: " . ($result ? "SUCCESS" : "FAILED") . "\n";

// Verify
echo "\nAfter:\n";
$after = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 6");
print_r($after);

// Check what API will return
echo "\n=== What API will return (status != 'deleted') ===\n";
$apiResult = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE status != 'deleted' ORDER BY id");
echo "Count: " . count($apiResult) . "\n";
foreach ($apiResult as $h) {
    echo "  - ID {$h['id']}: {$h['name']} (status: {$h['status']})\n";
}

echo "\n✅ DONE - Refresh your dashboard (Ctrl+Shift+R for hard refresh)\n";
?>
