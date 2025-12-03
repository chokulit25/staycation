<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/../php/config/database_mysql.php';

header('Content-Type: text/html; charset=utf-8');

try {
    $db = new MySQLCLI();

    echo "<h2>Testing Havens API</h2>";

    // Add needs_cleaning column if it doesn't exist
    echo "<h3>Step 1: Adding needs_cleaning column</h3>";
    try {
        $alterQuery = "ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0";
        $db->execute($alterQuery, []);
        echo "✅ <strong>Column needs_cleaning added successfully!</strong><br><br>";
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate column') !== false || strpos($e->getMessage(), 'duplicate column') !== false) {
            echo "ℹ️ <strong>Column needs_cleaning already exists</strong><br><br>";
        } else {
            echo "⚠️ <strong>Error:</strong> " . htmlspecialchars($e->getMessage()) . "<br><br>";
        }
    }

    // Test selecting havens
    echo "<h3>Step 2: Testing SELECT query</h3>";
    $query = "SELECT id, name, tower, floor, view_type, color, needs_cleaning, status FROM havens WHERE status != 'deleted' ORDER BY tower, floor, name";
    $havens = $db->queryWithColumns($query);

    echo "<p><strong>Found " . count($havens) . " havens:</strong></p>";
    echo "<table border='1' cellpadding='10' style='border-collapse: collapse;'>";
    echo "<tr><th>ID</th><th>Name</th><th>Tower</th><th>Floor</th><th>Color</th><th>Needs Cleaning</th><th>Status</th></tr>";

    foreach ($havens as $haven) {
        echo "<tr>";
        echo "<td>" . htmlspecialchars($haven['id']) . "</td>";
        echo "<td>" . htmlspecialchars($haven['name']) . "</td>";
        echo "<td>" . htmlspecialchars($haven['tower']) . "</td>";
        echo "<td>" . htmlspecialchars($haven['floor']) . "</td>";
        echo "<td style='background-color:" . htmlspecialchars($haven['color']) . "'>" . htmlspecialchars($haven['color']) . "</td>";
        echo "<td>" . htmlspecialchars($haven['needs_cleaning'] ?? '0') . "</td>";
        echo "<td>" . htmlspecialchars($haven['status']) . "</td>";
        echo "</tr>";
    }
    echo "</table><br>";

    // Test API endpoint
    echo "<h3>Step 3: Testing API Endpoint</h3>";
    echo "<p>Try accessing: <a href='../php/api/csr.php?action=get_all_havens' target='_blank'>../php/api/csr.php?action=get_all_havens</a></p>";

    echo "<br><h3>✅ All tests completed!</h3>";
    echo "<p><strong>Now refresh your CSR dashboard and click on the Havens tab.</strong></p>";

} catch (Exception $e) {
    echo "<h3 style='color: red;'>❌ ERROR</h3>";
    echo "<pre style='background: #fee; padding: 20px; border: 2px solid red;'>";
    echo htmlspecialchars($e->getMessage());
    echo "\n\n";
    echo htmlspecialchars($e->getTraceAsString());
    echo "</pre>";
}
?>
