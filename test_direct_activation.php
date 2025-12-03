<?php
// Direct SQL test - bypass API
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: text/html; charset=utf-8');
echo "<!DOCTYPE html><html><head><title>Direct Promo Activation Test</title>";
echo "<style>body{font-family:Arial;padding:20px;background:#f9fafb;}
.success{color:green;font-weight:bold;} .error{color:red;font-weight:bold;}
pre{background:#2d2d2d;color:#d4d4d4;padding:15px;border-radius:5px;overflow-x:auto;}</style>";
echo "</head><body>";

echo "<h2>Direct SQL Promo Activation Test</h2>";

try {
    $pdo = new PDO("mysql:host=localhost;dbname=staycation_haven", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // BEFORE state
    echo "<h3>BEFORE Activation:</h3>";
    $stmt = $pdo->prepare("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens WHERE id = 1");
    $stmt->execute();
    $before = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "<pre>" . json_encode($before, JSON_PRETTY_PRINT) . "</pre>";

    // ACTIVATE PROMO
    echo "<h3>Executing UPDATE Query...</h3>";
    $originalPrice = 2500;
    $durationHours = 24;
    $havenId = 1;

    $updateQuery = "UPDATE havens
                   SET promo_active = 1,
                       promo_original_price = ?,
                       promo_end_time = DATE_ADD(NOW(), INTERVAL ? HOUR),
                       updated_at = NOW()
                   WHERE id = ?";

    $stmt = $pdo->prepare($updateQuery);
    $result = $stmt->execute([$originalPrice, $durationHours, $havenId]);

    echo "<p>Execute result: " . ($result ? '<span class="success">SUCCESS</span>' : '<span class="error">FAILED</span>') . "</p>";
    echo "<p>Rows affected: " . $stmt->rowCount() . "</p>";

    // AFTER state
    echo "<h3>AFTER Activation:</h3>";
    $stmt = $pdo->prepare("SELECT id, name, promo_active, promo_original_price, promo_end_time FROM havens WHERE id = 1");
    $stmt->execute();
    $after = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "<pre>" . json_encode($after, JSON_PRETTY_PRINT) . "</pre>";

    // Compare
    if ($after['promo_active'] == 1) {
        echo "<h2 class='success'>✅ PROMO ACTIVATED SUCCESSFULLY!</h2>";
        echo "<p>The promo is now active in the database.</p>";
        echo "<p><strong>Next Step:</strong> Go to <a href='index.html'>index.html</a> and check Haven 1 - it should show the promo!</p>";
    } else {
        echo "<h2 class='error'>❌ PROMO NOT ACTIVATED</h2>";
        echo "<p>promo_active is still: " . $after['promo_active'] . "</p>";
    }

    // Wait 2 seconds and check again
    echo "<h3>Waiting 2 seconds and checking again...</h3>";
    sleep(2);
    $stmt = $pdo->prepare("SELECT id, name, promo_active FROM havens WHERE id = 1");
    $stmt->execute();
    $check = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "<p>promo_active after 2 seconds: <strong>" . $check['promo_active'] . "</strong></p>";

    if ($check['promo_active'] != $after['promo_active']) {
        echo "<p class='error'>⚠️ WARNING: promo_active changed after 2 seconds! Something is resetting it!</p>";
    }

} catch (Exception $e) {
    echo "<h2 class='error'>❌ Error!</h2>";
    echo "<p>" . htmlspecialchars($e->getMessage()) . "</p>";
}

echo "</body></html>";
?>
