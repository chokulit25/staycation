<?php
/**
 * Direct Test of CSR Approve/Reject with Email
 * This simulates what happens when CSR clicks Approve or Reject
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Testing CSR Approve/Reject Email</h1>";
echo "<p>This directly calls the CSR API to test approval/rejection emails</p>";

// Include database
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

// Get latest booking with explicit column names
$query = "SELECT b.id, b.booking_id, b.guest_name, b.guest_email, b.guest_phone,
                 b.check_in_date, b.check_in_time, b.check_out_date, b.check_out_time,
                 b.status, b.total_amount, b.downpayment,
                 h.name as haven_name
          FROM bookings b
          LEFT JOIN havens h ON b.haven_id = h.id
          ORDER BY b.created_at DESC
          LIMIT 1";
$bookings = $db->queryWithColumns($query);

if (empty($bookings)) {
    echo "<p style='color: red;'>❌ No bookings found in database. Please create a booking first.</p>";
    echo "<p><a href='index.html' style='background: #B8860B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Go Create a Booking</a></p>";
    exit;
}

$booking = $bookings[0];

// Debug: Show raw booking data
echo "<details style='margin: 10px 0; background: #f9f9f9; padding: 10px; border-radius: 5px;'>";
echo "<summary style='cursor: pointer; font-weight: bold;'>🔍 Click to see raw booking data</summary>";
echo "<pre style='background: #fff; padding: 10px; margin-top: 10px; font-size: 11px;'>";
print_r($booking);
echo "</pre>";
echo "</details>";

echo "<h2>Found Booking:</h2>";
echo "<div style='background: #f0f0f0; padding: 15px; border-radius: 8px; margin: 10px 0;'>";
echo "<strong>Booking ID:</strong> {$booking['booking_id']}<br>";
echo "<strong>Guest Name:</strong> {$booking['guest_name']}<br>";
echo "<strong>Guest Email:</strong> {$booking['guest_email']}<br>";
echo "<strong>Haven:</strong> {$booking['haven_name']}<br>";
echo "<strong>Current Status:</strong> <span style='color: blue;'>{$booking['status']}</span><br>";
echo "<strong>Check-in:</strong> {$booking['check_in_date']} at {$booking['check_in_time']}<br>";
echo "<strong>Total Amount:</strong> ₱" . number_format($booking['total_amount'], 2);
echo "</div>";

echo "<hr>";

// Test 1: Call CSR API to APPROVE
echo "<h2>Test 1: Calling CSR API to APPROVE Booking</h2>";
echo "<p>Simulating what happens when CSR clicks 'Approve' button...</p>";

$approveData = [
    'booking_id' => $booking['booking_id'],
    'status' => 'approved'
];

echo "<p>Sending POST request to: <code>php/api/csr.php?action=update_booking</code></p>";
echo "<p>Data: <code>" . json_encode($approveData) . "</code></p>";

// Make the API call
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "http://localhost/php/api/csr.php?action=update_booking");
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($approveData));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
$approveResponse = curl_exec($ch);
$approveResult = json_decode($approveResponse, true);
curl_close($ch);

echo "<h3>API Response:</h3>";
echo "<pre style='background: #e8f5e9; padding: 15px; border-radius: 8px;'>";
print_r($approveResult);
echo "</pre>";

if ($approveResult && $approveResult['success']) {
    echo "<div style='background: #d4edda; color: #155724; padding: 20px; border: 1px solid #c3e6cb; border-radius: 8px; margin: 15px 0;'>";
    echo "<h3>✅ Booking Approved Successfully!</h3>";
    echo "<p>An approval email should have been sent to: <strong>{$booking['guest_email']}</strong></p>";
    echo "<p>Check your inbox and spam folder!</p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; color: #721c24; padding: 20px; border: 1px solid #f5c6cb; border-radius: 8px; margin: 15px 0;'>";
    echo "<h3>❌ Approval Failed</h3>";
    echo "<p>Error: " . ($approveResult['message'] ?? 'Unknown error') . "</p>";
    echo "</div>";
}

// Wait a bit
sleep(2);

echo "<hr>";

// Test 2: Call CSR API to REJECT
echo "<h2>Test 2: Calling CSR API to REJECT Booking</h2>";
echo "<p>Simulating what happens when CSR clicks 'Reject' button...</p>";

$rejectData = [
    'booking_id' => $booking['booking_id'],
    'status' => 'rejected',
    'rejection_notes' => 'This is a test rejection from the test script'
];

echo "<p>Sending POST request to: <code>php/api/csr.php?action=update_booking</code></p>";
echo "<p>Data: <code>" . json_encode($rejectData) . "</code></p>";

// Make the API call
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "http://localhost/php/api/csr.php?action=update_booking");
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($rejectData));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
$rejectResponse = curl_exec($ch);
$rejectResult = json_decode($rejectResponse, true);
curl_close($ch);

echo "<h3>API Response:</h3>";
echo "<pre style='background: #ffebee; padding: 15px; border-radius: 8px;'>";
print_r($rejectResult);
echo "</pre>";

if ($rejectResult && $rejectResult['success']) {
    echo "<div style='background: #fff3cd; color: #856404; padding: 20px; border: 1px solid #ffeaa7; border-radius: 8px; margin: 15px 0;'>";
    echo "<h3>✅ Booking Rejected Successfully!</h3>";
    echo "<p>A rejection email should have been sent to: <strong>{$booking['guest_email']}</strong></p>";
    echo "<p>Check your inbox and spam folder!</p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; color: #721c24; padding: 20px; border: 1px solid #f5c6cb; border-radius: 8px; margin: 15px 0;'>";
    echo "<h3>❌ Rejection Failed</h3>";
    echo "<p>Error: " . ($rejectResult['message'] ?? 'Unknown error') . "</p>";
    echo "</div>";
}

echo "<hr>";

echo "<h2>Summary:</h2>";
echo "<ul>";
echo "<li><strong>Booking ID:</strong> {$booking['booking_id']}</li>";
echo "<li><strong>Guest Email:</strong> {$booking['guest_email']}</li>";
echo "<li><strong>Approval Test:</strong> " . ($approveResult['success'] ? '✅ SUCCESS' : '❌ FAILED') . "</li>";
echo "<li><strong>Rejection Test:</strong> " . ($rejectResult['success'] ? '✅ SUCCESS' : '❌ FAILED') . "</li>";
echo "</ul>";

echo "<p><strong>📧 Check your email at: {$booking['guest_email']}</strong></p>";
echo "<p>You should have received 2 emails:</p>";
echo "<ol>";
echo "<li>Booking Approved email</li>";
echo "<li>Booking Rejected email</li>";
echo "</ol>";

echo "<hr>";
echo "<p><a href='index.html' style='background: #B8860B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>← Back to Home</a></p>";
echo "<p><a href='admin/csr-dashboard.html' style='background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-left: 10px;'>Go to CSR Dashboard</a></p>";
?>
