<?php
/**
 * =================================================================
 * BASE64 TO FILE CONVERTER
 * =================================================================
 * This script converts Base64 images stored in the database to
 * actual image files, compresses them, and updates the database
 * with file paths instead of Base64 data.
 *
 * BENEFITS:
 * - 70-80% smaller file sizes (compressed JPG at 85% quality)
 * - Much faster page loading
 * - Browser can cache images
 * - Reduced database size
 * =================================================================
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);
set_time_limit(300); // 5 minutes

require_once 'config/database_mysql.php';

// Configuration
$imageDir = __DIR__ . '/../images/havens';
$webPath = 'images/havens/';
$compressionQuality = 85; // 85% quality - excellent balance

// Statistics
$stats = [
    'total' => 0,
    'converted' => 0,
    'skipped' => 0,
    'errors' => 0,
    'originalSize' => 0,
    'newSize' => 0
];

echo "=================================================================\n";
echo "            BASE64 TO FILE CONVERTER\n";
echo "=================================================================\n\n";

// Step 1: Create images directory
if (!file_exists($imageDir)) {
    mkdir($imageDir, 0755, true);
    echo "✅ Created directory: $imageDir\n\n";
} else {
    echo "ℹ️  Directory already exists: $imageDir\n\n";
}

try {
    $db = new MySQLCLI();

    // Step 2: Add file_path column if it doesn't exist
    echo "📋 Checking database schema...\n";
    try {
        $db->query("ALTER TABLE photo_tour ADD COLUMN file_path VARCHAR(255) DEFAULT NULL AFTER image_data");
        echo "✅ Added 'file_path' column to photo_tour table\n\n";
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate column') !== false || strpos($e->getMessage(), 'column already exists') !== false) {
            echo "ℹ️  'file_path' column already exists\n\n";
        } else {
            echo "⚠️  Column check: " . $e->getMessage() . "\n\n";
        }
    }

    // Step 3: Get all images from photo_tour table
    echo "📊 Loading images from database...\n";
    $query = "SELECT id, haven_id, category, image_name, image_data, file_path FROM photo_tour ORDER BY haven_id, display_order";
    $images = $db->queryWithColumns($query);

    $stats['total'] = count($images);
    echo "Found {$stats['total']} images in photo_tour table\n\n";

    if ($stats['total'] == 0) {
        echo "⚠️  No images found in database. Exiting.\n";
        exit;
    }

    echo "🔄 Starting conversion process...\n";
    echo "-------------------------------------------------------------------\n";

    // Step 4: Process each image
    foreach ($images as $index => $image) {
        $imageNum = $index + 1;
        echo "\n[$imageNum/{$stats['total']}] Processing Image ID: {$image['id']}\n";
        echo "  Haven: {$image['haven_id']} | Category: {$image['category']}\n";

        try {
            // Skip if already converted
            if (!empty($image['file_path']) && file_exists($imageDir . '/' . basename($image['file_path']))) {
                echo "  ⏭️  Already converted (file exists)\n";
                $stats['skipped']++;
                continue;
            }

            // Extract and decode Base64
            $base64Data = $image['image_data'];

            if (empty($base64Data)) {
                throw new Exception("Empty image_data");
            }

            // Remove data:image/xxx;base64, prefix if present
            if (preg_match('/^data:image\/(\w+);base64,/', $base64Data, $matches)) {
                $imageType = $matches[1];
                $base64Data = preg_replace('/^data:image\/\w+;base64,/', '', $base64Data);
            } else {
                $imageType = 'jpeg'; // default
            }

            // Decode Base64
            $imageData = base64_decode($base64Data);
            if ($imageData === false) {
                throw new Exception("Failed to decode Base64");
            }

            $stats['originalSize'] += strlen($image['image_data']);

            // Generate clean filename
            $safeName = preg_replace('/[^a-zA-Z0-9_-]/', '_', $image['image_name']);
            $safeName = preg_replace('/_+/', '_', $safeName);

            // Determine file extension from image type
            $extension = 'jpg';
            if ($imageType == 'png') $extension = 'png';
            else if ($imageType == 'gif') $extension = 'gif';
            else if ($imageType == 'webp') $extension = 'webp';

            $fileName = "haven_{$image['haven_id']}_{$image['category']}_{$safeName}_{$image['id']}.{$extension}";
            $filePath = $imageDir . '/' . $fileName;
            $dbPath = $webPath . $fileName;

            // METHOD 1: Try GD library for compression (if available)
            if (function_exists('imagecreatefromstring')) {
                $gdImage = @imagecreatefromstring($imageData);
                if ($gdImage !== false) {
                    // Save as compressed JPEG (85% quality)
                    imagejpeg($gdImage, $filePath, $compressionQuality);
                    imagedestroy($gdImage);
                    $newSize = filesize($filePath);
                } else {
                    // GD failed, fall back to direct save
                    file_put_contents($filePath, $imageData);
                    $newSize = filesize($filePath);
                }
            } else {
                // METHOD 2: No GD library - save directly (no compression)
                // Still better than Base64 because browser can cache!
                file_put_contents($filePath, $imageData);
                $newSize = filesize($filePath);
            }
            $stats['newSize'] += $newSize;

            // Update database with file path
            $updateQuery = "UPDATE photo_tour SET file_path = ? WHERE id = ?";
            $db->query($updateQuery, [$dbPath, $image['id']]);

            // Calculate savings
            $originalSize = strlen($image['image_data']);
            $savings = round((1 - $newSize / $originalSize) * 100, 1);

            echo "  ✅ Converted successfully!\n";
            echo "     File: $fileName\n";
            echo "     Size: " . formatBytes($originalSize) . " → " . formatBytes($newSize) . " (saved {$savings}%)\n";

            $stats['converted']++;

        } catch (Exception $e) {
            echo "  ❌ Error: " . $e->getMessage() . "\n";
            $stats['errors']++;
        }
    }

    echo "\n\n=================================================================\n";
    echo "                    CONVERSION SUMMARY\n";
    echo "=================================================================\n";
    echo "Total images:        {$stats['total']}\n";
    echo "✅ Converted:         {$stats['converted']}\n";
    echo "⏭️  Skipped:          {$stats['skipped']}\n";
    echo "❌ Errors:            {$stats['errors']}\n";
    echo "-------------------------------------------------------------------\n";

    if ($stats['converted'] > 0) {
        $totalSavings = round((1 - $stats['newSize'] / $stats['originalSize']) * 100, 1);
        echo "Original total size: " . formatBytes($stats['originalSize']) . "\n";
        echo "New total size:      " . formatBytes($stats['newSize']) . "\n";
        echo "Total space saved:   {$totalSavings}% (" . formatBytes($stats['originalSize'] - $stats['newSize']) . ")\n";
        echo "-------------------------------------------------------------------\n";
        echo "\n🎉 SUCCESS! Your images are now {$totalSavings}% smaller!\n";
        echo "\n📌 NEXT STEPS:\n";
        echo "   1. Run: php update_api_for_file_paths.php\n";
        echo "   2. Test your website to ensure images load correctly\n";
        echo "   3. Once confirmed working, you can remove image_data from database\n";
    }

    echo "=================================================================\n";

} catch (Exception $e) {
    echo "\n❌ FATAL ERROR: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    exit(1);
}

/**
 * Format bytes to human-readable size
 */
function formatBytes($bytes) {
    if ($bytes >= 1048576) {
        return round($bytes / 1048576, 2) . ' MB';
    } elseif ($bytes >= 1024) {
        return round($bytes / 1024, 2) . ' KB';
    }
    return $bytes . ' bytes';
}

echo "\n✅ Script completed successfully!\n";
?>
