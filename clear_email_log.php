<?php
$logFile = __DIR__ . '/email_diagnostic.log';

if (file_exists($logFile)) {
    unlink($logFile);
    echo "✅ Log cleared successfully!<br><br>";
} else {
    echo "ℹ️ No log file to clear.<br><br>";
}

echo "<a href='check_email_log.php'>← Back to Log Viewer</a>";
?>
