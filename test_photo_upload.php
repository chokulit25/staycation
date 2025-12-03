<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<!DOCTYPE html><html><head><title>Photo Upload Test</title></head><body>";
echo "<h1>Photo Upload Test for Haven 9</h1>";

require_once __DIR__ . '/php/config/database_mysql.php';

// Test 1: Check if images directory exists
echo "<h2>Test 1: Directory Check</h2>";
$imageDir = __DIR__ . '/images/havens';
if (file_exists($imageDir)) {
    echo "✅ Directory exists: $imageDir<br>";
    echo "Directory permissions: " . substr(sprintf('%o', fileperms($imageDir)), -4) . "<br>";
} else {
    echo "❌ Directory does NOT exist: $imageDir<br>";
    if (mkdir($imageDir, 0755, true)) {
        echo "✅ Created directory<br>";
    } else {
        echo "❌ Failed to create directory<br>";
    }
}

// Test 2: Check current images in database
echo "<h2>Test 2: Database Check</h2>";
$db = new MySQLCLI();
$query = "SELECT id, category, image_name, file_path, LENGTH(image_data) as data_size
          FROM photo_tour WHERE haven_id = 9 ORDER BY category, display_order";
$images = $db->queryWithColumns($query);

echo "Found " . count($images) . " images in database:<br>";
echo "<table border='1' style='border-collapse: collapse;'>";
echo "<tr><th>ID</th><th>Category</th><th>Image Name</th><th>File Path</th><th>Data Size (bytes)</th><th>File Exists?</th><th>File Size</th></tr>";

foreach ($images as $img) {
    echo "<tr>";
    echo "<td>{$img['id']}</td>";
    echo "<td>{$img['category']}</td>";
    echo "<td>{$img['image_name']}</td>";
    echo "<td>{$img['file_path']}</td>";
    echo "<td>{$img['data_size']}</td>";

    if ($img['file_path']) {
        $fullPath = __DIR__ . '/' . $img['file_path'];
        if (file_exists($fullPath)) {
            $size = filesize($fullPath);
            echo "<td>✅ Yes</td>";
            echo "<td>" . number_format($size) . " bytes</td>";

            // Check if it's a valid image
            if ($size < 100) {
                echo "<td style='color:red'>⚠️ TOO SMALL - CORRUPTED!</td>";
            } else {
                $imageInfo = @getimagesize($fullPath);
                if ($imageInfo) {
                    echo "<td style='color:green'>✅ Valid {$imageInfo['mime']}</td>";
                } else {
                    echo "<td style='color:red'>❌ Not a valid image</td>";
                }
            }
        } else {
            echo "<td>❌ No</td>";
            echo "<td>-</td>";
            echo "<td style='color:red'>❌ File not found</td>";
        }
    } else {
        echo "<td>-</td>";
        echo "<td>Using Base64</td>";
        echo "<td>-</td>";
    }
    echo "</tr>";
}
echo "</table>";

// Test 3: Create a small test image
echo "<h2>Test 3: Create Test Image</h2>";

// Create a simple 1x1 red pixel PNG in base64
$testBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
$testImageData = base64_decode($testBase64);

$testFileName = 'test_image_' . time() . '.png';
$testFullPath = $imageDir . '/' . $testFileName;
$testWebPath = 'images/havens/' . $testFileName;

if (file_put_contents($testFullPath, $testImageData)) {
    $savedSize = filesize($testFullPath);
    echo "✅ Test image saved: $testWebPath<br>";
    echo "File size: $savedSize bytes<br>";

    // Verify it's a valid image
    $imageInfo = @getimagesize($testFullPath);
    if ($imageInfo) {
        echo "✅ Valid image: {$imageInfo['mime']} ({$imageInfo[0]}x{$imageInfo[1]})<br>";
        echo "<img src='$testWebPath' alt='Test' style='border:1px solid red; width:50px; height:50px;'><br>";
    } else {
        echo "❌ Invalid image file<br>";
    }

    // Clean up test file
    unlink($testFullPath);
    echo "🗑️ Test file deleted<br>";
} else {
    echo "❌ Failed to save test image<br>";
}

// Test 4: Test Base64 encoding/decoding
echo "<h2>Test 4: Base64 Encoding Test</h2>";

$testData = "Hello, this is a test!";
$encoded = base64_encode($testData);
$decoded = base64_decode($encoded);

echo "Original: $testData<br>";
echo "Encoded: $encoded<br>";
echo "Decoded: $decoded<br>";
echo ($testData === $decoded ? "✅ Base64 encode/decode works correctly<br>" : "❌ Base64 encode/decode FAILED<br>");

// Test 5: Check PHP image processing capabilities
echo "<h2>Test 5: PHP Image Support</h2>";
echo "GD Library: " . (extension_loaded('gd') ? "✅ Enabled" : "❌ Disabled") . "<br>";
if (extension_loaded('gd')) {
    $gdInfo = gd_info();
    echo "GD Version: {$gdInfo['GD Version']}<br>";
    echo "JPEG Support: " . ($gdInfo['JPEG Support'] ? "✅ Yes" : "❌ No") . "<br>";
    echo "PNG Support: " . ($gdInfo['PNG Support'] ? "✅ Yes" : "❌ No") . "<br>";
}

echo "</body></html>";
?>
