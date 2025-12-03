<?php
// Quick promo migration - Access via: http://staycationhaven.local/apply_promo_migration.php
require_once __DIR__ . '/php/config/database_mysql.php';

header('Content-Type: text/html; charset=utf-8');
echo "<!DOCTYPE html><html><head><title>Promo Migration</title>";
echo "<style>body{font-family:sans-serif;max-width:800px;margin:50px auto;padding:20px;}</style>";
echo "</head><body>";

try {
    $db = new Database();

    echo "<h2>🚀 Running Promo Fields Migration...</h2>";

    // Check if columns already exist
    $checkQuery = "SHOW COLUMNS FROM havens LIKE 'promo_active'";
    $existing = $db->queryWithColumns($checkQuery);

    if (!empty($existing)) {
        echo "<p style='color:orange;'>⚠️ Promo fields already exist! No migration needed.</p>";
    } else {
        echo "<p>Adding promo fields to havens table...</p>";

        // Add the columns
        $sql1 = "ALTER TABLE havens ADD COLUMN promo_active TINYINT(1) DEFAULT 0 COMMENT 'Is promo currently active? (0=no, 1=yes)'";
        $db->query($sql1);
        echo "<p>✓ Added promo_active column</p>";

        $sql2 = "ALTER TABLE havens ADD COLUMN promo_original_price DECIMAL(10,2) DEFAULT 2000.00 COMMENT 'Original price before discount'";
        $db->query($sql2);
        echo "<p>✓ Added promo_original_price column</p>";

        $sql3 = "ALTER TABLE havens ADD COLUMN promo_end_time DATETIME DEFAULT NULL COMMENT 'When the promo ends (for countdown timer)'";
        $db->query($sql3);
        echo "<p>✓ Added promo_end_time column</p>";

        // Set default values for existing havens
        $sql4 = "UPDATE havens SET promo_active = 0, promo_original_price = 2000.00 WHERE promo_active IS NULL";
        $db->query($sql4);
        echo "<p>✓ Set default values for existing havens</p>";

        echo "<h3 style='color:green;'>✅ Migration completed successfully!</h3>";
    }

    echo "<div style='background:#f0f0f0;padding:15px;border-radius:8px;margin-top:20px;'>";
    echo "<h4>Promo Fields Added:</h4>";
    echo "<ul>";
    echo "<li><strong>promo_active</strong> - Whether promo is active (0 or 1)</li>";
    echo "<li><strong>promo_original_price</strong> - Original price before discount (default: ₱2,000)</li>";
    echo "<li><strong>promo_end_time</strong> - When promo ends for countdown timer</li>";
    echo "</ul>";
    echo "</div>";

    echo "<p style='margin-top:30px;'><a href='admin/owner-dashboard.html' style='background:#9333ea;color:white;padding:10px 20px;text-decoration:none;border-radius:8px;display:inline-block;'>Go to Owner Dashboard</a></p>";

} catch (Exception $e) {
    echo "<h3 style='color:red;'>❌ Migration failed!</h3>";
    echo "<p><strong>Error:</strong> " . htmlspecialchars($e->getMessage()) . "</p>";
    echo "<p>Please check your database connection and try again.</p>";
}

echo "</body></html>";
?>
