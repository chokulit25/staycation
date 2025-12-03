<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>Testing Bookings API Response</h2>";

// Simulate the API call
$_GET['action'] = 'list';

echo "<h3>Including bookings API...</h3>";
ob_start();
include __DIR__ . '/php/api/bookings.php';
$output = ob_get_clean();

echo "<h3>API Response:</h3>";
echo "<pre>" . htmlspecialchars($output) . "</pre>";

echo "<h3>Is Valid JSON?</h3>";
$json = json_decode($output, true);
if ($json !== null) {
    echo "<p style='color: green;'>✅ Valid JSON</p>";
    echo "<pre>";
    print_r($json);
    echo "</pre>";
} else {
    echo "<p style='color: red;'>❌ Invalid JSON</p>";
    echo "<p>Error: " . json_last_error_msg() . "</p>";
}
?>
