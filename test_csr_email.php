<?php
/**
 * Test CSR Email Sending
 * This simulates what happens when CSR approves/rejects a booking
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Testing CSR Email System</h1>";
echo "<p>This will test the approve/reject email functionality</p>";

// Include required files
require_once 'php/config/database_mysql.php';
require_once 'php/config/smtp_config.php';

$db = new MySQLCLI();

// Get a test booking
$query = "SELECT b.*, h.name as haven_name
          FROM bookings b
          LEFT JOIN havens h ON b.haven_id = h.id
          ORDER BY b.created_at DESC
          LIMIT 1";
$bookings = $db->queryWithColumns($query);

if (empty($bookings)) {
    echo "<p style='color: red;'>❌ No bookings found in database. Please create a booking first.</p>";
    exit;
}

$booking = $bookings[0];

echo "<h2>Test Booking Found:</h2>";
echo "<pre>";
echo "Booking ID: " . $booking['booking_id'] . "\n";
echo "Guest Name: " . $booking['guest_name'] . "\n";
echo "Guest Email: " . $booking['guest_email'] . "\n";
echo "Haven: " . $booking['haven_name'] . "\n";
echo "Status: " . $booking['status'] . "\n";
echo "</pre>";

echo "<hr>";
echo "<h2>Testing Approval Email:</h2>";

// Test sending approval email
$mailer = new SMTPMailer();

$emailData = [
    'booking_id' => $booking['booking_id'],
    'guest_email' => $booking['guest_email'],
    'guest_name' => $booking['guest_name'],
    'haven_name' => $booking['haven_name'] ?? 'N/A',
    'check_in_date' => $booking['check_in_date'],
    'check_in_time' => $booking['check_in_time'],
    'check_out_date' => $booking['check_out_date'],
    'check_out_time' => $booking['check_out_time'],
    'total_amount' => $booking['total_amount']
];

echo "<p>Sending approval email to: <strong>{$booking['guest_email']}</strong></p>";
$approveResult = $mailer->sendBookingStatusEmail($emailData, 'approved');

if ($approveResult['success']) {
    echo "<div style='background: #d4edda; padding: 20px; border: 1px solid #c3e6cb; border-radius: 5px; margin: 10px 0;'>";
    echo "<h3>✅ Approval Email Sent Successfully!</h3>";
    echo "<p>Check the inbox for: {$booking['guest_email']}</p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; border: 1px solid #f5c6cb; border-radius: 5px; margin: 10px 0;'>";
    echo "<h3>❌ Failed to Send Approval Email</h3>";
    echo "<p>Error: {$approveResult['message']}</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>Testing Rejection Email:</h2>";

echo "<p>Sending rejection email to: <strong>{$booking['guest_email']}</strong></p>";
$rejectResult = $mailer->sendBookingStatusEmail($emailData, 'rejected');

if ($rejectResult['success']) {
    echo "<div style='background: #d4edda; padding: 20px; border: 1px solid #c3e6cb; border-radius: 5px; margin: 10px 0;'>";
    echo "<h3>✅ Rejection Email Sent Successfully!</h3>";
    echo "<p>Check the inbox for: {$booking['guest_email']}</p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; border: 1px solid #f5c6cb; border-radius: 5px; margin: 10px 0;'>";
    echo "<h3>❌ Failed to Send Rejection Email</h3>";
    echo "<p>Error: {$rejectResult['message']}</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>Summary:</h2>";
echo "<ul>";
echo "<li>Approval Email: " . ($approveResult['success'] ? '✅ SUCCESS' : '❌ FAILED') . "</li>";
echo "<li>Rejection Email: " . ($rejectResult['success'] ? '✅ SUCCESS' : '❌ FAILED') . "</li>";
echo "</ul>";

echo "<p><strong>Note:</strong> Check your email inbox and spam folder at: <strong>{$booking['guest_email']}</strong></p>";

echo "<hr>";
echo "<p><a href='index.html' style='background: #B8860B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>← Back to Home</a></p>";
echo "<p><a href='admin/csr-dashboard.html' style='background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-left: 10px;'>Go to CSR Dashboard</a></p>";
?>
