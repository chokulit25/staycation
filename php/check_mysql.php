<?php
// Check MySQL connection capabilities

echo "Checking MySQL connection options...\n\n";

echo "1. Checking loaded extensions:\n";
$extensions = get_loaded_extensions();
foreach (['pdo', 'pdo_mysql', 'mysqli', 'mysql'] as $ext) {
    $loaded = in_array($ext, $extensions) ? 'YES' : 'NO';
    echo "   $ext: $loaded\n";
}

echo "\n2. Checking if we can load extensions dynamically:\n";

// Try to load pdo_mysql
if (!extension_loaded('pdo_mysql')) {
    echo "   Attempting to load pdo_mysql...\n";
    if (function_exists('dl')) {
        try {
            if (PHP_OS_FAMILY === 'Windows') {
                $result = @dl('php_pdo_mysql.dll');
            } else {
                $result = @dl('pdo_mysql.so');
            }
            echo "   Result: " . ($result ? 'SUCCESS' : 'FAILED') . "\n";
        } catch (Exception $e) {
            echo "   Error: " . $e->getMessage() . "\n";
        }
    } else {
        echo "   dl() function not available\n";
    }
}

// Try to load mysqli
if (!extension_loaded('mysqli')) {
    echo "   Attempting to load mysqli...\n";
    if (function_exists('dl')) {
        try {
            if (PHP_OS_FAMILY === 'Windows') {
                $result = @dl('php_mysqli.dll');
            } else {
                $result = @dl('mysqli.so');
            }
            echo "   Result: " . ($result ? 'SUCCESS' : 'FAILED') . "\n";
        } catch (Exception $e) {
            echo "   Error: " . $e->getMessage() . "\n";
        }
    }
}

echo "\n3. Final check after loading attempts:\n";
$extensions = get_loaded_extensions();
foreach (['pdo', 'pdo_mysql', 'mysqli', 'mysql'] as $ext) {
    $loaded = in_array($ext, $extensions) ? 'YES' : 'NO';
    echo "   $ext: $loaded\n";
}

echo "\n4. Checking if MySQL is running:\n";
$connection = @fsockopen('localhost', 3306, $errno, $errstr, 5);
if ($connection) {
    echo "   MySQL server is listening on port 3306\n";
    fclose($connection);
} else {
    echo "   Cannot connect to MySQL on port 3306: $errstr ($errno)\n";
}

echo "\n5. Checking XAMPP paths:\n";
$possiblePaths = [
    'C:\xampp\mysql\bin\mysql.exe',
    'C:\xampppp\mysql\bin\mysql.exe',
    'C:\Program Files\XAMPP\mysql\bin\mysql.exe'
];

foreach ($possiblePaths as $path) {
    if (file_exists($path)) {
        echo "   Found MySQL at: $path\n";
    }
}

echo "\nDone.\n";
?>