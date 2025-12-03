<?php
// Fix NULL CSR assignments in cleaning_history
// This sets all NULL assigned_by_csr_id values to jen's ID (2)

require_once 'php/db/MySQLCLI.php';

$db = new MySQLCLI();

echo "<h1>Fixing CSR Assignments in Cleaning History</h1>";

// Update cleaning_history records where assigned_by_csr_id is NULL
$query = "UPDATE cleaning_history
          SET assigned_by_csr_id = 2
          WHERE assigned_by_csr_id IS NULL
          AND task_type = 'haven'";

try {
    $db->execute($query, []);
    echo "<p style='color: green;'>✅ Successfully updated cleaning_history records to assign jen (ID=2) as the CSR</p>";

    // Show what was updated
    $checkQuery = "SELECT COUNT(*) as count FROM cleaning_history WHERE assigned_by_csr_id = 2";
    $result = $db->query($checkQuery, []);
    echo "<p>Total records now assigned to jen: " . ($result[0]['count'] ?? 0) . "</p>";

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
}

echo "<br><a href='admin/csr-dashboard.html'>Back to CSR Dashboard</a>";
?>
