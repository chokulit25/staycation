<?php
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI('localhost', 'root', '', 'staycation_haven');

echo "<h2>All Bookings for Haven 9</h2>";
$bookings = $db->queryWithColumns("SELECT booking_id, haven_id, check_in_date, check_out_date, status, created_at FROM bookings WHERE haven_id = '9' ORDER BY check_in_date DESC");

echo "<pre>";
print_r($bookings);
echo "</pre>";

echo "<h2>Bookings for November 7, 2025</h2>";
$nov7 = $db->queryWithColumns("SELECT booking_id, haven_id, check_in_date, check_out_date, status FROM bookings WHERE haven_id = '9' AND check_in_date = '2025-11-07'");

echo "<pre>";
print_r($nov7);
echo "</pre>";

echo "<h2>Bookings overlapping November 7, 2025</h2>";
$overlap = $db->queryWithColumns("SELECT booking_id, haven_id, check_in_date, check_out_date, status FROM bookings WHERE haven_id = '9' AND NOT (check_out_date < '2025-11-07' OR check_in_date > '2025-11-07')");

echo "<pre>";
print_r($overlap);
echo "</pre>";
