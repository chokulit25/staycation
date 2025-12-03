<?php
/**
 * Direct test of booking API to see what data is returned
 */

// Call the API directly
$bookingId = 'BK7551';
$url = "http://staycationhaven.local/php/api/bookings.php?action=details&booking_id=$bookingId";

echo "<h2>Testing Booking API for $bookingId</h2>";
echo "<p>URL: $url</p>";

$response = file_get_contents($url);
echo "<h3>Raw Response:</h3>";
echo "<pre>";
echo htmlspecialchars($response);
echo "</pre>";

$data = json_decode($response, true);
echo "<h3>Decoded JSON:</h3>";
echo "<pre>";
print_r($data);
echo "</pre>";

if (isset($data['booking']['guest_facebook'])) {
    echo "<h3 style='color: green;'>✅ guest_facebook EXISTS in API response!</h3>";
    echo "<p>Value: <strong>" . htmlspecialchars($data['booking']['guest_facebook']) . "</strong></p>";
} else {
    echo "<h3 style='color: red;'>❌ guest_facebook NOT in API response!</h3>";
    echo "<p>Available fields:</p>";
    echo "<pre>";
    if (isset($data['booking'])) {
        print_r(array_keys($data['booking']));
    }
    echo "</pre>";
}
?>
