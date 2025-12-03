<?php
require_once 'php/includes/Database.php';

$db = new Database();

echo "=== Checking Bookings Table ===\n";
$bookings = $db->queryWithColumns("SELECT booking_id, guest_name, assigned_cleaner_id, assigned_by_csr_id FROM bookings WHERE assigned_cleaner_id IS NOT NULL LIMIT 5");
print_r($bookings);

echo "\n\n=== Checking Cleaning History Table ===\n";
$history = $db->queryWithColumns("SELECT haven_name, cleaner_id, assigned_by_csr_id, completed_at FROM cleaning_history ORDER BY completed_at DESC LIMIT 5");
print_r($history);

echo "\n\n=== Checking Users Table (CSR) ===\n";
$csrs = $db->queryWithColumns("SELECT id, full_name, email, role FROM users WHERE role = 'csr'");
print_r($csrs);
?>
