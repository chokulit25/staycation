<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== CHECKING HAVENS TABLE STRUCTURE ===\n\n";

// Get table structure
$structure = $db->queryWithColumns("DESCRIBE havens");
echo "📋 Table Columns:\n";
foreach ($structure as $col) {
    echo "  - {$col['Field']} ({$col['Type']})\n";
}

echo "\n=== SAMPLE DATA ===\n";
// Get sample data
$havens = $db->queryWithColumns("SELECT * FROM havens LIMIT 1");
if (!empty($havens)) {
    echo "\nFirst haven data:\n";
    foreach ($havens[0] as $key => $value) {
        $displayValue = is_string($value) ? substr($value, 0, 50) : $value;
        echo "  {$key}: {$displayValue}\n";
    }
}
?>
