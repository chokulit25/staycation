<?php
// Test email sending with Gmail SMTP
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Testing Email Configuration</h1>";

require_once 'php/config/smtp_config.php';

try {
    $mailer = new SMTPMailer();

    // Test booking data
    $testBookingData = [
        'booking_id' => 'TEST123',
        'guest_email' => 'rocachoco3@gmail.com',
        'guest_name' => 'Test User',
        'haven_name' => 'Test Haven',
        'check_in_date' => '2025-11-27',
        'check_in_time' => '14:00',
        'check_out_date' => '2025-11-27',
        'check_out_time' => '12:00',
        'duration_type' => '10h',
        'guest_count' => 1,
        'total_amount' => 1599.00,
        'downpayment' => 479.70
    ];

    echo "<p>Attempting to send test email to: " . $testBookingData['guest_email'] . "</p>";
    echo "<p>Using Gmail SMTP: smtp.gmail.com:587</p>";
    echo "<p>From: rocachoco3@gmail.com</p>";

    $result = $mailer->sendBookingConfirmationEmail($testBookingData);

    echo "<h2>Result:</h2>";
    echo "<pre>";
    print_r($result);
    echo "</pre>";

    if ($result['success']) {
        echo "<p style='color: green; font-weight: bold;'>✅ Email sent successfully!</p>";
        echo "<p>Check your inbox at rocachoco3@gmail.com (and spam folder)</p>";
    } else {
        echo "<p style='color: red; font-weight: bold;'>❌ Email failed to send</p>";
        echo "<p>Error: " . ($result['message'] ?? 'Unknown error') . "</p>";
    }

} catch (Exception $e) {
    echo "<p style='color: red; font-weight: bold;'>❌ Exception occurred:</p>";
    echo "<pre>" . $e->getMessage() . "</pre>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
?>
