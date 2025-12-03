<?php
require_once '../php/config/database_mysql.php';

header('Content-Type: text/html; charset=utf-8');

$db = new MySQLCLI();

echo "<h2>Cleaning History Data</h2>";

$query = "SELECT id, task_type, task_id, haven_name, cleaner_id, completed_at FROM cleaning_history ORDER BY completed_at DESC LIMIT 20";

try {
    $results = $db->queryWithColumns($query);

    echo "<table border='1' cellpadding='5'>";
    echo "<tr><th>ID</th><th>Task Type</th><th>Task ID</th><th>Haven Name</th><th>Cleaner ID</th><th>Completed At</th></tr>";

    foreach ($results as $row) {
        echo "<tr>";
        echo "<td>" . htmlspecialchars($row['id'] ?? '') . "</td>";
        echo "<td>" . htmlspecialchars($row['task_type'] ?? '') . "</td>";
        echo "<td>" . htmlspecialchars($row['task_id'] ?? '') . "</td>";
        echo "<td>" . htmlspecialchars($row['haven_name'] ?? '') . "</td>";
        echo "<td>" . htmlspecialchars($row['cleaner_id'] ?? 'NULL') . "</td>";
        echo "<td>" . htmlspecialchars($row['completed_at'] ?? '') . "</td>";
        echo "</tr>";
    }

    echo "</table>";

    echo "<br><br>";
    echo "<h3>Total records: " . count($results) . "</h3>";

} catch (Exception $e) {
    echo "<p style='color: red;'>Error: " . htmlspecialchars($e->getMessage()) . "</p>";
}
?>
