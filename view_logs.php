<?php
header('Content-Type: text/plain');

$logFile = 'C:\xampppp\apache\logs\staycationhaven-error.log';

if (file_exists($logFile)) {
    $lines = file($logFile);
    $lastLines = array_slice($lines, -100); // Last 100 lines

    // Filter for haven/image related logs
    $filtered = array_filter($lastLines, function($line) {
        return stripos($line, 'haven') !== false ||
               stripos($line, 'image') !== false ||
               stripos($line, 'UPDATE') !== false ||
               stripos($line, 'Processing') !== false;
    });

    if (empty($filtered)) {
        echo "No haven/image related logs found in last 100 lines.\n\n";
        echo "Last 20 lines:\n";
        echo implode('', array_slice($lastLines, -20));
    } else {
        echo "=== HAVEN/IMAGE RELATED LOGS (Last 100 lines) ===\n\n";
        echo implode('', $filtered);
    }
} else {
    echo "Log file not found: $logFile";
}
?>
