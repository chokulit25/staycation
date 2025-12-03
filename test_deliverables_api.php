<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Deliverables API</h2>";

echo "<h3>1. Testing Database Connection</h3>";
require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();
    echo "<p style='color: green;'>✅ Database connection successful</p>";

    echo "<h3>2. Testing Deliverables Table</h3>";
    $result = $db->query("SHOW TABLES LIKE 'deliverables'");
    if (!empty($result)) {
        echo "<p style='color: green;'>✅ Deliverables table exists</p>";

        echo "<h3>3. Testing Table Structure</h3>";
        $columns = $db->query("DESCRIBE deliverables");
        echo "<pre>";
        print_r($columns);
        echo "</pre>";
    } else {
        echo "<p style='color: red;'>❌ Deliverables table does not exist</p>";
    }

    echo "<h3>4. Testing API Include</h3>";
    include __DIR__ . '/php/api/deliverables.php';

} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Error: " . $e->getMessage() . "</p>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
?>
