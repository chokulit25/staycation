<?php
header('Content-Type: text/html; charset=utf-8');

$conn = new mysqli("localhost", "root", "", "staycation_haven");

if ($conn->connect_error) die("Connection failed");

if ($conn->query("UPDATE havens SET status = 'deleted' WHERE id = 12")) {
    echo "<h2 style='color:green'>✓ Haven 6 DELETED</h2>";
    $r = $conn->query("SELECT status FROM havens WHERE id=12")->fetch_assoc();
    echo "<p>Status: <b>" . $r['status'] . "</b></p>";
    echo "<p><a href='admin/owner-dashboard.html'>Go to Dashboard & Refresh (F5)</a></p>";
} else {
    echo "<h2 style='color:red'>ERROR: " . $conn->error . "</h2>";
}
$conn->close();
?>
