<?php
// Test if promo activation actually saves to database
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html><html><head><title>Test Promo Save</title>";
echo "<style>body{font-family:Arial;padding:20px;background:#f9fafb;}
.success{color:green;font-weight:bold;} .error{color:red;font-weight:bold;}
pre{background:#2d2d2d;color:#d4d4d4;padding:15px;border-radius:5px;overflow-x:auto;}</style>";
echo "</head><body>";

echo "<h2>Testing Promo Activation API</h2>";

// Simulate the exact API call from the modal
$data = [
    'action' => 'toggle_promo',
    'haven_id' => '1',  // Haven 1
    'activate' => true,
    'original_price' => 2500,
    'duration_hours' => 24
];

echo "<h3>Request Data:</h3>";
echo "<pre>" . json_encode($data, JSON_PRETTY_PRINT) . "</pre>";

// Make API call
$url = 'http://staycationhaven.local/php/api/havens.php';
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "<h3>API Response (HTTP $httpCode):</h3>";
echo "<pre>" . htmlspecialchars($response) . "</pre>";

$result = json_decode($response, true);
if ($result) {
    echo "<h3>Parsed Response:</h3>";
    echo "<pre>" . json_encode($result, JSON_PRETTY_PRINT) . "</pre>";

    if (isset($result['success']) && $result['success']) {
        echo "<p class='success'>✅ API returned success!</p>";
    } else {
        echo "<p class='error'>❌ API returned error: " . ($result['message'] ?? 'Unknown error') . "</p>";
    }
}

// Now check database to see if it actually saved
echo "<h3>Database Check:</h3>";
try {
    $pdo = new PDO("mysql:host=localhost;dbname=staycation_haven", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $stmt = $pdo->prepare("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens WHERE id = 1");
    $stmt->execute();
    $haven = $stmt->fetch(PDO::FETCH_ASSOC);

    echo "<pre>" . json_encode($haven, JSON_PRETTY_PRINT) . "</pre>";

    if ($haven['promo_active'] == 1) {
        echo "<p class='success'>✅ Promo is active in database!</p>";
        echo "<p>Original Price: ₱" . number_format($haven['promo_original_price'], 2) . "</p>";
        echo "<p>End Time: " . $haven['promo_end_time'] . "</p>";
    } else {
        echo "<p class='error'>❌ Promo is NOT active in database (promo_active = {$haven['promo_active']})</p>";
    }

} catch (Exception $e) {
    echo "<p class='error'>Database error: " . $e->getMessage() . "</p>";
}

echo "<hr>";
echo "<h3>Manual Test:</h3>";
echo "<p>Try activating promo for Haven 1:</p>";
echo "<button onclick=\"activatePromo()\">Activate Promo for Haven 1</button>";
echo "<div id='result'></div>";

echo "<script>
async function activatePromo() {
    try {
        const response = await fetch('../php/api/havens.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'toggle_promo',
                haven_id: '1',
                activate: true,
                original_price: 2500,
                duration_hours: 24
            })
        });

        const text = await response.text();
        document.getElementById('result').innerHTML = '<h4>Response:</h4><pre>' + text + '</pre>';

        // Refresh page after 1 second to show updated database
        setTimeout(() => location.reload(), 1000);
    } catch (error) {
        document.getElementById('result').innerHTML = '<p style=\"color:red;\">Error: ' + error.message + '</p>';
    }
}
</script>";

echo "</body></html>";
?>
