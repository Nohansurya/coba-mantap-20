#!/bin/sh
set -e

# Salin .env jika belum ada
if [ ! -f /var/www/html/.env ]; then
    echo "Creating .env from .env.example..."
    cp /var/www/html/.env.example /var/www/html/.env
fi

# Pastikan dependensi Composer terinstal di volume Linux container (bukan bind mount Windows)
LOCK_HASH=""
if [ -f /var/www/html/composer.lock ]; then
    LOCK_HASH="$(sha256sum /var/www/html/composer.lock | awk '{print $1}')"
fi
INSTALLED_HASH="$(cat /var/www/html/vendor/.composer.lock.sha256 2>/dev/null || true)"

if [ ! -f /var/www/html/vendor/autoload.php ] || { [ -n "$LOCK_HASH" ] && [ "$LOCK_HASH" != "$INSTALLED_HASH" ]; }; then
    echo "Installing Composer dependencies into container volume..."
    composer install --no-interaction --prefer-dist --optimize-autoloader
    if [ -n "$LOCK_HASH" ]; then
        echo "$LOCK_HASH" > /var/www/html/vendor/.composer.lock.sha256
    fi
fi

# Generate APP_KEY otomatis jika belum ada
if ! grep -q "APP_KEY=base64:" /var/www/html/.env 2>/dev/null; then
    echo "Generating Application Key..."
    php artisan key:generate --force || true
fi

# Pastikan symbolic link storage publik valid di dalam container Linux
if [ ! -e /var/www/html/public/storage ]; then
    echo "Creating storage symlink..."
    rm -f /var/www/html/public/storage
    php artisan storage:link || true
fi

# Pastikan direktori storage & bootstrap/cache dapat ditulisi
chmod -R ugo+rwX /var/www/html/storage /var/www/html/bootstrap/cache 2>/dev/null || true

# Bersihkan cache bootstrap lama agar environment Docker selalu terbaca segar
php artisan optimize:clear >/dev/null 2>&1 || true

# Konfigurasi OPcache di shared memory PHP-FPM (plus CLI) untuk menghindari I/O disk berulang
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

# Jika command utama adalah nginx, jalankan PHP-FPM terlebih dahulu lalu tampilkan status server
if [ "$1" = "nginx" ]; then
    mkdir -p /run/nginx
    php-fpm -R
    echo "INFO  Server running on [http://0.0.0.0:8000] (Nginx + PHP-FPM)"
fi

exec "$@"
