<?php
/**
 * Test sending to roca email after Gmail settings fix
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Testing Email to roca.erwin.07312002@gmail.com</h1>";
echo "<p style='background: #fff3cd; padding: 15px; border-radius: 8px;'>";
echo "⚠️ <strong>Before running this test, make sure you've:</strong><br>";
echo "1. ✅ Added hyvercasim12@gmail.com to contacts<br>";
echo "2. ✅ Created Gmail filter to never send to spam<br>";
echo "3. ✅ Checked spam folder for old emails and marked 'Not spam'";
echo "</p>";

require_once 'php/config/smtp_config.php';

$mailer = new SMTPMailer();

$emailData = [
    'booking_id' => 'BK-TEST-' . time(),
    'guest_email' => 'roca.erwin.07312002@gmail.com',
    'guest_name' => 'Erwin Roca',
    'haven_name' => 'Haven 9',
    'check_in_date' => '2025-10-28',
    'check_in_time' => '09:00:00',
    'check_out_date' => '2025-10-28',
    'check_out_time' => '15:00:00',
    'total_amount' => 999
];

echo "<h2>Sending APPROVAL Email...</h2>";
echo "<p>To: <strong>roca.erwin.07312002@gmail.com</strong></p>";

$result = $mailer->sendBookingStatusEmail($emailData, 'approved');

if ($result['success']) {
    echo "<div style='background: #d4edda; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>✅ Email Sent Successfully!</h3>";
    echo "<p><strong>NOW CHECK THESE PLACES:</strong></p>";
    echo "<ol>";
    echo "<li>📧 <strong>Inbox</strong> - Check primary inbox</li>";
    echo "<li>🗑️ <strong>Spam folder</strong> - Most likely here if settings not updated</li>";
    echo "<li>📱 <strong>Promotions tab</strong> - If Gmail tabs are enabled</li>";
    echo "<li>📬 <strong>All Mail</strong> - Search for: from:hyvercasim12@gmail.com</li>";
    echo "</ol>";
    echo "<p style='margin-top: 20px;'><a href='https://mail.google.com' target='_blank' style='background: #B8860B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Open Gmail Now →</a></p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; margin: 10px 0; border-radius: 8px;'>";
    echo "<h3>❌ Failed to Send</h3>";
    echo "<p>Error: {$result['message']}</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>📋 Troubleshooting Checklist:</h2>";
echo "<table style='width: 100%; border-collapse: collapse;'>";
echo "<tr style='background: #f0f0f0;'><th style='padding: 10px; text-align: left; border: 1px solid #ddd;'>Action</th><th style='padding: 10px; text-align: left; border: 1px solid #ddd;'>Status</th></tr>";
echo "<tr><td style='padding: 10px; border: 1px solid #ddd;'>Added hyvercasim12@gmail.com to contacts</td><td style='padding: 10px; border: 1px solid #ddd;'>☐ Done</td></tr>";
echo "<tr><td style='padding: 10px; border: 1px solid #ddd;'>Created Gmail filter (Never send to spam)</td><td style='padding: 10px; border: 1px solid #ddd;'>☐ Done</td></tr>";
echo "<tr><td style='padding: 10px; border: 1px solid #ddd;'>Checked spam folder</td><td style='padding: 10px; border: 1px solid #ddd;'>☐ Done</td></tr>";
echo "<tr><td style='padding: 10px; border: 1px solid #ddd;'>Marked old emails as 'Not spam'</td><td style='padding: 10px; border: 1px solid #ddd;'>☐ Done</td></tr>";
echo "</table>";
?>
