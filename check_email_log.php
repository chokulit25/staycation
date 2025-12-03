<!DOCTYPE html>
<html>
<head>
    <title>Email Diagnostic Log Viewer</title>
    <style>
        body { font-family: monospace; padding: 20px; background: #1a1a1a; color: #0f0; }
        h1 { color: #fff; }
        .log-entry { background: #2a2a2a; padding: 15px; margin: 10px 0; border-left: 4px solid #0f0; }
        .type-pending { border-left-color: #ff0; }
        .type-approve { border-left-color: #0f0; }
        .type-reject { border-left-color: #f00; }
        .timestamp { color: #888; }
        .data { color: #0ff; white-space: pre-wrap; }
        button { background: #0f0; color: #000; border: none; padding: 10px 20px; cursor: pointer; font-weight: bold; margin: 10px 5px; }
        button:hover { background: #0d0; }
        .clear-btn { background: #f00; color: #fff; }
        .clear-btn:hover { background: #d00; }
    </style>
</head>
<body>
    <h1>📧 Email Diagnostic Log</h1>
    <p>This shows EVERY email attempt (pending, approve, reject)</p>

    <button onclick="location.reload()">🔄 Refresh</button>
    <button class="clear-btn" onclick="clearLog()">🗑️ Clear Log</button>

    <hr>

    <?php
    $logFile = __DIR__ . '/email_diagnostic.log';

    if (file_exists($logFile)) {
        $logContent = file_get_contents($logFile);

        if (empty(trim($logContent))) {
            echo "<p style='color: #ff0;'>⚠️ Log file exists but is empty. No emails have been sent yet.</p>";
        } else {
            // Split by log entries
            $entries = explode('=== EMAIL DIAGNOSTIC LOG ===', $logContent);

            // Reverse to show newest first
            $entries = array_reverse($entries);

            $count = 0;
            foreach ($entries as $entry) {
                $entry = trim($entry);
                if (empty($entry)) continue;

                $count++;

                // Determine type for color coding
                $class = 'log-entry';
                if (stripos($entry, 'Status: pending') !== false) {
                    $class .= ' type-pending';
                } elseif (stripos($entry, 'Status: approved') !== false) {
                    $class .= ' type-approve';
                } elseif (stripos($entry, 'Status: rejected') !== false) {
                    $class .= ' type-reject';
                }

                echo "<div class='{$class}'>";
                echo "<strong>Entry #{$count}</strong><br>";
                echo nl2br(htmlspecialchars($entry));
                echo "</div>";
            }

            echo "<p style='color: #0f0;'>✅ Total entries: {$count}</p>";
        }
    } else {
        echo "<p style='color: #f00;'>❌ Log file does not exist yet. Create a booking or approve/reject one to generate logs.</p>";
    }
    ?>

    <script>
    function clearLog() {
        if (confirm('Are you sure you want to clear the entire log?')) {
            window.location.href = 'clear_email_log.php';
        }
    }
    </script>
</body>
</html>
