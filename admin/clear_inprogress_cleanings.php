<?php
/**
 * Clear all in-progress cleaning statuses
 * This script resets all bookings with cleaning_status = 'in_progress' to 'pending'
 */

require_once '../php/config/database_mysql.php';

header('Content-Type: text/html; charset=utf-8');

try {
    $db = new MySQLCLI();

    echo "<h2>Clearing In-Progress Cleaning Statuses</h2>";

    // Check for bookings with in_progress status
    $checkQuery = "SELECT booking_id, guest_name, haven_id, cleaning_status FROM bookings WHERE cleaning_status = 'in_progress'";
    $inProgressTasks = $db->queryWithColumns($checkQuery);

    if (empty($inProgressTasks)) {
        echo "<p style='color: green;'>✅ No in-progress cleaning tasks found. All clear!</p>";
    } else {
        echo "<p>Found " . count($inProgressTasks) . " in-progress cleaning task(s):</p>";
        echo "<ul>";
        foreach ($inProgressTasks as $task) {
            echo "<li>Booking ID: {$task['booking_id']}, Guest: {$task['guest_name']}</li>";
        }
        echo "</ul>";

        // Reset them to pending
        $updateQuery = "UPDATE bookings SET cleaning_status = 'pending' WHERE cleaning_status = 'in_progress'";
        $db->execute($updateQuery, []);

        echo "<p style='color: green;'>✅ Successfully reset " . count($inProgressTasks) . " task(s) to 'pending' status.</p>";
    }

    echo "<br><a href='csr-dashboard.html'>← Back to CSR Dashboard</a>";

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . htmlspecialchars($e->getMessage()) . "</p>";
}
?>
