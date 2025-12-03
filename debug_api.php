<?php
header('Content-Type: text/plain');
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== Direct Database Query ===\n";
$all = $db->queryWithColumns("SELECT id, name, status FROM havens ORDER BY id");
foreach ($all as $haven) {
    echo "ID: {$haven['id']}, Name: {$haven['name']}, Status: {$haven['status']}\n";
}

echo "\n=== Active Havens Query (status != 'deleted') ===\n";
$active = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE status != 'deleted' ORDER BY id");
foreach ($active as $haven) {
    echo "ID: {$haven['id']}, Name: {$haven['name']}, Status: {$haven['status']}\n";
}

echo "\n=== API Response Simulation ===\n";
$query = "SELECT * FROM havens WHERE status != 'deleted' ORDER BY tower, floor, name";
$havens = $db->queryWithColumns($query);
echo "Count: " . count($havens) . "\n";
foreach ($havens as $haven) {
    echo "ID: {$haven['id']}, Name: {$haven['name']}, Status: {$haven['status']}\n";
}
?>
