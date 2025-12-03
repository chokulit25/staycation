<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== HAVENS TABLE COLUMNS (in order) ===\n\n";

$result = $db->queryWithColumns('SHOW COLUMNS FROM havens', []);
foreach($result as $i => $row) {
    echo ($i + 1) . ". " . $row['col1'] . "\n";
}
?>
