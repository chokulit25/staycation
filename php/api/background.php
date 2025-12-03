<?php
// Suppress all PHP errors and warnings to prevent HTML output
error_reporting(0);
ini_set('display_errors', 0);
ini_set('log_errors', 0);

// Clean output buffer to prevent any stray output
while (ob_get_level()) {
    ob_end_clean();
}
ob_start();

if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}

// Clear any previous output and set clean headers
ob_clean();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

class BackgroundAPI {
    private $backgroundPath;

    public function __construct() {
        // Background image is stored in the root directory
        $this->backgroundPath = dirname(dirname(__DIR__)) . '/bg.jpg';
    }

    public function uploadBackground() {
        try {
            // Check if file was uploaded
            if (!isset($_FILES['background'])) {
                return ['success' => false, 'message' => 'No file uploaded'];
            }

            $uploadedFile = $_FILES['background'];

            // Check for upload errors
            if ($uploadedFile['error'] !== UPLOAD_ERR_OK) {
                $errorMessages = [
                    UPLOAD_ERR_INI_SIZE => 'File too large (server limit)',
                    UPLOAD_ERR_FORM_SIZE => 'File too large (form limit)',
                    UPLOAD_ERR_PARTIAL => 'File only partially uploaded',
                    UPLOAD_ERR_NO_FILE => 'No file uploaded',
                    UPLOAD_ERR_NO_TMP_DIR => 'No temporary directory',
                    UPLOAD_ERR_CANT_WRITE => 'Cannot write to disk',
                    UPLOAD_ERR_EXTENSION => 'Upload stopped by extension'
                ];
                $message = isset($errorMessages[$uploadedFile['error']])
                    ? $errorMessages[$uploadedFile['error']]
                    : 'Unknown upload error';
                return ['success' => false, 'message' => $message];
            }

            // Validate file size (max 10MB)
            if ($uploadedFile['size'] > 10 * 1024 * 1024) {
                return ['success' => false, 'message' => 'File too large. Maximum size is 10MB.'];
            }

            // Validate file type using file extension as backup
            $fileExt = strtolower(pathinfo($uploadedFile['name'], PATHINFO_EXTENSION));
            $allowedExts = ['jpg', 'jpeg', 'png', 'webp'];

            if (!in_array($fileExt, $allowedExts)) {
                return ['success' => false, 'message' => 'Invalid file type. Only JPG, PNG, and WebP are allowed.'];
            }

            // Additional MIME type validation
            $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            if (function_exists('finfo_open')) {
                $finfo = finfo_open(FILEINFO_MIME_TYPE);
                if ($finfo) {
                    $mimeType = finfo_file($finfo, $uploadedFile['tmp_name']);
                    finfo_close($finfo);
                    if (!in_array($mimeType, $allowedTypes)) {
                        return ['success' => false, 'message' => 'Invalid file type detected.'];
                    }
                }
            }

            // Create backup of current background
            if (file_exists($this->backgroundPath)) {
                $backupPath = dirname($this->backgroundPath) . '/bg_backup_' . date('Y-m-d_H-i-s') . '.jpg';
                @copy($this->backgroundPath, $backupPath);
                $this->cleanupBackups();
            }

            // For JPG files, move directly
            if ($fileExt === 'jpg' || $fileExt === 'jpeg') {
                if (@move_uploaded_file($uploadedFile['tmp_name'], $this->backgroundPath)) {
                    return [
                        'success' => true,
                        'message' => 'Background updated successfully',
                        'timestamp' => time()
                    ];
                } else {
                    return ['success' => false, 'message' => 'Failed to save uploaded file. Check permissions.'];
                }
            } else {
                // For non-JPG files, we need to convert but GD is not available
                // Let's save with the original extension for now
                $targetPath = dirname($this->backgroundPath) . '/bg.' . $fileExt;
                if (@move_uploaded_file($uploadedFile['tmp_name'], $targetPath)) {
                    // Try to rename to .jpg extension
                    if (@rename($targetPath, $this->backgroundPath)) {
                        return [
                            'success' => true,
                            'message' => 'Background updated successfully (saved as ' . $fileExt . ' format)',
                            'timestamp' => time()
                        ];
                    } else {
                        return [
                            'success' => true,
                            'message' => 'Background uploaded but saved as bg.' . $fileExt . ' (GD extension not configured for conversion)',
                            'timestamp' => time()
                        ];
                    }
                } else {
                    return ['success' => false, 'message' => 'Failed to save uploaded file. Check permissions.'];
                }
            }

        } catch (Exception $e) {
            return ['success' => false, 'message' => 'Server error: ' . $e->getMessage()];
        }
    }

    // convertToJpg function removed - GD extension not properly configured
    // Images will be saved in their original format

    private function cleanupBackups() {
        $backupDir = dirname($this->backgroundPath);
        $backupFiles = glob($backupDir . '/bg_backup_*.jpg');

        if (count($backupFiles) > 5) {
            // Sort by modification time (oldest first)
            usort($backupFiles, function($a, $b) {
                return filemtime($a) - filemtime($b);
            });

            // Remove oldest backups, keep only 5 most recent
            $filesToDelete = array_slice($backupFiles, 0, count($backupFiles) - 5);
            foreach ($filesToDelete as $file) {
                unlink($file);
            }
        }
    }

    public function getBackgroundInfo() {
        try {
            if (!file_exists($this->backgroundPath)) {
                return ['success' => false, 'message' => 'Background file not found'];
            }

            $fileInfo = [
                'size' => filesize($this->backgroundPath),
                'modified' => filemtime($this->backgroundPath),
                'exists' => true
            ];

            return ['success' => true, 'info' => $fileInfo];

        } catch (Exception $e) {
            error_log("Background info error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Error getting background info'];
        }
    }
}

// Handle API requests
try {
    $backgroundAPI = new BackgroundAPI();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    switch ($method . ':' . $action) {
        case 'POST:upload':
            $result = $backgroundAPI->uploadBackground();
            while (ob_get_level()) ob_end_clean();
            header('Content-Type: application/json');
            echo json_encode($result);
            exit();

        case 'GET:info':
            $result = $backgroundAPI->getBackgroundInfo();
            while (ob_get_level()) ob_end_clean();
            header('Content-Type: application/json');
            echo json_encode($result);
            exit();

        default:
            while (ob_get_level()) ob_end_clean();
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'Invalid API endpoint']);
            exit();
    }

} catch (Exception $e) {
    @error_log("Background API error: " . $e->getMessage());
    while (ob_get_level()) ob_end_clean();
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
    exit();
}
?>