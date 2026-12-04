#!/bin/sh
set -e

# Pastikan direktori storage & cache ada dan dimiliki www-data dengan permission 775
mkdir -p \
    /var/www/html/storage/framework/cache/data \
    /var/www/html/storage/framework/sessions \
    /var/www/html/storage/framework/views \
    /var/www/html/storage/logs \
    /var/www/html/storage/app/public \
    /var/www/html/bootstrap/cache

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# Pastikan symbolic link public/storage valid
if [ ! -L /var/www/html/public/storage ]; then
    rm -rf /var/www/html/public/storage
    php artisan storage:link || true
fi

# Cache konfigurasi, route, dan event untuk performa produksi (tanpa migrate/seed otomatis)
if [ "$1" = "nginx" ]; then
    php artisan config:cache
    php artisan route:cache
    php artisan event:cache
    chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

    mkdir -p /run/nginx
    php-fpm -R
    echo "INFO  Production server running on [http://0.0.0.0:8000] (Nginx + PHP-FPM www-data)"
fi

exec "$@"
