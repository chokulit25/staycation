<?php
// Test the actual togglePromo API method
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/php/config/database_mysql.php';

header('Content-Type: text/html; charset=utf-8');
echo "<!DOCTYPE html><html><head><title>Test API togglePromo Method</title>";
echo "<style>body{font-family:Arial;padding:20px;background:#f9fafb;}
.success{color:green;font-weight:bold;} .error{color:red;font-weight:bold;}
pre{background:#2d2d2d;color:#d4d4d4;padding:15px;border-radius:5px;overflow-x:auto;}</style>";
echo "</head><body>";

echo "<h2>Testing API's togglePromo() Method</h2>";

// Load the HavensAPI class
require_once __DIR__ . '/php/api/havens.php';

echo "<h3>Creating HavensAPI instance...</h3>";
// Can't instantiate because it's inside try-catch block
// Let's just call the API endpoint directly

echo "<h3>Calling API endpoint via POST...</h3>";

$postData = json_encode([
    'action' => 'toggle_promo',
    'haven_id' => '1',
    'activate' => true,
    'original_price' => 3000,
    'duration_hours' => 48
]);

echo "<p>POST Data:</p>";
echo "<pre>" . htmlspecialchars($postData) . "</pre>";

// Use file_get_contents to call the API
$opts = [
    'http' => [
        'method' => 'POST',
        'header' => 'Content-Type: application/json',
        'content' => $postData
    ]
];

$context = stream_context_create($opts);
$response = file_get_contents('http://staycationhaven.local/php/api/havens.php', false, $context);

echo "<h3>API Response:</h3>";
echo "<pre>" . htmlspecialchars($response) . "</pre>";

$result = json_decode($response, true);
if ($result) {
    echo "<h3>Parsed Response:</h3>";
    echo "<pre>" . json_encode($result, JSON_PRETTY_PRINT) . "</pre>";

    if (isset($result['success']) && $result['success']) {
        echo "<p class='success'>✅ API returned success!</p>";
    } else {
        echo "<p class='error'>❌ API returned error: " . ($result['message'] ?? 'Unknown') . "</p>";
    }
}

// Now check database
echo "<h3>Database Check (after API call):</h3>";
$pdo = new PDO("mysql:host=localhost;dbname=staycation_haven", 'root', '');
$stmt = $pdo->prepare("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens WHERE id = 1");
$stmt->execute();
$haven = $stmt->fetch(PDO::FETCH_ASSOC);
echo "<pre>" . json_encode($haven, JSON_PRETTY_PRINT) . "</pre>";

if ($haven['promo_active'] == 1 && $haven['promo_original_price'] == 3000) {
    echo "<p class='success'>✅ Database updated correctly!</p>";
} else {
    echo "<p class='error'>❌ Database NOT updated! promo_active = {$haven['promo_active']}, price = {$haven['promo_original_price']}</p>";
}

echo "</body></html>";
?>
