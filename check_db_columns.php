<?php
header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html><html><head><title>Database Column Check</title>";
echo "<style>body{font-family:monospace;padding:20px;background:#1e1e1e;color:#d4d4d4;}
pre{background:#2d2d2d;padding:15px;border-radius:5px;overflow-x:auto;}
.success{color:#4ec9b0;} .error{color:#f48771;}</style></head><body>";

echo "<h2 class='success'>Database Column Check</h2>";

// Find the correct database config file
$possiblePaths = [
    __DIR__ . '/config/database_mysql.php',
    __DIR__ . '/php/config/database_mysql.php',
];

$configPath = null;
foreach ($possiblePaths as $path) {
    if (file_exists($path)) {
        $configPath = $path;
        break;
    }
}

if (!$configPath) {
    echo "<p class='error'>Could not find database_mysql.php</p>";
    echo "<p>Tried:</p><ul>";
    foreach ($possiblePaths as $path) {
        echo "<li>" . htmlspecialchars($path) . "</li>";
    }
    echo "</ul>";
    exit;
}

echo "<p>Using config: <code>$configPath</code></p>";
require_once $configPath;

$db = new MySQLCLI();

echo "<h3>Table Structure for 'havens':</h3>";
$columns = $db->query("DESCRIBE havens");
echo "<pre>";
print_r($columns);
echo "</pre>";

echo "<h3>Column Names:</h3>";
echo "<ul>";
foreach ($columns as $col) {
    $isPromo = (strpos($col['Field'], 'promo') !== false);
    echo "<li>" . $col['Field'] . " (" . $col['Type'] . ")" . ($isPromo ? ' <span class="success">← PROMO FIELD</span>' : '') . "</li>";
}
echo "</ul>";

echo "<h3>Haven 1 Data (All Columns):</h3>";
$result = $db->queryWithColumns("SELECT * FROM havens WHERE id = 1");
echo "<pre>";
if (!empty($result)) {
    $haven = $result[0];
    echo "All data:\n";
    print_r($haven);
    echo "\n\nPromo fields:\n";
    echo "promo_active: " . var_export($haven['promo_active'] ?? 'NOT FOUND', true) . "\n";
    echo "promo_original_price: " . var_export($haven['promo_original_price'] ?? 'NOT FOUND', true) . "\n";
    echo "promo_end_time: " . var_export($haven['promo_end_time'] ?? 'NOT FOUND', true) . "\n";
}
echo "</pre>";

echo "</body></html>";
?>
