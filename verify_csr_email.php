<?php
/**
 * Verify CSR API Email Integration
 * This checks if the CSR API has email code
 */

echo "<h1>Verifying CSR API Email Integration</h1>";

$csrApiFile = 'php/api/csr.php';

if (!file_exists($csrApiFile)) {
    echo "<p style='color: red;'>❌ CSR API file not found!</p>";
    exit;
}

$content = file_get_contents($csrApiFile);

echo "<h2>Checking for Email Code in CSR API...</h2>";

$checks = [
    'Email require statement' => 'require_once.*smtp_config\.php',
    'Email mailer creation' => '\$mailer\s*=\s*new\s*SMTPMailer',
    'Email send function' => 'sendBookingStatusEmail',
    'Status check for email' => "in_array.*status.*approved.*rejected",
    'Email logging' => 'CSR API:.*email'
];

echo "<table style='width: 100%; border-collapse: collapse; margin: 20px 0;'>";
echo "<tr style='background: #f0f0f0;'>";
echo "<th style='padding: 10px; border: 1px solid #ddd; text-align: left;'>Check</th>";
echo "<th style='padding: 10px; border: 1px solid #ddd; text-align: left;'>Status</th>";
echo "</tr>";

$allPass = true;
foreach ($checks as $name => $pattern) {
    $found = preg_match("/$pattern/i", $content);
    $status = $found ? "✅ FOUND" : "❌ MISSING";
    $color = $found ? "#d4edda" : "#f8d7da";

    echo "<tr style='background: $color;'>";
    echo "<td style='padding: 10px; border: 1px solid #ddd;'>$name</td>";
    echo "<td style='padding: 10px; border: 1px solid #ddd;'><strong>$status</strong></td>";
    echo "</tr>";

    if (!$found) $allPass = false;
}
echo "</table>";

if ($allPass) {
    echo "<div style='background: #d4edda; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h3>✅ Email Code is Present in CSR API</h3>";
    echo "<p>The CSR API file contains all necessary email code.</p>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h3>❌ Email Code is MISSING from CSR API</h3>";
    echo "<p>Some required code is missing. This means emails won't be sent when CSR approves/rejects.</p>";
    echo "</div>";
}

// Show the actual email code section
echo "<hr>";
echo "<h2>Email Code Section from CSR API:</h2>";
echo "<details style='margin: 10px 0;'>";
echo "<summary style='cursor: pointer; padding: 10px; background: #f0f0f0; border-radius: 5px;'>Click to view the updateBookingStatus function</summary>";

// Extract the function
preg_match('/public function updateBookingStatus.*?^\s{4}\}/ms', $content, $matches);

if (!empty($matches[0])) {
    echo "<pre style='background: #2d2d2d; color: #f8f8f2; padding: 20px; overflow-x: auto; border-radius: 5px; margin-top: 10px;'>";
    echo htmlspecialchars($matches[0]);
    echo "</pre>";
} else {
    echo "<p style='color: red; margin-top: 10px;'>❌ Could not extract updateBookingStatus function</p>";
}

echo "</details>";

echo "<hr>";
echo "<h2>Now Test the Real CSR Dashboard:</h2>";
echo "<ol>";
echo "<li>Go to CSR Dashboard: <a href='admin/csr-dashboard.html' target='_blank' style='color: blue;'>Open CSR Dashboard</a></li>";
echo "<li>Find a pending booking</li>";
echo "<li>Click 'Approve' button</li>";
echo "<li>Check the guest's email inbox</li>";
echo "</ol>";

echo "<p><strong>If email still doesn't arrive after approving from dashboard:</strong></p>";
echo "<ul>";
echo "<li>Clear browser cache completely (Ctrl + Shift + Delete)</li>";
echo "<li>Close and reopen browser</li>";
echo "<li>Try approving again</li>";
echo "</ul>";

echo "<hr>";
echo "<h2>Quick Test Link:</h2>";
echo "<p><a href='test_csr_approve.php' style='background: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Run CSR API Test</a></p>";
echo "<p style='color: gray; font-size: 12px;'>This simulates what the dashboard does when you click approve</p>";
?>
