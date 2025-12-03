<?php
/**
 * Final CSR Email Test - Using Your Working Email
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>🎯 Final CSR Email Test</h1>";
echo "<p>Testing with your working email: <strong>hyvercasim12@gmail.com</strong></p>";

require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

// Create a test booking in database with YOUR email
$testBookingId = 'BK-FINAL-' . time();
$insertQuery = "INSERT INTO bookings (
    booking_id, user_id, haven_id, guest_name, guest_email, guest_phone,
    check_in_date, check_in_time, check_out_date, check_out_time,
    duration_type, guest_count, base_amount, total_amount, downpayment, remaining_balance,
    status, created_at
) VALUES (?, 1, 9, 'Final Test User', 'hyvercasim12@gmail.com', '09123456789',
    '2025-11-01', '09:00:00', '2025-11-01', '15:00:00',
    '6h', 2, 999, 999, 500, 499,
    'pending_verification', NOW())";

try {
    $db->execute($insertQuery, [$testBookingId]);
    echo "<div style='background: #d4edda; padding: 15px; border-radius: 8px; margin: 10px 0;'>";
    echo "✅ Test booking created: <strong>$testBookingId</strong>";
    echo "</div>";
} catch (Exception $e) {
    echo "<div style='background: #f8d7da; padding: 15px; border-radius: 8px; margin: 10px 0;'>";
    echo "❌ Failed to create booking: " . $e->getMessage();
    echo "</div>";
    exit;
}

echo "<hr>";
echo "<h2>Now Testing CSR Approval via API...</h2>";

// Call CSR API to approve
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "http://localhost/php/api/csr.php?action=update_booking");
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
    'booking_id' => $testBookingId,
    'status' => 'approved'
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
$response = curl_exec($ch);
$result = json_decode($response, true);
curl_close($ch);

echo "<h3>CSR API Response:</h3>";
echo "<pre style='background: #f0f0f0; padding: 15px; border-radius: 8px;'>";
print_r($result);
echo "</pre>";

if ($result && $result['success']) {
    echo "<div style='background: #d4edda; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h2>✅✅✅ SUCCESS!</h2>";
    echo "<h3>📧 CHECK YOUR EMAIL NOW!</h3>";
    echo "<p style='font-size: 18px;'>Open: <strong>hyvercasim12@gmail.com</strong></p>";
    echo "<p>You should see a <strong>'Booking Approved'</strong> email</p>";
    echo "<p style='margin-top: 20px;'><a href='https://mail.google.com' target='_blank' style='background: #B8860B; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-size: 18px;'>📬 Open Gmail</a></p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h3>❌ API Failed</h3>";
    echo "<p>Error: " . ($result['message'] ?? 'Unknown error') . "</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>What This Test Did:</h2>";
echo "<ol>";
echo "<li>✅ Created a real booking in database with YOUR email (hyvercasim12@gmail.com)</li>";
echo "<li>✅ Called the EXACT same CSR API that the dashboard uses</li>";
echo "<li>✅ Approved the booking (triggering the email)</li>";
echo "</ol>";

echo "<p><strong>If you received the email at hyvercasim12@gmail.com:</strong></p>";
echo "<p style='color: green; font-weight: bold;'>✅ The system works perfectly! The issue is only with roca email being filtered by Gmail.</p>";

echo "<p><strong>If you did NOT receive the email:</strong></p>";
echo "<p style='color: red;'>❌ There may be an issue with the CSR API email code.</p>";
?>
