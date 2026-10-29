<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Pengaturan CORS untuk komunikasi API dengan frontend SPA (React Vite).
    | max_age = 86400 (24 jam) memberitahu browser agar menyimpan cache hasil
    | preflight (OPTIONS) sehingga browser tidak mengirim request OPTIONS berulang
    | pada setiap reload/request berikutnya.
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'up'],

    'allowed_methods' => ['*'],

    'allowed_origins' => ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 86400,

    'supports_credentials' => false,

];
