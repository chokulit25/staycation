<?php
// Quickest way to add promo fields - just run SQL directly
// Visit: http://staycationhaven.local/quick_promo_setup.php

// Database connection
$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "<!DOCTYPE html><html><head><title>Quick Promo Setup</title>";
    echo "<style>body{font-family:Arial;max-width:700px;margin:40px auto;padding:20px;background:#f5f5f5;}</style>";
    echo "</head><body>";
    echo "<h2>🚀 Quick Promo Setup</h2>";

    // Check if columns exist
    $stmt = $pdo->query("SHOW COLUMNS FROM havens LIKE 'promo_active'");
    $exists = $stmt->fetch();

    if ($exists) {
        echo "<p style='color:orange;font-size:18px;'>⚠️ Promo fields already exist!</p>";
        echo "<p>The database already has promo fields. The API error might be something else.</p>";
    } else {
        echo "<p>Adding promo columns...</p>";

        // Add columns one by one
        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_active TINYINT(1) DEFAULT 0");
            echo "<p>✓ Added promo_active</p>";
        } catch (Exception $e) {
            echo "<p style='color:red;'>Error adding promo_active: " . $e->getMessage() . "</p>";
        }

        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_original_price DECIMAL(10,2) DEFAULT 2000.00");
            echo "<p>✓ Added promo_original_price</p>";
        } catch (Exception $e) {
            echo "<p style='color:red;'>Error adding promo_original_price: " . $e->getMessage() . "</p>";
        }

        try {
            $pdo->exec("ALTER TABLE havens ADD COLUMN promo_end_time DATETIME DEFAULT NULL");
            echo "<p>✓ Added promo_end_time</p>";
        } catch (Exception $e) {
            echo "<p style='color:red;'>Error adding promo_end_time: " . $e->getMessage() . "</p>";
        }

        echo "<h3 style='color:green;'>✅ Setup complete!</h3>";
    }

    // Show current havens with promo status
    echo "<hr><h3>Current Havens:</h3>";
    $stmt = $pdo->query("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens LIMIT 5");
    echo "<table border='1' cellpadding='8' style='border-collapse:collapse;width:100%;'>";
    echo "<tr style='background:#333;color:white;'><th>ID</th><th>Name</th><th>Promo Active</th><th>Original Price</th><th>End Time</th></tr>";
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "<tr>";
        echo "<td>" . $row['id'] . "</td>";
        echo "<td>" . $row['name'] . "</td>";
        echo "<td>" . ($row['promo_active'] ? 'YES' : 'NO') . "</td>";
        echo "<td>₱" . number_format($row['promo_original_price'], 2) . "</td>";
        echo "<td>" . ($row['promo_end_time'] ?: 'Not set') . "</td>";
        echo "</tr>";
    }
    echo "</table>";

    echo "<p style='margin-top:30px;'><a href='admin/owner-dashboard.html' style='background:#9333ea;color:white;padding:12px 24px;text-decoration:none;border-radius:8px;'>Go to Dashboard</a></p>";

} catch (PDOException $e) {
    echo "Database Error: " . $e->getMessage();
}

echo "</body></html>";
?>
