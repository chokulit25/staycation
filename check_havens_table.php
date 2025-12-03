<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== HAVENS TABLE STRUCTURE ===\n\n";

$result = $db->queryWithColumns('DESCRIBE havens', []);
print_r($result);
?>
