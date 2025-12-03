<?php
require_once 'php/includes/Database.php';

$db = new Database();

echo "=== Checking Haven 6 Status ===\n";
$haven = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 12 OR name LIKE '%haven6%'");
echo "<pre>";
print_r($haven);
echo "</pre>";

echo "\n\n=== Updating Haven 6 to 'deleted' ===\n";
$db->execute("UPDATE havens SET status = 'deleted' WHERE id = 12", []);
echo "Updated!\n";

echo "\n\n=== After Update ===\n";
$haven = $db->queryWithColumns("SELECT id, name, status FROM havens WHERE id = 12 OR name LIKE '%haven6%'");
echo "<pre>";
print_r($haven);
echo "</pre>";
?>
