<?php
/**
 * Convert Base64 Images to Files
 * This script extracts base64 images from database and saves them as compressed JPG files
 */

require_once 'config/database_mysql.php';

// Create images directory if it doesn't exist
$imageDir = __DIR__ . '/../images/havens';
if (!file_exists($imageDir)) {
    mkdir($imageDir, 0755, true);
    echo "✅ Created directory: $imageDir\n";
}

try {
    // Get all images from database
    $stmt = $pdo->query("SELECT id, haven_id, name, data FROM haven_images ORDER BY haven_id, id");
    $images = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo "📊 Found " . count($images) . " images to convert\n\n";

    $converted = 0;
    $errors = 0;

    foreach ($images as $image) {
        try {
            // Extract base64 data
            $base64Data = $image['data'];

            // Remove data:image/xxx;base64, prefix if present
            if (strpos($base64Data, 'data:image') === 0) {
                $base64Data = preg_replace('/^data:image\/\w+;base64,/', '', $base64Data);
            }

            // Decode base64
            $imageData = base64_decode($base64Data);

            if ($imageData === false) {
                throw new Exception("Failed to decode base64 data");
            }

            // Create image from string
            $gdImage = imagecreatefromstring($imageData);

            if ($gdImage === false) {
                throw new Exception("Failed to create image from data");
            }

            // Generate filename
            $fileName = "haven_{$image['haven_id']}_photo_{$image['id']}.jpg";
            $filePath = $imageDir . '/' . $fileName;

            // Save as compressed JPEG (85% quality - good balance between size and quality)
            $success = imagejpeg($gdImage, $filePath, 85);

            if ($success) {
                // Update database with new file path
                $relativePath = "images/havens/" . $fileName;
                $updateStmt = $pdo->prepare("UPDATE haven_images SET file_path = ? WHERE id = ?");
                $updateStmt->execute([$relativePath, $image['id']]);

                // Get file size for comparison
                $originalSize = strlen($image['data']);
                $newSize = filesize($filePath);
                $savings = round((1 - $newSize / $originalSize) * 100, 1);

                echo "✅ Converted: {$fileName} (Saved {$savings}% - " . formatBytes($originalSize) . " → " . formatBytes($newSize) . ")\n";
                $converted++;
            } else {
                throw new Exception("Failed to save image file");
            }

            // Free memory
            imagedestroy($gdImage);

        } catch (Exception $e) {
            echo "❌ Error converting image ID {$image['id']}: " . $e->getMessage() . "\n";
            $errors++;
        }
    }

    echo "\n===========================================\n";
    echo "✅ Successfully converted: $converted images\n";
    echo "❌ Errors: $errors\n";
    echo "===========================================\n";

    // Add file_path column if it doesn't exist
    try {
        $pdo->exec("ALTER TABLE haven_images ADD COLUMN file_path VARCHAR(255) DEFAULT NULL");
        echo "✅ Added file_path column to haven_images table\n";
    } catch (PDOException $e) {
        // Column probably already exists
        if (strpos($e->getMessage(), 'Duplicate column') === false) {
            echo "ℹ️  file_path column already exists\n";
        }
    }

} catch (Exception $e) {
    echo "❌ Fatal error: " . $e->getMessage() . "\n";
}

function formatBytes($bytes) {
    if ($bytes >= 1048576) {
        return round($bytes / 1048576, 2) . ' MB';
    } elseif ($bytes >= 1024) {
        return round($bytes / 1024, 2) . ' KB';
    }
    return $bytes . ' bytes';
}
?>
