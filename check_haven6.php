<?php
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== Checking Haven 6 Status ===\n";
$haven = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 6");
print_r($haven);

echo "\n\n=== All Havens (Active) ===\n";
$active = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE status != 'deleted'");
print_r($active);

echo "\n\n=== All Havens (Including Deleted) ===\n";
$all = $db->queryWithColumns("SELECT id, name, status FROM havens");
print_r($all);
?>
