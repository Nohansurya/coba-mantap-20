#!/bin/sh
set -e

# Salin .env jika belum ada
if [ ! -f /var/www/html/.env ]; then
    echo "Creating .env from .env.example..."
    cp /var/www/html/.env.example /var/www/html/.env
fi

# Pastikan dependencies composer terinstal
if [ ! -f /var/www/html/vendor/autoload.php ]; then
    echo "Installing Composer dependencies (first time)..."
    composer install --no-interaction --prefer-dist
fi

# Generate APP_KEY otomatis jika belum ada
if ! grep -q "APP_KEY=base64:" /var/www/html/.env 2>/dev/null; then
    echo "Generating Application Key..."
    php artisan key:generate --force || true
fi

# Jalankan command utama
exec "$@"
