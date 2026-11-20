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

# Pastikan symbolic link storage publik tersedia
if [ ! -L /var/www/html/public/storage ]; then
    echo "Creating storage symlink..."
    php artisan storage:link || true
fi

# Konfigurasi OPcache untuk PHP CLI agar file bytecode disimpan di RAM container
# Menghindari pembacaan disk berulang dari host Windows WSL2 bind mount
mkdir -p /tmp/opcache
cat << 'EOF' > /usr/local/etc/php/conf.d/docker-php-ext-opcache.ini
zend_extension=opcache
opcache.enable=1
opcache.enable_cli=1
opcache.memory_consumption=256
opcache.interned_strings_buffer=32
opcache.max_accelerated_files=20000
opcache.revalidate_freq=2
opcache.validate_timestamps=1
opcache.file_cache=/tmp/opcache
EOF

# Jalankan command utama
exec "$@"
