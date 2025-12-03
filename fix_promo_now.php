<?php
// FINAL FIX - Add promo fields to database
// Visit: http://staycationhaven.local/fix_promo_now.php

error_reporting(E_ALL);
ini_set('display_errors', 1);

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

header('Content-Type: text/html; charset=utf-8');
echo "<!DOCTYPE html><html><head><title>Fix Promo Fields</title>";
echo "<style>body{font-family:Arial;max-width:800px;margin:40px auto;padding:20px;background:#f9fafb;}
.success{color:green;font-weight:bold;} .error{color:red;font-weight:bold;} .warning{color:orange;font-weight:bold;}
table{border-collapse:collapse;width:100%;margin-top:20px;} th,td{border:1px solid #ddd;padding:12px;text-align:left;}
th{background:#333;color:white;}</style>";
echo "</head><body>";
echo "<h1>🔧 Promo Fields Fix</h1>";

try {
    // Connect to database
    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p class='success'>✓ Connected to database: $dbname</p>";

    // Check current table structure
    echo "<h3>Current 'havens' table columns:</h3>";
    $stmt = $pdo->query("SHOW COLUMNS FROM havens");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "<table><tr><th>Column Name</th><th>Type</th><th>Default</th></tr>";
    $hasPromoActive = false;
    $hasPromoOriginal = false;
    $hasPromoEndTime = false;

    foreach ($columns as $col) {
        echo "<tr><td>{$col['Field']}</td><td>{$col['Type']}</td><td>" . ($col['Default'] ?? 'NULL') . "</td></tr>";
        if ($col['Field'] === 'promo_active') $hasPromoActive = true;
        if ($col['Field'] === 'promo_original_price') $hasPromoOriginal = true;
        if ($col['Field'] === 'promo_end_time') $hasPromoEndTime = true;
    }
    echo "</table>";

    echo "<h3>Migration Status:</h3>";

    // Add promo_active if missing
    if (!$hasPromoActive) {
        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_active TINYINT(1) DEFAULT 0 COMMENT 'Is promo currently active?'");
            echo "<p class='success'>✓ Added 'promo_active' column</p>";
        } catch (Exception $e) {
            echo "<p class='error'>✗ Failed to add 'promo_active': " . $e->getMessage() . "</p>";
        }
    } else {
        echo "<p class='warning'>⚠ 'promo_active' already exists</p>";
    }

    // Add promo_original_price if missing
    if (!$hasPromoOriginal) {
        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_original_price DECIMAL(10,2) DEFAULT 2000.00 COMMENT 'Original price before discount'");
            echo "<p class='success'>✓ Added 'promo_original_price' column</p>";
        } catch (Exception $e) {
            echo "<p class='error'>✗ Failed to add 'promo_original_price': " . $e->getMessage() . "</p>";
        }
    } else {
        echo "<p class='warning'>⚠ 'promo_original_price' already exists</p>";
    }

    // Add promo_end_time if missing
    if (!$hasPromoEndTime) {
        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_end_time DATETIME DEFAULT NULL COMMENT 'When the promo ends'");
            echo "<p class='success'>✓ Added 'promo_end_time' column</p>";
        } catch (Exception $e) {
            echo "<p class='error'>✗ Failed to add 'promo_end_time': " . $e->getMessage() . "</p>";
        }
    } else {
        echo "<p class='warning'>⚠ 'promo_end_time' already exists</p>";
    }

    // Verify final state
    echo "<h3>Verification - Current Havens with Promo Fields:</h3>";
    $stmt = $pdo->query("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens LIMIT 5");
    echo "<table><tr><th>ID</th><th>Haven Name</th><th>Promo Active</th><th>Original Price</th><th>End Time</th></tr>";

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "<tr>";
        echo "<td>{$row['id']}</td>";
        echo "<td>{$row['name']}</td>";
        echo "<td>" . ($row['promo_active'] ? '<span style="color:green;">YES</span>' : '<span style="color:gray;">NO</span>') . "</td>";
        echo "<td>₱" . number_format($row['promo_original_price'] ?? 2000, 2) . "</td>";
        echo "<td>" . ($row['promo_end_time'] ?? '<span style="color:gray;">Not set</span>') . "</td>";
        echo "</tr>";
    }
    echo "</table>";

    echo "<h2 class='success' style='margin-top:40px;'>✅ MIGRATION COMPLETE!</h2>";
    echo "<p style='font-size:16px;'>You can now:</p>";
    echo "<ul style='font-size:16px;'>";
    echo "<li>Go to <a href='admin/owner-dashboard.html' style='color:#9333ea;font-weight:bold;'>Owner Dashboard</a></li>";
    echo "<li>Click the 'Set Promo' button on any haven card</li>";
    echo "<li>Configure the promo with custom price and duration</li>";
    echo "<li>The promo will appear on the website with countdown timer</li>";
    echo "</ul>";

} catch (PDOException $e) {
    echo "<h2 class='error'>❌ Database Connection Failed!</h2>";
    echo "<p><strong>Error:</strong> " . htmlspecialchars($e->getMessage()) . "</p>";
    echo "<p><strong>Database:</strong> $dbname</p>";
    echo "<p><strong>Host:</strong> $host</p>";
    echo "<p><strong>Username:</strong> $username</p>";
    echo "<p>Please check that:</p>";
    echo "<ul><li>MySQL is running in XAMPP</li><li>Database 'staycation_haven' exists</li><li>User 'root' has access</li></ul>";
} catch (Exception $e) {
    echo "<h2 class='error'>❌ Error!</h2>";
    echo "<p>" . htmlspecialchars($e->getMessage()) . "</p>";
}

echo "</body></html>";
?>
