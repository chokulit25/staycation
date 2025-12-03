<?php
// Check current promo status
error_reporting(E_ALL);
ini_set('display_errors', 1);

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

header('Content-Type: text/html; charset=utf-8');
echo "<!DOCTYPE html><html><head><title>Promo Status Check</title>";
echo "<style>body{font-family:Arial;max-width:1000px;margin:20px auto;padding:20px;background:#f9fafb;}
table{border-collapse:collapse;width:100%;} th,td{border:1px solid #ddd;padding:10px;text-align:left;}
th{background:#333;color:white;} .active{color:green;font-weight:bold;} .inactive{color:gray;}</style>";
echo "</head><body>";

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "<h2>🎯 Current Promo Status for All Havens</h2>";

    $stmt = $pdo->query("SELECT id, name, weekday_rate_21h, promo_active, promo_original_price, promo_end_time FROM havens ORDER BY id");

    echo "<table>";
    echo "<tr><th>ID</th><th>Haven Name</th><th>Current Price</th><th>Promo Active</th><th>Original Price</th><th>Promo End Time</th><th>Status</th></tr>";

    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $isActive = (int)$row['promo_active'];
        $statusClass = $isActive ? 'active' : 'inactive';
        $statusText = $isActive ? '✅ ACTIVE' : '❌ Inactive';

        echo "<tr>";
        echo "<td>{$row['id']}</td>";
        echo "<td><strong>{$row['name']}</strong></td>";
        echo "<td>₱" . number_format($row['weekday_rate_21h'], 2) . "</td>";
        echo "<td class='$statusClass'>{$row['promo_active']}</td>";
        echo "<td>₱" . number_format($row['promo_original_price'] ?? 2000, 2) . "</td>";
        echo "<td>" . ($row['promo_end_time'] ?? '<span style="color:#999;">Not set</span>') . "</td>";
        echo "<td class='$statusClass'><strong>$statusText</strong></td>";
        echo "</tr>";
    }

    echo "</table>";

    // Show JSON format as it would be returned by API
    echo "<h3>📡 API Response Preview:</h3>";
    echo "<pre style='background:#1e293b;color:#e2e8f0;padding:15px;border-radius:8px;overflow-x:auto;'>";

    $stmt = $pdo->query("SELECT id, name, weekday_rate_21h, promo_active, promo_original_price, promo_end_time FROM havens LIMIT 3");
    $havens = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $havens[] = [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'weekday_rate_21h' => (float)$row['weekday_rate_21h'],
            'promo_active' => (int)$row['promo_active'],
            'promo_original_price' => (float)($row['promo_original_price'] ?? 2000),
            'promo_end_time' => $row['promo_end_time'] ?? null
        ];
    }

    echo json_encode(['success' => true, 'havens' => $havens], JSON_PRETTY_PRINT);
    echo "</pre>";

} catch (Exception $e) {
    echo "<h2 style='color:red;'>❌ Error!</h2>";
    echo "<p>" . htmlspecialchars($e->getMessage()) . "</p>";
}

echo "</body></html>";
?>
