<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Deliverables API Call</h2>";

echo "<h3>Calling: /php/api/deliverables.php?action=today</h3>";

$_GET['action'] = 'today';
ob_start();
include __DIR__ . '/php/api/deliverables.php';
$response = ob_get_clean();

echo "<h3>Response:</h3>";
echo "<pre>" . htmlspecialchars($response) . "</pre>";

echo "<h3>Decoded JSON:</h3>";
$json = json_decode($response, true);
if ($json) {
    echo "<pre>";
    print_r($json);
    echo "</pre>";

    if (isset($json['success']) && $json['success']) {
        echo "<p style='color: green;'>✅ API Success</p>";
        if (isset($json['data'])) {
            echo "<p>Number of bookings with deliverables: <strong>" . count($json['data']) . "</strong></p>";
        }
    } else {
        echo "<p style='color: red;'>❌ API Error: " . ($json['message'] ?? 'Unknown') . "</p>";
    }
} else {
    echo "<p style='color: red;'>❌ Invalid JSON response</p>";
}
?>
