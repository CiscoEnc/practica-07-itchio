<?php
declare(strict_types=1);

$getEnv = static function (string $key, string $default): string {
    $value = getenv($key);
    return $value === false ? $default : $value;
};

return [
    'db_host' => $getEnv('DB_HOST', 'sql112.infinityfree.com'),
    'db_port' => $getEnv('DB_PORT', '3306'),
    'db_name' => $getEnv('DB_NAME', 'if0_43569690_phytoatlas'),
    'db_user' => $getEnv('DB_USER', 'if0_43569690'),
    'db_pass' => $getEnv('DB_PASS', 'CDG1906kf'),
];