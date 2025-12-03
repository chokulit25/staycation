<?php
/**
 * Test sending approval/rejection email to hyvercasim12@gmail.com
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Testing Email to hyvercasim12@gmail.com</h1>";

require_once 'php/config/smtp_config.php';

$mailer = new SMTPMailer();

// Test data
$emailData = [
    'booking_id' => 'BK6013',
    'guest_email' => 'hyvercasim12@gmail.com',  // YOUR EMAIL
    'guest_name' => 'Test User',
    'haven_name' => 'Haven 9',
    'check_in_date' => '2025-10-28',
    'check_in_time' => '09:00:00',
    'check_out_date' => '2025-10-28',
    'check_out_time' => '15:00:00',
    'total_amount' => 999
];

echo "<h2>Sending APPROVAL Email...</h2>";
$approveResult = $mailer->sendBookingStatusEmail($emailData, 'approved');

if ($approveResult['success']) {
    echo "<div style='background: #d4edda; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>✅ Approval Email Sent!</h3>";
    echo "<p>Check your inbox at: <strong>hyvercasim12@gmail.com</strong></p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>❌ Failed</h3>";
    echo "<p>Error: {$approveResult['message']}</p>";
    echo "</div>";
}

sleep(2);

echo "<hr>";
echo "<h2>Sending REJECTION Email...</h2>";
$rejectResult = $mailer->sendBookingStatusEmail($emailData, 'rejected');

if ($rejectResult['success']) {
    echo "<div style='background: #fff3cd; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>✅ Rejection Email Sent!</h3>";
    echo "<p>Check your inbox at: <strong>hyvercasim12@gmail.com</strong></p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>❌ Failed</h3>";
    echo "<p>Error: {$rejectResult['message']}</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>📧 CHECK YOUR EMAIL NOW!</h2>";
echo "<p>Go to: <a href='https://mail.google.com' target='_blank' style='background: #B8860B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Open Gmail</a></p>";
echo "<p>Email: <strong>hyvercasim12@gmail.com</strong></p>";
echo "<p>You should see 2 emails:</p>";
echo "<ul>";
echo "<li>✅ Booking Approved email</li>";
echo "<li>❌ Booking Update - Rejected email</li>";
echo "</ul>";
?>
