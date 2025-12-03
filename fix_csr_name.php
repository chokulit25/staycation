<?php
require_once 'php/includes/Database.php';

$db = new Database();

echo "=== Current CSR Users ===\n";
$csrs = $db->queryWithColumns("SELECT id, full_name, email, role FROM users WHERE role = 'csr' OR id = 2");
echo "<pre>";
print_r($csrs);
echo "</pre>";

echo "\n\n=== Updating CSR user full_name ===\n";
$db->execute("UPDATE users SET full_name = 'CSR Team Lead' WHERE id = 2 AND role = 'csr'", []);
echo "Updated!\n";

echo "\n\n=== After Update ===\n";
$csrs = $db->queryWithColumns("SELECT id, full_name, email, role FROM users WHERE role = 'csr' OR id = 2");
echo "<pre>";
print_r($csrs);
echo "</pre>";
?>
