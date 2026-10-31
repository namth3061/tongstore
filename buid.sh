#!/usr/bin/env bash
# =============================================================================
# buid.sh — TongStore End-to-End Build & Launch Script
# =============================================================================
# Usage:
#   ./buid.sh              Full setup (DB init + seeder + frontend + nginx)
#   ./buid.sh --skip-db    Skip DB creation / migrations (assume existing)
#   ./buid.sh --seed-only  Run seeder only
#   ./buid.sh --dry-run    Show what would be executed
# =============================================================================

set -euo pipefail

# ── Colours ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; RESET='\033[0m'

log()  { printf "${GREEN}[✔]${RESET} %s\n" "$*"; }
info() { printf "${CYAN}[i]${RESET} %s\n" "$*"; }
warn() { printf "${YELLOW}[!]${RESET} %s\n" "$*"; }
die()  { printf "${RED}[✘]${RESET} %s\n" "$*"; exit 1; }

# ── Paths ────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
NGINX_AVAILABLE="/etc/nginx/sites-available"
NGINX_ENABLED="/etc/nginx/sites-enabled"
NGINX_CONF="$NGINX_AVAILABLE/tongsport.com"

# ── Config from .env ─────────────────────────────────────────────────────────
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-postges}"
DB_PASS="${DB_PASS:-Aa123456}"
DB_NAME="${DB_NAME:-tongstore}"
BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-3033}"
DOMAIN="${DOMAIN:-tongsport.com}"
SSL_ENABLED="${SSL_ENABLED:-false}"
ECOSYSTEM_FILE="${ECOSYSTEM_FILE:-$SCRIPT_DIR/ecosystem.config.js}"

# ── Flags ────────────────────────────────────────────────────────────────────
SKIP_DB=false
SEED_ONLY=false
DRY_RUN=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-db)   SKIP_DB=true;   shift ;;
    --seed-only) SEED_ONLY=true; SKIP_DB=false; shift ;;
    --dry-run)   DRY_RUN=true;   shift ;;
    *)           die "Unknown flag: $1" ;;
  esac
done

[[ "$DRY_RUN" == true ]] && {
  info "DRY-RUN mode — commands will be echoed only"
  RUN() { echo "  $ $*"; }
} || {
  RUN() { command "$@" || die "Command failed: $*"; }
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found: $1"
}

sql_escape() {
  # Escape single quotes for SQL string literals.
  printf "%s" "$1" | sed "s/'/''/g"
}

# ── Pre-flight ────────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}═══════════════════════════════════════════════════════════${RESET}"
echo -e "${BOLD}  TongStore — End-to-End Build & Launch${RESET}"
echo -e "${BOLD}═══════════════════════════════════════════════════════════${RESET}"
echo ""
info "Domain   : $DOMAIN"
info "SSL      : $SSL_ENABLED"
info "Backend  : http://localhost:$BACKEND_PORT"
info "Frontend : http://localhost:$FRONTEND_PORT"
info "DB       : $DB_HOST:$DB_PORT / $DB_NAME"
echo ""

if ! command -v python3 >/dev/null 2>&1 && ! command -v python >/dev/null 2>&1; then
  die "Required command not found: python3/python"
fi

# =============================================================================
# PHASE 1 — PostgreSQL
# =============================================================================
phase1() {
  echo ""
  echo -e "${BOLD}── Phase 1: PostgreSQL ───────────────────────────────────────${RESET}"

  if ! command -v psql >/dev/null 2>&1; then
    warn "psql not found — installing PostgreSQL server/client..."
    if command -v apt-get >/dev/null 2>&1; then
      RUN sudo apt-get update
      RUN sudo apt-get install -y postgresql postgresql-contrib
    elif command -v dnf >/dev/null 2>&1; then
      RUN sudo dnf install -y postgresql postgresql-server
      RUN sudo postgresql-setup --initdb || true
    elif command -v yum >/dev/null 2>&1; then
      RUN sudo yum install -y postgresql-server postgresql-contrib
      RUN sudo postgresql-setup initdb || true
    else
      die "Unsupported package manager. Install PostgreSQL manually."
    fi
  fi

  if command -v systemctl >/dev/null 2>&1; then
    RUN sudo systemctl enable postgresql || true
    RUN sudo systemctl start postgresql || true
  fi

  if [[ "$SKIP_DB" != true ]]; then
    local db_user_esc db_pass_esc db_name_esc
    db_user_esc="$(sql_escape "$DB_USER")"
    db_pass_esc="$(sql_escape "$DB_PASS")"
    db_name_esc="$(sql_escape "$DB_NAME")"

    info "Ensuring PostgreSQL role '$DB_USER' exists..."
    RUN sudo -u postgres psql -v ON_ERROR_STOP=1 -d postgres -c \
      "DO \$\$ BEGIN
         IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$db_user_esc') THEN
           CREATE ROLE \"$DB_USER\" WITH LOGIN PASSWORD '$db_pass_esc' CREATEDB;
         ELSE
           ALTER ROLE \"$DB_USER\" WITH LOGIN PASSWORD '$db_pass_esc' CREATEDB;
         END IF;
       END \$\$;"
    log "Role '$DB_USER' is ready"

    if sudo -u postgres psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$db_name_esc'" | grep -q 1; then
      warn "Database '$DB_NAME' exists — dropping it first"
      RUN sudo -u postgres psql -v ON_ERROR_STOP=1 -d postgres -c \
        "SELECT pg_terminate_backend(pid)
         FROM pg_stat_activity
         WHERE datname = '$db_name_esc'
           AND pid <> pg_backend_pid();"
      RUN sudo -u postgres psql -v ON_ERROR_STOP=1 -d postgres -c "DROP DATABASE \"$DB_NAME\";"
      log "Database '$DB_NAME' dropped"
    fi

    RUN sudo -u postgres psql -v ON_ERROR_STOP=1 -d postgres -c "CREATE DATABASE \"$DB_NAME\" OWNER \"$DB_USER\";"
    log "Database '$DB_NAME' created with owner '$DB_USER'"
  else
    info "Skipping DB creation (--skip-db)"
  fi
}

# =============================================================================
# PHASE 2 — Backend: Migrations + Seeder
# =============================================================================
phase2() {
  echo ""
  echo -e "${BOLD}── Phase 2: Backend — Migrations + Seeder ────────────────────${RESET}"

  # Detect Python
  local venv_py="$BACKEND_DIR/.venv/Scripts/python.exe"
  if [[ -f "$venv_py" ]]; then
    PY="$venv_py"
    info "Using .venv Python"
  else
    PY="python"
    warn "No .venv — using system Python"
  fi

  cd "$BACKEND_DIR"

  # Migrations
  info "Running Alembic migrations..."
  $PY -m alembic upgrade head 2>/dev/null || {
    warn "Alembic failed — stamping current head and retrying..."
    $PY -m alembic stamp 984658e883c2 2>/dev/null || true
    $PY -m alembic upgrade head || die "Migration failed"
  }
  log "Migrations applied"

  # Seeder
  info "Running seeder..."
  $PY << 'SEEDER_EOF' || die "Seeder failed"
import asyncio, sys
sys.path.insert(0, '.')

from features.models import Category, Product, Slide
from features.category.category_data import CATEGORIES
from features.slide.slide_data import SLIDES
from config.db import async_session
from sqlalchemy import select
from datetime import datetime, timezone

PRODUCTS_DATA = [
    # giay
    {"id": "p01","brand": "Nike",       "name": "Giày Sneaker Trắng Cổ Điển",    "category_id": "giay",     "price": 4500000, "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80",  "stock": 20},
    {"id": "p02","brand": "Timberland",  "name": "Giày Boot Da Đen",               "category_id": "giay",     "price": 6200000, "image": "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=500&q=80",  "stock": 15},
    {"id": "p03","brand": "Gucci",        "name": "Giày Loafer Da Nâu",             "category_id": "giay",     "price": 5500000, "image": "https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=500&q=80",  "stock": 10},
    {"id": "p04","brand": "Jimmy Choo",   "name": "Giày Cao Gót Mũi Nhọn",         "category_id": "giay",     "price": 3500000, "image": "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&q=80",  "stock": 12},
    {"id": "p05","brand": "Clarks",        "name": "Giày Oxford Công Sở",            "category_id": "giay",     "price": 4800000, "image": "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&q=80",  "stock": 8},
    {"id": "p06","brand": "Adidas",        "name": "Giày Thể Thao Nam Năng Động",   "category_id": "giay",     "price": 3200000, "image": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500&q=80",  "stock": 25},
    {"id": "p07","brand": "Vans",          "name": "Giày Slip-on Nữ Tiện Lợi",      "category_id": "giay",     "price": 2800000, "image": "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=500&q=80",  "stock": 18},
    {"id": "p08","brand": "Crocs",         "name": "Sandal Nữ Mùa Hè Cao Cấp",      "category_id": "giay",     "price": 1900000, "image": "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=500&q=80",  "stock": 30},
    {"id": "p25","brand": "Ecco",          "name": "Giày Lười Nam Nhập Khẩu",       "category_id": "giay",     "price": 2200000, "image": "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=500&q=80",  "stock": 14},
    {"id": "p26","brand": "Dr. Martens",  "name": "Boot Cổ Ngắn Thời Trang",        "category_id": "giay",     "price": 3100000, "image": "https://images.unsplash.com/photo-1605733160314-4fc7dac4bb16?w=500&q=80",  "stock": 16},
    {"id": "p27","brand": "Charles & Keith","name": "Giày Cao Gót 7cm",             "category_id": "giay",     "price": 1800000, "image": "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?w=500&q=80",  "stock": 20},
    {"id": "p28","brand": "Zara",          "name": "Sandal Bánh Mỳ Nữ",             "category_id": "giay",     "price": 1500000, "image": "https://images.unsplash.com/photo-1591348278863-a8fb3887e2aa?w=500&q=80",  "stock": 22},
    # tui
    {"id": "p09","brand": "Coach",         "name": "Túi Xách Da Màu Be",           "category_id": "tui",      "price": 7500000, "image": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=500&q=80",  "stock": 8},
    {"id": "p10","brand": "Michael Kors",  "name": "Túi Tote Da Đen",              "category_id": "tui",      "price": 8800000, "image": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80",  "stock": 6},
    {"id": "p11","brand": "Fossil",         "name": "Túi Đeo Chéo Nâu",             "category_id": "tui",      "price": 6900000, "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",  "stock": 10},
    {"id": "p12","brand": "Samsonite",     "name": "Balo Da Nam Cổ Điển",           "category_id": "tui",      "price": 5900000, "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",  "stock": 12},
    {"id": "p13","brand": "Pedro",         "name": "Túi Kẹp Nách Thời Trang",      "category_id": "tui",      "price": 3200000, "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80",  "stock": 15},
    {"id": "p14","brand": "Aldo",          "name": "Balo Canvas Mini Nữ",           "category_id": "tui",      "price": 2500000, "image": "https://images.unsplash.com/photo-1473186578172-c141e6798cf4?w=500&q=80",  "stock": 20},
    {"id": "p15","brand": "Montblanc",     "name": "Cặp Da Nam Công Sở",            "category_id": "tui",      "price": 8200000, "image": "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=500&q=80",  "stock": 5},
    {"id": "p16","brand": "Herschel",      "name": "Túi Du Lịch Cỡ Lớn",           "category_id": "tui",      "price": 9500000, "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",  "stock": 7},
    {"id": "p29","brand": "Tumi",          "name": "Túi Trống Du Lịch Nam",        "category_id": "tui",      "price": 4200000, "image": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=500&q=80",  "stock": 11},
    {"id": "p30","brand": "Kanken",        "name": "Balo Laptop Chống Nước",        "category_id": "tui",      "price": 1800000, "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80",  "stock": 25},
    {"id": "p31","brand": "Lyn",           "name": "Túi Xách Mini Dạo Phố",         "category_id": "tui",      "price": 2900000, "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80",  "stock": 18},
    {"id": "p32","brand": "Guess",          "name": "Túi Đeo Chéo Dáng Vuông",      "category_id": "tui",      "price": 3400000, "image": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80",  "stock": 14},
    # phu-kien
    {"id": "p17","brand": "Tommy Hilfiger","name": "Ví Da Bò Nam Cao Cấp",          "category_id": "phu-kien", "price": 1200000, "image": "https://images.unsplash.com/photo-1627123424574-724758594e93?w=500&q=80",  "stock": 30},
    {"id": "p18","brand": "Dior",           "name": "Ví Cầm Tay Nữ Dự Tiệc",        "category_id": "phu-kien", "price": 2100000, "image": "https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=500&q=80",  "stock": 20},
    {"id": "p19","brand": "Calvin Klein",   "name": "Thắt Lưng Da Nam Thời Trang",   "category_id": "phu-kien", "price": 1500000, "image": "https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=500&q=80",  "stock": 25},
    {"id": "p20","brand": "Ray-Ban",        "name": "Kính Râm Phân Cực",            "category_id": "phu-kien", "price": 3200000, "image": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&q=80",  "stock": 15},
    {"id": "p21","brand": "Tissot",         "name": "Đồng Hồ Nam Dây Da Đen",       "category_id": "phu-kien", "price": 8500000, "image": "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&q=80",  "stock": 8},
    {"id": "p22","brand": "Daniel Wellington","name": "Đồng Hồ Nữ Đính Đá",          "category_id": "phu-kien", "price": 9200000, "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80",  "stock": 7},
    {"id": "p23","brand": "Puma",           "name": "Mũ Lưỡi Trai Logo Nổi",         "category_id": "phu-kien", "price": 800000,  "image": "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=500&q=80",  "stock": 40},
    {"id": "p24","brand": "Hermes",         "name": "Khăn Lụa Họa Tiết Cao Cấp",    "category_id": "phu-kien", "price": 1100000, "image": "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=500&q=80",  "stock": 20},
    {"id": "p33","brand": "Pandora",         "name": "Dây Chuyền Bạc Ý",             "category_id": "phu-kien", "price": 1250000, "image": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&q=80",  "stock": 22},
    {"id": "p34","brand": "Swarovski",       "name": "Vòng Tay Đính Đá",             "category_id": "phu-kien", "price": 950000,  "image": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80",  "stock": 28},
    {"id": "p35","brand": "Oakley",          "name": "Mắt Kính Chống Tia UV",        "category_id": "phu-kien", "price": 1850000, "image": "https://images.unsplash.com/photo-1577803645773-f96470509666?w=500&q=80",  "stock": 16},
    {"id": "p36","brand": "Burberry",        "name": "Găng Tay Da Cừu",              "category_id": "phu-kien", "price": 2100000, "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80",  "stock": 12},
]

async def seed():
    now = datetime.now(timezone.utc)

    async with async_session() as sess:
        # Categories
        for cat in CATEGORIES:
            r = await sess.execute(select(Category).where(Category.id == cat["id"]))
            if r.scalar_one_or_none() is None:
                sess.add(Category(
                    id=cat["id"],
                    name=cat["id"].replace("-", "_"),
                    slug=cat["id"],
                    title=cat["title"],
                ))
        await sess.commit()
        print(f"[seeder] Categories: {len(CATEGORIES)}")

        # Slides
        for i, sl in enumerate(SLIDES):
            r = await sess.execute(select(Slide).where(Slide.id == str(sl["id"])))
            if r.scalar_one_or_none() is None:
                sess.add(Slide(
                    id=str(sl["id"]),
                    image=sl["image"],
                    title=sl["title"],
                    subtitle=sl["subtitle"],
                    cta=sl["cta"],
                    is_active=True,
                    sort_order=i + 1,
                ))
        await sess.commit()
        print(f"[seeder] Slides: {len(SLIDES)}")

        # Products
        cnt = 0
        for p in PRODUCTS_DATA:
            r = await sess.execute(select(Product).where(Product.id == p["id"]))
            if r.scalar_one_or_none() is None:
                sess.add(Product(
                    id=p["id"],
                    name=p["name"],
                    slug=p["id"],
                    brand=p["brand"],
                    category_id=p["category_id"],
                    cost_price=int(p["price"] * 0.6),
                    price=p["price"],
                    discount_percent=0,
                    image=p["image"],
                    description=f"Sản phẩm cao cấp từ thương hiệu {p['brand']}.",
                    stock_quantity=p["stock"],
                    default_unit="Cái",
                    created_at=now,
                    updated_at=now,
                ))
                cnt += 1
        await sess.commit()
        print(f"[seeder] Products: {cnt}/{len(PRODUCTS_DATA)} seeded")
        print("[seeder] Done")

asyncio.run(seed())
SEEDER_EOF

  log "Seeder completed"
  cd "$SCRIPT_DIR"
}

# =============================================================================
# PHASE 3 — Frontend Build
# =============================================================================
phase3() {
  echo ""
  echo -e "${BOLD}── Phase 3: Frontend Build ────────────────────────────────────${RESET}"

  cd "$FRONTEND_DIR"

  if [[ ! -f "node_modules/.package-lock.json" ]] && [[ ! -d "node_modules" ]]; then
    info "Installing npm dependencies..."
    RUN npm install
  fi

  info "Building Next.js (production)..."
  RUN npm run build
  log "Frontend built"

  cd "$SCRIPT_DIR"
}

# =============================================================================
# PHASE 4 — Nginx
# =============================================================================
phase4() {
  echo ""
  echo -e "${BOLD}── Phase 4: Nginx Setup ────────────────────────────────────────${RESET}"

  if ! command -v nginx &>/dev/null; then
    warn "nginx not found — skipping"
    info "  Ubuntu/Debian: sudo apt install nginx"
    info "  RHEL/CentOS:   sudo yum install nginx"
    return 0
  fi

  RUN mkdir -p "$NGINX_AVAILABLE"
  RUN mkdir -p "$NGINX_ENABLED"

  if [[ "$DRY_RUN" == true ]]; then
    info "[DRY-RUN] Would write: $NGINX_CONF"
    info "[DRY-RUN] Would link: $NGINX_ENABLED/tongsport.com"
    if [[ "$SSL_ENABLED" == "true" ]]; then
      info "[DRY-RUN] SSL mode: HTTPS enabled (expects /etc/letsencrypt/live/$DOMAIN/...)"
    else
      info "[DRY-RUN] SSL mode: HTTP only"
    fi
    return 0
  fi

  if [[ "$SSL_ENABLED" == "true" ]]; then
    cat > "$NGINX_CONF" << 'NGINX_EOF'
# ─────────────────────────────────────────────────────────────────────
# tongsport.com  —  Generated by buid.sh
# Replace SSL certs paths before production use.
# ─────────────────────────────────────────────────────────────────────

upstream frontend {
    server 127.0.0.1:FRONTEND_PORT;
}

upstream backend {
    server 127.0.0.1:BACKEND_PORT;
}

# ── HTTP → HTTPS ────────────────────────────────────────────────────
server {
    listen 80;
    server_name DOMAIN www.DOMAIN;

    location /.well-known/acme-challenge/ {
        root /var/www/letsencrypt;
    }
    location / { return 301 https://$host$request_uri; }
}

# ── HTTPS ────────────────────────────────────────────────────────────
server {
    listen 443 ssl http2;
    server_name DOMAIN www.DOMAIN;

    ssl_certificate     /etc/letsencrypt/live/DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/DOMAIN/privkey.pem;
    ssl_protocols        TLSv1.2 TLSv1.3;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options    "nosniff" always;
    add_header X-Frame-Options           "SAMEORIGIN" always;

    gzip on; gzip_vary on; gzip_min_length 1024;
    gzip_types text/plain text/css application/json
              application/javascript text/xml application/xml;

    # ── Frontend (Next.js) ─────────────────────────────────────────────
    location / {
        proxy_pass         http://frontend;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade    $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host       $host;
        proxy_set_header   X-Real-IP  $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }
#
#    # ── Backend API ────────────────────────────────────────────────────
#    location /api/ {
#        proxy_pass         http://backend;
#        proxy_http_version 1.1;
#        proxy_set_header   Host       $host;
#        proxy_set_header   X-Real-IP  $remote_addr;
#        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
#        proxy_set_header   X-Forwarded-Proto $scheme;
#        proxy_read_timeout 300;
#    }

    # ── Presigned media upload: browser PUTs raw file straight to FastAPI ──
    # (bypasses Next.js; streamed, not buffered → no 413 / OOM)
    location /api/v1/uploads/direct/ {
        proxy_pass               http://backend;
        client_max_body_size     300m;
        proxy_request_buffering  off;
        proxy_http_version       1.1;
        proxy_set_header         Host       $host;
        proxy_set_header         X-Real-IP  $remote_addr;
        proxy_set_header         X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header         X-Forwarded-Proto $scheme;
        proxy_read_timeout       600;
        proxy_send_timeout       600;
    }

    # ── Static uploads ─────────────────────────────────────────────────
    location /uploads/ {
        proxy_pass         http://backend;
    }

    # ── Next.js static assets ─────────────────────────────────────────
    location /_next/static/ {
        proxy_pass         http://frontend;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location /health {
        return 200 'OK';
        add_header Content-Type text/plain;
    }

    access_log /var/log/nginx/tongstore_access.log;
    error_log  /var/log/nginx/tongstore_error.log;
}
NGINX_EOF
  else
    cat > "$NGINX_CONF" << 'NGINX_EOF'
# ─────────────────────────────────────────────────────────────────────
# tongsport.com  —  Generated by buid.sh (HTTP only mode)
# ─────────────────────────────────────────────────────────────────────

upstream frontend {
    server 127.0.0.1:FRONTEND_PORT;
}

upstream backend {
    server 127.0.0.1:BACKEND_PORT;
}

server {
    listen 80;
    server_name DOMAIN www.DOMAIN;

    gzip on; gzip_vary on; gzip_min_length 1024;
    gzip_types text/plain text/css application/json
              application/javascript text/xml application/xml;

    # Frontend (Next.js)
    location / {
        proxy_pass         http://frontend;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade    $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host       $host;
        proxy_set_header   X-Real-IP  $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }

    # Backend API
    location /api/ {
        proxy_pass         http://backend;
        proxy_http_version 1.1;
        proxy_set_header   Host       $host;
        proxy_set_header   X-Real-IP  $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 300;
    }

    # ── Presigned media upload: browser PUTs raw file straight to FastAPI ──
    # (bypasses Next.js; streamed, not buffered → no 413 / OOM)
    location /api/v1/uploads/direct/ {
        proxy_pass               http://backend;
        client_max_body_size     300m;
        proxy_request_buffering  off;
        proxy_http_version       1.1;
        proxy_set_header         Host       $host;
        proxy_set_header         X-Real-IP  $remote_addr;
        proxy_set_header         X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header         X-Forwarded-Proto $scheme;
        proxy_read_timeout       600;
        proxy_send_timeout       600;
    }

    location /uploads/ {
        proxy_pass         http://backend;
    }

    location /_next/static/ {
        proxy_pass         http://frontend;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location /health {
        return 200 'OK';
        add_header Content-Type text/plain;
    }

    access_log /var/log/nginx/tongstore_access.log;
    error_log  /var/log/nginx/tongstore_error.log;
}
NGINX_EOF
  fi

  # Replace placeholder ports/domain in the config
  sed -i "s/FRONTEND_PORT/$FRONTEND_PORT/g" "$NGINX_CONF"
  sed -i "s/BACKEND_PORT/$BACKEND_PORT/g"  "$NGINX_CONF"
  sed -i "s/DOMAIN/$DOMAIN/g"               "$NGINX_CONF"

  log "Nginx config written: $NGINX_CONF"

  RUN ln -sf "$NGINX_CONF" "$NGINX_ENABLED/tongsport.com"
  info "Site linked: $NGINX_ENABLED/tongsport.com"

  if nginx -t 2>&1 | grep -q "syntax is okay"; then
    nginx -s reload
    log "Nginx config tested and reloaded"
  else
    warn "Nginx test failed — check $NGINX_CONF"
    nginx -t 2>&1
  fi

  cd "$SCRIPT_DIR"
}

# =============================================================================
# PHASE 5 — Launch Services
# =============================================================================
phase5() {
  echo ""
  echo -e "${BOLD}── Phase 5: Launch Services ───────────────────────────────────${RESET}"

  if [[ "$DRY_RUN" == true ]]; then
    info "[DRY-RUN] Would start:"
    echo "  PM2      : pm2 start $ECOSYSTEM_FILE --update-env"
    echo "  PM2 save : pm2 save"
    echo ""
    if [[ "$SSL_ENABLED" == "true" ]]; then
      info "Access: https://$DOMAIN"
    else
      info "Access: http://$DOMAIN"
    fi
    return 0
  fi

  if command -v pm2 >/dev/null 2>&1; then
    [[ -f "$ECOSYSTEM_FILE" ]] || die "Missing PM2 config: $ECOSYSTEM_FILE"

    info "Starting services via PM2 ecosystem..."
    BACKEND_PORT="$BACKEND_PORT" FRONTEND_PORT="$FRONTEND_PORT" RUN pm2 start "$ECOSYSTEM_FILE" --update-env
    RUN pm2 save || warn "pm2 save failed (you can run it manually)"
    log "PM2 services started"
  else
    warn "pm2 not found — fallback to nohup mode"

    # Kill any existing instances
    pkill -f "uvicorn.*main:app" 2>/dev/null || true
    pkill -f "next start"        2>/dev/null || true

    # Start backend
    info "Starting FastAPI on :$BACKEND_PORT ..."
    cd "$BACKEND_DIR"
    nohup python -m uvicorn main:app \
      --host 0.0.0.0 --port "$BACKEND_PORT" \
      > /tmp/tongstore_backend.log 2>&1 &
    echo $! > /tmp/tongstore_backend.pid
    log "Backend PID $(cat /tmp/tongstore_backend.pid)"

    # Start frontend
    info "Starting Next.js on :$FRONTEND_PORT ..."
    cd "$FRONTEND_DIR"
    nohup npm start \
      > /tmp/tongstore_frontend.log 2>&1 &
    echo $! > /tmp/tongstore_frontend.pid
    log "Frontend PID $(cat /tmp/tongstore_frontend.pid)"

    cd "$SCRIPT_DIR"
  fi

  # Wait for ready
  echo ""
  info "Waiting for services..."
  for i in {1..30}; do
    curl -sf "http://localhost:$BACKEND_PORT/health" >/dev/null 2>&1 && {
      log "Backend  READY — http://localhost:$BACKEND_PORT"
      break
    }
    sleep 1
  done
  for i in {1..30}; do
    curl -sf "http://localhost:$FRONTEND_PORT" >/dev/null 2>&1 && {
      log "Frontend READY — http://localhost:$FRONTEND_PORT"
      break
    }
    sleep 1
  done

  echo ""
  echo -e "${BOLD}═════════════════════════════════════════════════════════════${RESET}"
  echo -e "${BOLD}  TongStore is running!${RESET}"
  echo -e "${BOLD}═════════════════════════════════════════════════════════════${RESET}"
  echo ""
  if [[ "$SSL_ENABLED" == "true" ]]; then
    echo -e "  🌐  Website  : ${CYAN}https://$DOMAIN${RESET}   (via Nginx)"
  else
    echo -e "  🌐  Website  : ${CYAN}http://$DOMAIN${RESET}   (via Nginx)"
  fi
  echo -e "  🌐  Frontend : ${CYAN}http://localhost:$FRONTEND_PORT${RESET}"
  echo -e "  🔌  Backend  : ${CYAN}http://localhost:$BACKEND_PORT${RESET}"
  echo -e "  📚  API Docs : ${CYAN}http://localhost:$BACKEND_PORT/docs${RESET}"
  echo ""
  echo -e "  Logs:"
  if command -v pm2 >/dev/null 2>&1; then
    echo -e "    PM2 all  → pm2 logs"
    echo -e "    Backend  → pm2 logs tongstore-backend"
    echo -e "    Frontend → pm2 logs tongstore-frontend"
  else
    echo -e "    Backend  → tail -f /tmp/tongstore_backend.log"
    echo -e "    Frontend → tail -f /tmp/tongstore_frontend.log"
  fi
  echo -e "    Nginx    → tail -f /var/log/nginx/tongstore_error.log"
  echo ""
}

# =============================================================================
# MAIN
# =============================================================================
if [[ "$SEED_ONLY" == true ]]; then
  phase1
  phase2
elif [[ "$DRY_RUN" == true ]]; then
  phase1
  phase2
  phase3
  phase4
  phase5
else
  phase1
  phase2
  phase3
  phase4
  phase5
fi

log "All done!"
