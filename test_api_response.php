<?php
header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html><html><head><title>API Test</title>";
echo "<style>body{font-family:monospace;padding:20px;background:#1e1e1e;color:#d4d4d4;}
pre{background:#2d2d2d;padding:15px;border-radius:5px;overflow-x:auto;}
.highlight{background:#264f78;}</style></head><body>";

echo "<h2 style='color:#4ec9b0;'>Testing API Response for Haven 1</h2>";

// Test API
$url = 'http://staycationhaven.local/php/api/havens.php?action=list&_=' . time();
echo "<p><strong>URL:</strong> $url</p>";

$response = file_get_contents($url);
echo "<h3 style='color:#569cd6;'>Raw API Response (first 500 chars):</h3>";
echo "<pre>" . htmlspecialchars(substr($response, 0, 500)) . "...</pre>";

$data = json_decode($response, true);

if ($data && isset($data['havens'])) {
    echo "<p><strong>Total Havens:</strong> " . count($data['havens']) . "</p>";

    // Find Haven 1
    foreach ($data['havens'] as $haven) {
        if ($haven['id'] == 1) {
            echo "<h4 style='color:#ce9178;'>Haven 1 from API:</h4>";
            echo "<pre class='highlight'>";
            echo "ID: " . $haven['id'] . "\n";
            echo "Name: " . $haven['name'] . "\n";
            echo "Price: ₱" . number_format($haven['price'], 2) . "\n";
            echo "promo_active: " . var_export($haven['promo_active'], true) . " (Type: " . gettype($haven['promo_active']) . ")\n";
            echo "promo_original_price: " . var_export($haven['promo_original_price'], true) . "\n";
            echo "promo_end_time: " . var_export($haven['promo_end_time'], true) . "\n";
            echo "</pre>";
            break;
        }
    }
}

// Check database directly
echo "<h3 style='color:#569cd6;'>Direct Database Check:</h3>";
require_once __DIR__ . '/config/database_mysql.php';

$stmt = $pdo->query("SELECT id, name, price, promo_active, promo_original_price, promo_end_time FROM havens WHERE id = 1");
$haven = $stmt->fetch(PDO::FETCH_ASSOC);

echo "<pre class='highlight'>";
echo "Database values for Haven 1:\n";
echo "promo_active: " . var_export($haven['promo_active'], true) . " (Type: " . gettype($haven['promo_active']) . ")\n";
echo "promo_original_price: " . var_export($haven['promo_original_price'], true) . "\n";
echo "promo_end_time: " . var_export($haven['promo_end_time'], true) . "\n";
echo "</pre>";

echo "</body></html>";
?>
