FROM php:8.3-fpm-alpine

# Install system dependencies, Nginx, dan ekstensi PHP
RUN apk add --no-cache \
    nginx \
    git \
    curl \
    libpng-dev \
    libxml2-dev \
    zip \
    unzip \
    icu-dev \
    oniguruma-dev \
    sqlite-dev \
    linux-headers \
    && docker-php-ext-install pdo pdo_mysql pdo_sqlite mbstring bcmath intl opcache \
    && mkdir -p /run/nginx /var/log/nginx

# Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Set working directory
WORKDIR /var/www/html

# Konfigurasi Nginx, PHP-FPM, dan batas upload PHP
COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/php-fpm.conf /usr/local/etc/php-fpm.d/zzz-perf.conf
RUN { \
        echo "upload_max_filesize = 10M"; \
        echo "post_max_size = 12M"; \
    } > /usr/local/etc/php/conf.d/zz-uploads.ini

# Copy entrypoint script (konversi CRLF -> LF untuk kompatibilitas Windows)
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]

# Jalankan Nginx di foreground (PHP-FPM berjalan sebagai daemon via entrypoint)
CMD ["nginx", "-g", "daemon off;"]
