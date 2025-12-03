<?php
// Diagnostic logging to compare pending vs approve/reject email data

function logEmailData($type, $data, $status = null) {
    $logFile = __DIR__ . '/../../email_diagnostic.log';
    $timestamp = date('Y-m-d H:i:s');

    $logEntry = "\n\n=== EMAIL DIAGNOSTIC LOG ===\n";
    $logEntry .= "Timestamp: {$timestamp}\n";
    $logEntry .= "Type: {$type}\n";
    if ($status) {
        $logEntry .= "Status: {$status}\n";
    }
    $logEntry .= "Data: " . print_r($data, true) . "\n";
    $logEntry .= "=== END LOG ===\n";

    file_put_contents($logFile, $logEntry, FILE_APPEND);
}
?>
