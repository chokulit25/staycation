<?php
// Test API directly
require_once 'php/api/cleaner.php';

echo "<h1>Testing Cleaner API</h1>";

$api = new CleanerAPI();

// Test with jane's cleaner ID (3)
echo "<h2>Testing get_cleaning_tasks with cleaner_id=3 (jane)</h2>";
$result = $api->getCleaningTasks(3);
echo "<pre>";
print_r($result);
echo "</pre>";

// Test without cleaner filter
echo "<h2>Testing get_cleaning_tasks without cleaner filter</h2>";
$result2 = $api->getCleaningTasks(null);
echo "<pre>";
print_r($result2);
echo "</pre>";

// Check the booking directly
echo "<h2>Direct database query for BK8637</h2>";
require_once 'php/db/MySQLCLI.php';
$db = new MySQLCLI();
$booking = $db->query("SELECT booking_id, guest_name, haven_id, status, cleaning_status, assigned_cleaner_id, check_out_date FROM bookings WHERE booking_id = ?", ['BK8637']);
echo "<pre>";
print_r($booking);
echo "</pre>";

// Check all bookings with cleaning status
echo "<h2>All bookings with cleaning_status (not completed)</h2>";
$bookings = $db->query("SELECT booking_id, guest_name, status, cleaning_status, assigned_cleaner_id, check_out_date FROM bookings WHERE cleaning_status != 'completed' OR cleaning_status IS NULL ORDER BY booking_id DESC LIMIT 10", []);
echo "<pre>";
print_r($bookings);
echo "</pre>";
?>
