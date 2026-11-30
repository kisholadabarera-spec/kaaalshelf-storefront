import JSZip from 'jszip';
import type { SiteSettings } from '../types.ts';

export interface PhpBundleFile {
  path: string;
  language: 'sql' | 'php' | 'css' | 'js' | 'txt';
  description: string;
  content: string;
}

function escapeSql(str: string): string {
  return (str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const IMAGE_FILES = [
  'store-hero.jpg',
  'gondola.jpg',
  'wall-shelving.jpg',
  'warehouse.jpg',
  'specialist.jpg',
] as const;

export function buildPhpMySqliBundle(settings: SiteSettings): PhpBundleFile[] {
  const brand = settings.brandName || 'Kaaalshelf';
  const alertEmail = settings.alertEmail || '';
  const contactEmail = settings.contactEmail || 'sales@kaaalshelf.co.uk';
  const footerText =
    settings.footerText ||
    'Shop shelving specialists. Delivering across England, Scotland, Wales and Northern Ireland.';

  const databaseSql = `-- ${brand} UK — Complete PHP + MySQLi Schema (kaal-shelf-studio Replica + Linked Admin Console)
-- Import this file into phpMyAdmin or MySQL CLI before opening index.php

CREATE DATABASE IF NOT EXISTS kaaalshelf_uk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kaaalshelf_uk;

CREATE TABLE IF NOT EXISTS site_settings (
  id INT PRIMARY KEY DEFAULT 1,
  brand_name VARCHAR(160) NOT NULL,
  logo_data_url MEDIUMTEXT,
  hero_eyebrow VARCHAR(160),
  hero_headline VARCHAR(255) NOT NULL,
  hero_subcaption TEXT,
  hero_primary_cta VARCHAR(80),
  hero_secondary_cta VARCHAR(80),
  story_headline VARCHAR(255),
  story_caption TEXT,
  footer_text TEXT,
  contact_email VARCHAR(160),
  alert_email VARCHAR(160),
  contact_phone VARCHAR(60),
  company_address VARCHAR(255),
  currency_symbol VARCHAR(8) DEFAULT '£',
  paypal_client_id VARCHAR(255) DEFAULT '',
  paypal_merchant_email VARCHAR(160) DEFAULT '',
  paypal_mode ENUM('sandbox','live') DEFAULT 'sandbox',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO site_settings (
  id, brand_name, logo_data_url, hero_eyebrow, hero_headline,
  hero_subcaption, hero_primary_cta, hero_secondary_cta, story_headline,
  story_caption, footer_text, contact_email, alert_email, contact_phone, company_address,
  currency_symbol, paypal_client_id, paypal_merchant_email, paypal_mode
) VALUES (
  1,
  '${escapeSql(brand)}',
  '${escapeSql(settings.logoDataUrl)}',
  '${escapeSql(settings.heroEyebrow)}',
  '${escapeSql(settings.heroHeadline)}',
  '${escapeSql(settings.heroSubcaption)}',
  '${escapeSql(settings.heroPrimaryCta)}',
  '${escapeSql(settings.heroSecondaryCta)}',
  '${escapeSql(settings.storyHeadline)}',
  '${escapeSql(settings.storyCaption)}',
  '${escapeSql(footerText)}',
  '${escapeSql(contactEmail)}',
  '${escapeSql(alertEmail)}',
  '${escapeSql(settings.contactPhone)}',
  '${escapeSql(settings.companyAddress)}',
  '${escapeSql(settings.currencySymbol || '£')}',
  '${escapeSql(settings.paypalClientId || '')}',
  '${escapeSql(settings.paypalMerchantEmail || alertEmail)}',
  '${settings.paypalMode === 'live' ? 'live' : 'sandbox'}'
) ON DUPLICATE KEY UPDATE
  brand_name = VALUES(brand_name),
  footer_text = VALUES(footer_text);

CREATE TABLE IF NOT EXISTS admin_auth (
  id INT PRIMARY KEY DEFAULT 1,
  admin_email VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  claimed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(180) NOT NULL,
  category ENUM('Gondola','Wall','Warehouse','Specialist') NOT NULL DEFAULT 'Gondola',
  short_spec VARCHAR(255),
  dimensions VARCHAR(120),
  load_capacity VARCHAR(80),
  finish VARCHAR(120),
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  unit_label VARCHAR(80) DEFAULT 'per bay',
  availability_label VARCHAR(80) DEFAULT 'In Stock',
  visual_type VARCHAR(40) DEFAULT 'gondola',
  image_url VARCHAR(255) DEFAULT 'assets/images/gondola.jpg',
  featured TINYINT(1) DEFAULT 0
);

INSERT INTO catalog_items (sku, name, category, short_spec, dimensions, load_capacity, finish, price, unit_label, availability_label, visual_type, image_url, featured) VALUES
('KS-GON-1800', 'Gondola Starter Run 1.8m', 'Gondola', 'Double-sided gondola run with 4 adjustable shelves per side. Perfect for convenience stores.', '1800H x 1000W x 940D mm', '120 kg / shelf', 'Jura Cream / Anthracite', 289.00, 'per complete bay', 'In Stock · Next-Day UK', 'gondola', 'assets/images/gondola.jpg', 1),
('KS-WAL-2100', 'Wall Shelving Bay 2.1m', 'Wall', 'Steel wall bay with slatted back panel and 5 shelves. Holds 70kg per shelf.', '2100H x 1000W x 470D mm', '70 kg / shelf', 'RAL 9001 Cream / RAL 7016', 219.00, 'per starter bay', 'In Stock · Next-Day UK', 'wall-bay', 'assets/images/wall-shelving.jpg', 1),
('KS-WHR-3000', 'Heavy Duty Warehouse Rack', 'Warehouse', 'Boltless longspan racking, 300kg per level, ideal for stockrooms.', '2000H x 1800W x 600D mm', '300 kg / level', 'Galvanised / Blue & Orange', 179.00, 'per starter frame', 'In Stock · Forklift Grade', 'pallet-rack', 'assets/images/warehouse.jpg', 1),
('KS-CHL-1200', 'Chilled Display Shelf Kit', 'Specialist', 'Wire shelving kit for chillers and fridges, rust-proof coated.', '1800H x 1200W x 450D mm', '90 kg / tier', 'Chrome / Rust-Proof Coated', 149.00, 'per kit', 'In Stock · Trade Ready', 'slatwall', 'assets/images/specialist.jpg', 0),
('KS-PHM-2100', 'Pharmacy Glass Display', 'Specialist', 'Glass shelving cabinet with LED lighting for pharmacy and cosmetics.', '2100H x 1000W x 400D mm', '45 kg / glass tier', 'Tempered Glass & White Frame', 399.00, 'per cabinet', 'Made to Measure · 3 Days', 'counter', 'assets/images/specialist.jpg', 0),
('KS-END-1400', 'End Bay Promo Unit', 'Gondola', 'Eye-catching end-of-aisle unit to boost impulse sales.', '1400H x 1000W x 470D mm', '100 kg / shelf', 'RAL 7016 Anthracite', 199.00, 'per end unit', 'In Stock · Next-Day UK', 'gondola', 'assets/images/gondola.jpg', 0);

CREATE TABLE IF NOT EXISTS warehouses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  location VARCHAR(255),
  manager_name VARCHAR(120),
  phone VARCHAR(60),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120),
  phone VARCHAR(60),
  email VARCHAR(160),
  supply_category VARCHAR(160)
);

CREATE TABLE IF NOT EXISTS stock_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(64) NOT NULL,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(80),
  warehouse_id INT NOT NULL,
  vendor_id INT,
  unit VARCHAR(32) DEFAULT 'pcs',
  cost_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  sell_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  quantity INT NOT NULL DEFAULT 0,
  initial_qty INT NOT NULL DEFAULT 0,
  total_deducted INT NOT NULL DEFAULT 0,
  min_threshold INT NOT NULL DEFAULT 20,
  last_restocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  stock_item_id INT NOT NULL,
  warehouse_id INT NOT NULL,
  movement_type ENUM('restock','manual_out','invoice_deduct') NOT NULL,
  quantity_delta INT NOT NULL,
  project_ref VARCHAR(80),
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stock_item_id) REFERENCES stock_items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quotations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quote_number VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(160) NOT NULL,
  customer_company VARCHAR(160),
  customer_phone VARCHAR(60),
  customer_email VARCHAR(160),
  site_address VARCHAR(255),
  project_title VARCHAR(200) NOT NULL,
  status ENUM('draft','sent','approved','invoiced','rejected') DEFAULT 'draft',
  design_attachment_url MEDIUMTEXT,
  design_notes TEXT,
  warehouse_items_json LONGTEXT NOT NULL,
  external_items_json LONGTEXT NOT NULL,
  labour_charge DECIMAL(10,2) DEFAULT 0.00,
  discount_type ENUM('fixed','percent') DEFAULT 'fixed',
  discount_value DECIMAL(10,2) DEFAULT 0.00,
  vat_rate DECIMAL(5,2) DEFAULT 20.00,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(40) NOT NULL UNIQUE,
  quotation_id INT,
  customer_name VARCHAR(160) NOT NULL,
  customer_company VARCHAR(160),
  customer_phone VARCHAR(60),
  customer_email VARCHAR(160),
  site_address VARCHAR(255),
  project_title VARCHAR(200) NOT NULL,
  warehouse_items_json LONGTEXT NOT NULL,
  external_items_json LONGTEXT NOT NULL,
  labour_charge DECIMAL(10,2) DEFAULT 0.00,
  discount_type ENUM('fixed','percent') DEFAULT 'fixed',
  discount_value DECIMAL(10,2) DEFAULT 0.00,
  vat_rate DECIMAL(5,2) DEFAULT 20.00,
  subtotal DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  vat_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  grand_total DECIMAL(10,2) NOT NULL,
  warehouse_cost_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  external_cost_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  payment_status ENUM('unpaid','partial','paid') DEFAULT 'unpaid',
  payment_method VARCHAR(60),
  paypal_transaction_id VARCHAR(120),
  stock_deducted TINYINT(1) DEFAULT 1,
  issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  paid_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  inquiry_type ENUM('order','quote_request') NOT NULL,
  customer_name VARCHAR(160) NOT NULL,
  company_name VARCHAR(160),
  customer_phone VARCHAR(60) NOT NULL,
  customer_email VARCHAR(160),
  site_address VARCHAR(255),
  items_json LONGTEXT,
  estimated_total DECIMAL(10,2) DEFAULT 0.00,
  floorplan_notes TEXT,
  floorplan_image_url MEDIUMTEXT,
  payment_method ENUM('quote_only','paypal') DEFAULT 'quote_only',
  paypal_transaction_id VARCHAR(120),
  payment_status ENUM('unpaid','paid') DEFAULT 'unpaid',
  status ENUM('new','reviewed','converted') DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category ENUM('low_stock','new_order','new_quote','paypal_payment','security_intrusion') NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  recipient_email VARCHAR(160),
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO warehouses (name, location, manager_name, phone, notes) VALUES
('Warehouse A — London', 'Demo warehouse location, London', 'Demo Manager 1', '+44 7700 900101', 'Primary London hub for gondola runs, wall bays & chrome wire kits'),
('Warehouse B — Midlands Depot', 'Demo warehouse location, Birmingham', 'Demo Manager 2', '+44 7700 900102', 'Overflow longspan racking & specialist pharmacy glass cabinets');

INSERT INTO vendors (name, contact_person, phone, email, supply_category) VALUES
('Demo Shelving Supplier Ltd', 'Demo Contact 1', '+44 7700 900201', 'vendor1@example.com', 'Box Bars, Gondola Uprights & Back Panels'),
('Demo Fixings Supplier Ltd', 'Demo Contact 2', '+44 7700 900202', 'vendor2@example.com', 'Nuts, M10 Bolts, Screws & Anchors');

INSERT INTO stock_items (sku, name, category, warehouse_id, vendor_id, unit, cost_price, sell_price, quantity, initial_qty, total_deducted, min_threshold) VALUES
('RAW-BXB-40', '40x40mm Galvanised Steel Box Bar (3m)', 'Steel & Framing', 1, 1, 'pcs', 11.50, 22.00, 82, 100, 18, 20),
('FIX-M10-PK', 'M10 Expansion Bolts & Hex Nuts (50-Pack)', 'Fasteners', 1, 2, 'pack', 6.20, 14.50, 94, 120, 26, 25),
('SHF-BRK-47', 'Heavy-Duty Shelf Bracket 470mm (Pair)', 'Brackets', 1, 1, 'pair', 4.50, 9.80, 14, 100, 86, 20);
`;

  const configPhp = `<?php
// config/db.php — MySQLi Database, Session Auth & Gmail Security Alert Helper
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_start();
}

define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_NAME', getenv('DB_NAME') ?: 'kaaalshelf_uk');

$mysqli = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if ($mysqli->connect_errno) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}
$mysqli->set_charset('utf8mb4');

function json_response($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function is_safe_media_url(string $url): string {
    $u = trim($url);
    if ($u === '') return '';
    if (preg_match('#^(https?://|/assets/|assets/)#i', $u)) return $u;
    if (preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$#i', $u)) return $u;
    return '';
}

function get_site_settings(mysqli $db): array {
    $res = $db->query("SELECT * FROM site_settings WHERE id = 1 LIMIT 1");
    return $res ? ($res->fetch_assoc() ?: []) : [];
}

function log_and_email_alert(mysqli $db, string $category, string $title, string $message): void {
    $settings = get_site_settings($db);
    $recipient = $settings['alert_email'] ?: '${escapeSql(alertEmail)}';
    $stmt = $db->prepare("INSERT INTO alerts (category, title, message, recipient_email) VALUES (?, ?, ?, ?)");
    if ($stmt) {
        $stmt->bind_param('ssss', $category, $title, $message, $recipient);
        $stmt->execute();
        $stmt->close();
    }

    $brand = $settings['brand_name'] ?? 'Kaaalshelf';
    $headers = "From: alerts@kaaalshelf.co.uk\\r\\nContent-Type: text/plain; charset=UTF-8\\r\\n";
    @mail($recipient, "[$brand Alert] " . $title, $message, $headers);
}

function require_admin_session(): void {
    if (empty($_SESSION['kaaalshelf_admin_email'])) {
        json_response(['error' => 'Admin authentication required'], 401);
    }
}
?>
`;

  const headerIncludePhp = `<?php
// includes/header.php — Floating Glass Header matching kaal-shelf-studio + Linked Admin Console
$curPage = basename($_SERVER['PHP_SELF']);
$cur = htmlspecialchars($settings['currency_symbol'] ?? '£', ENT_QUOTES, 'UTF-8');
$brandName = htmlspecialchars($settings['brand_name'] ?? 'Kaaalshelf', ENT_QUOTES, 'UTF-8');
$logoUrl = is_safe_media_url((string)($settings['logo_data_url'] ?? ''));
$initial = strtoupper(substr(trim($brandName), 0, 1) ?: 'K');
$isCartPage = ($curPage === 'cart.php');
?>
<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= $brandName ?> — Shop Shelving UK</title>
  <meta name="description" content="Retail, gondola, wall and warehouse shelving — designed, delivered and installed nationwide." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/css/style.css" />
</head>
<body class="<?= $isCartPage ? 'page-cart' : '' ?>">
  <div id="toastBanner" class="toast-banner" aria-live="polite"></div>

  <header class="ks-header">
    <div id="ksNavbar" class="ks-navbar glass <?= $isCartPage ? 'is-solid' : '' ?>">
      <a href="index.php" class="ks-brand">
        <?php if ($logoUrl !== ''): ?>
          <img src="<?= htmlspecialchars($logoUrl, ENT_QUOTES, 'UTF-8') ?>" alt="<?= $brandName ?>" class="ks-logo-img" />
        <?php else: ?>
          <span class="ks-logo-badge" aria-hidden="true"><?= htmlspecialchars($initial, ENT_QUOTES, 'UTF-8') ?></span>
        <?php endif; ?>
        <span class="ks-brand-text"><?= $brandName ?></span>
      </a>

      <nav class="ks-desktop-nav" aria-label="Main navigation">
        <a href="index.php" class="ks-nav-pill <?= $curPage === 'index.php' ? 'active' : '' ?>">Home</a>
        <a href="shop.php" class="ks-nav-pill <?= $curPage === 'shop.php' ? 'active' : '' ?>">Shop</a>
        <a href="about.php" class="ks-nav-pill <?= $curPage === 'about.php' ? 'active' : '' ?>">About</a>
        <a href="contact.php" class="ks-nav-pill <?= $curPage === 'contact.php' ? 'active' : '' ?>">Contact</a>
        <a href="admin/login.php" class="ks-nav-pill ks-nav-admin">Admin</a>
      </nav>

      <div class="ks-header-right">
        <a href="cart.php" class="ks-cart-btn" aria-label="Basket">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span id="basketCount" class="ks-cart-badge">0</span>
        </a>

        <button id="mobileMenuToggle" class="ks-menu-btn" aria-label="Menu" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>

    <div id="mobileNavDropdown" class="ks-mobile-drawer-wrap" aria-hidden="true">
      <nav class="ks-mobile-drawer glass">
        <a href="index.php" class="<?= $curPage === 'index.php' ? 'active' : '' ?>">Home</a>
        <a href="shop.php" class="<?= $curPage === 'shop.php' ? 'active' : '' ?>">Shop</a>
        <a href="about.php" class="<?= $curPage === 'about.php' ? 'active' : '' ?>">About</a>
        <a href="contact.php" class="<?= $curPage === 'contact.php' ? 'active' : '' ?>">Contact</a>
        <a href="admin/login.php" class="ks-mobile-admin">Admin Console Login</a>
      </nav>
    </div>
  </header>
`;

  const footerIncludePhp = `<?php
$brandName = htmlspecialchars($settings['brand_name'] ?? 'Kaaalshelf', ENT_QUOTES, 'UTF-8');
$logoUrl = is_safe_media_url((string)($settings['logo_data_url'] ?? ''));
$initial = strtoupper(substr(trim($brandName), 0, 1) ?: 'K');
$footerDesc = htmlspecialchars($settings['footer_text'] ?? 'Shop shelving specialists. Delivering across England, Scotland, Wales and Northern Ireland.', ENT_QUOTES, 'UTF-8');
?>
  <footer class="ks-footer bg-deep">
    <div class="ks-footer-blob animate-blob" aria-hidden="true"></div>
    <div class="ks-container ks-footer-grid">
      <div>
        <div class="ks-brand">
          <?php if ($logoUrl !== ''): ?>
            <img src="<?= htmlspecialchars($logoUrl, ENT_QUOTES, 'UTF-8') ?>" alt="<?= $brandName ?>" class="ks-logo-img" />
          <?php else: ?>
            <span class="ks-logo-badge" aria-hidden="true"><?= htmlspecialchars($initial, ENT_QUOTES, 'UTF-8') ?></span>
          <?php endif; ?>
          <span class="ks-footer-title"><?= $brandName ?></span>
        </div>
        <p class="ks-footer-desc"><?= $footerDesc ?></p>
      </div>

      <div>
        <h4 class="ks-footer-heading">Explore</h4>
        <ul class="ks-footer-links">
          <li><a href="shop.php">Shop shelving</a></li>
          <li><a href="about.php">About us</a></li>
          <li><a href="contact.php">Get a quote</a></li>
          <li><a href="cart.php">Basket</a></li>
          <li><a href="admin/login.php" class="ks-footer-admin">Admin Console</a></li>
        </ul>
      </div>

      <div class="ks-footer-contact">
        <h4 class="ks-footer-heading">Contact</h4>
        <p><span class="ks-gold-dot">●</span> <?= htmlspecialchars($settings['contact_phone'] ?? '020 7946 0321', ENT_QUOTES, 'UTF-8') ?></p>
        <p><span class="ks-gold-dot">●</span> <?= htmlspecialchars($settings['contact_email'] ?? 'sales@kaaalshelf.co.uk', ENT_QUOTES, 'UTF-8') ?></p>
        <p><span class="ks-gold-dot">●</span> <?= htmlspecialchars($settings['company_address'] ?? 'Unit 4, Park Royal, London NW10 7XP', ENT_QUOTES, 'UTF-8') ?></p>
      </div>
    </div>

    <div class="ks-footer-bottom">
      © <?= date('Y') ?> <?= $brandName ?>. All prices in GBP inc. VAT.
    </div>
  </footer>

  <script>
    window.SITE_CURRENCY = <?= json_encode($cur) ?>;
    window.PAYPAL_CLIENT_ID = <?= json_encode($settings['paypal_client_id'] ?? '') ?>;
    window.PAYPAL_MODE = <?= json_encode($settings['paypal_mode'] ?? 'sandbox') ?>;
    window.BRAND_NAME = <?= json_encode($settings['brand_name'] ?? 'Kaaalshelf') ?>;
  </script>
  <script src="assets/js/app.js"></script>
</body>
</html>
`;

  const indexPhp = `<?php
require_once __DIR__ . '/config/db.php';
$settings = get_site_settings($mysqli);
$featRes = $mysqli->query("SELECT * FROM catalog_items ORDER BY featured DESC, id ASC LIMIT 3");
$featured = $featRes ? $featRes->fetch_all(MYSQLI_ASSOC) : [];
$cur = htmlspecialchars($settings['currency_symbol'] ?? '£', ENT_QUOTES, 'UTF-8');
$headline = trim((string)($settings['hero_headline'] ?? 'Shelving that sells.'));
$words = preg_split('/\\s+/', $headline);
include __DIR__ . '/includes/header.php';
?>
<main>
  <!-- Parallax Hero -->
  <section class="ks-hero bg-deep">
    <img src="assets/images/store-hero.jpg" alt="Modern UK shop fitted with shelving" class="ks-hero-bg" data-parallax-speed="0.42" />
    <div class="ks-hero-scrim"></div>
    <div class="ks-hero-blobs" data-parallax-speed="-0.18">
      <div class="ks-blob ks-blob-mint animate-blob"></div>
      <div class="ks-blob ks-blob-gold animate-blob" style="animation-delay: -5s;"></div>
    </div>

    <div class="ks-container ks-hero-grid">
      <div>
        <span class="glass ks-eyebrow-pill animate-pop">
          <span class="ks-star">★</span>
          <span><?= htmlspecialchars($settings['hero_eyebrow'] ?? 'Premium shop shelving across the UK', ENT_QUOTES, 'UTF-8') ?></span>
        </span>

        <h1 class="ks-hero-h1">
          <?php foreach ($words as $idx => $word): ?>
            <span class="ks-word-mask">
              <span class="ks-word animate-word <?= $idx === count($words) - 1 ? 'text-gradient-gold' : '' ?>" style="animation-delay: <?= 150 + ($idx * 120) ?>ms;">
                <?= htmlspecialchars($word, ENT_QUOTES, 'UTF-8') ?>
              </span>
            </span>
          <?php endforeach; ?>
        </h1>

        <p class="ks-hero-sub animate-pop" style="animation-delay: 550ms;">
          <?= htmlspecialchars($settings['hero_subcaption'] ?? '', ENT_QUOTES, 'UTF-8') ?>
        </p>

        <div class="ks-hero-ctas animate-pop" style="animation-delay: 750ms;">
          <a href="shop.php" class="ks-btn-gold">
            <span class="shimmer"></span>
            <span><?= htmlspecialchars($settings['hero_primary_cta'] ?? 'Shop shelving', ENT_QUOTES, 'UTF-8') ?> →</span>
          </a>
          <a href="contact.php" class="ks-btn-glass glass">
            <?= htmlspecialchars($settings['hero_secondary_cta'] ?? 'Free store plan', ENT_QUOTES, 'UTF-8') ?>
          </a>
        </div>
      </div>

      <div class="ks-hero-proof">
        <div class="glass ks-proof-card ks-proof-1 animate-float">
          <p class="ks-proof-num">12k+</p>
          <p class="ks-proof-lbl">Shops fitted across the UK</p>
        </div>
        <div class="glass ks-proof-card ks-proof-2 animate-float" style="animation-delay: -2s;">
          <p class="ks-proof-num">48h</p>
          <p class="ks-proof-lbl">Express nationwide delivery</p>
        </div>
        <div class="glass ks-proof-card ks-proof-3 animate-float" style="animation-delay: -4s;">
          <p class="ks-proof-stars">★★★★★</p>
          <p class="ks-proof-lbl">“Thoughtful shelving for independent retailers.” — Demo Retailer</p>
        </div>
      </div>
    </div>
  </section>

  <!-- Gold Marquee -->
  <div class="ks-marquee-bar bg-gold">
    <div class="ks-marquee-track animate-marquee">
      <?php
      $marqueeItems = ['Gondola shelving', 'Wall bays', 'Warehouse racking', 'Pharmacy displays', 'Free UK delivery', 'Expert installation'];
      for ($pass = 0; $pass < 2; $pass++):
        foreach ($marqueeItems as $label): ?>
          <span><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></span>
          <span aria-hidden="true">✦</span>
        <?php endforeach;
      endfor; ?>
    </div>
  </div>

  <!-- Shop by Category -->
  <section class="ks-container ks-section">
    <h2 class="ks-section-title reveal" data-reveal="blur">
      Shop by <span class="text-teal">category</span>
    </h2>

    <div class="ks-cat-grid">
      <?php
      $cats = [
        ['Gondola', 'assets/images/gondola.jpg'],
        ['Wall', 'assets/images/wall-shelving.jpg'],
        ['Warehouse', 'assets/images/warehouse.jpg'],
        ['Specialist', 'assets/images/specialist.jpg'],
      ];
      foreach ($cats as $i => $c): ?>
        <a href="shop.php?category=<?= urlencode($c[0]) ?>" class="ks-cat-card reveal" data-reveal="zoom" style="transition-delay: <?= $i * 110 ?>ms;">
          <img src="<?= $c[1] ?>" alt="<?= htmlspecialchars($c[0], ENT_QUOTES, 'UTF-8') ?>" loading="lazy" />
          <div class="ks-cat-scrim"></div>
          <div class="glass ks-cat-pill">
            <span><?= htmlspecialchars($c[0], ENT_QUOTES, 'UTF-8') ?></span>
            <span>→</span>
          </div>
        </a>
      <?php endforeach; ?>
    </div>
  </section>

  <!-- Bestselling Shelving -->
  <section class="ks-bestsellers bg-hero">
    <div class="ks-spin-ring animate-spin-slow" aria-hidden="true"></div>
    <div class="ks-container">
      <h2 class="ks-section-title left light reveal" data-reveal="left">
        Bestselling <span class="text-gradient-gold">shelving</span>
      </h2>

      <div class="ks-product-grid">
        <?php foreach ($featured as $i => $p):
          $img = is_safe_media_url((string)($p['image_url'] ?? '')) ?: 'assets/images/gondola.jpg'; ?>
          <div class="reveal" data-reveal="up" style="transition-delay: <?= $i * 140 ?>ms;">
            <article class="ks-product-card glass-light" data-tilt-card>
              <div class="ks-product-media">
                <img src="<?= htmlspecialchars($img, ENT_QUOTES, 'UTF-8') ?>" alt="<?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?>" loading="lazy" />
                <span class="glass ks-badge-cat"><?= htmlspecialchars($p['category'], ENT_QUOTES, 'UTF-8') ?></span>
                <?php if ((int)$p['featured'] === 1): ?>
                  <span class="bg-gold ks-badge-best">Bestseller</span>
                <?php endif; ?>
              </div>
              <div class="ks-product-body">
                <h3><?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?></h3>
                <p><?= htmlspecialchars($p['short_spec'] ?? '', ENT_QUOTES, 'UTF-8') ?></p>
                <div class="ks-product-foot">
                  <span class="ks-price"><?= $cur . number_format((float)$p['price'], 2) ?></span>
                  <button
                    type="button"
                    class="ks-add-btn bg-teal btn-add"
                    data-sku="<?= htmlspecialchars($p['sku'], ENT_QUOTES, 'UTF-8') ?>"
                    data-name="<?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?>"
                    data-price="<?= (float)$p['price'] ?>"
                    data-image="<?= htmlspecialchars($img, ENT_QUOTES, 'UTF-8') ?>"
                  >Add</button>
                </div>
              </div>
            </article>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- Three UK Service Pillars -->
  <section class="ks-container ks-pillars-grid">
    <div class="ks-pillar-card reveal" data-reveal="flip">
      <div class="ks-pillar-icon bg-teal">🚚</div>
      <h3>Fast UK delivery</h3>
      <p>Next-day dispatch from our London warehouse to anywhere in mainland UK.</p>
    </div>
    <div class="ks-pillar-card reveal" data-reveal="flip" style="transition-delay: 140ms;">
      <div class="ks-pillar-icon bg-teal">🔧</div>
      <h3>Expert installation</h3>
      <p>Our fitters plan, install and level every bay — usually overnight so you never close.</p>
    </div>
    <div class="ks-pillar-card reveal" data-reveal="flip" style="transition-delay: 280ms;">
      <div class="ks-pillar-icon bg-teal">🛡️</div>
      <h3>10-year guarantee</h3>
      <p>Heavy gauge British steel with a decade of cover on every unit.</p>
    </div>
  </section>

  <!-- Bottom Refit CTA Banner -->
  <section class="ks-container ks-refit-wrap">
    <div class="ks-refit-banner bg-gold reveal" data-reveal="zoom">
      <div class="ks-refit-blob animate-blob" aria-hidden="true"></div>
      <h2>Planning a shop refit?</h2>
      <p>Send us your floor size and we’ll design a free 3D layout within 24 hours.</p>
      <a href="contact.php" class="ks-btn-deep bg-deep">Get my free plan →</a>
    </div>
  </section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
`;

  const shopPhp = `<?php
require_once __DIR__ . '/config/db.php';
$settings = get_site_settings($mysqli);
$res = $mysqli->query("SELECT * FROM catalog_items ORDER BY featured DESC, id ASC");
$catalog = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
$cur = htmlspecialchars($settings['currency_symbol'] ?? '£', ENT_QUOTES, 'UTF-8');
$selectedCat = $_GET['category'] ?? 'All';
$validCats = ['All', 'Gondola', 'Wall', 'Warehouse', 'Specialist'];
if (!in_array($selectedCat, $validCats, true)) $selectedCat = 'All';
include __DIR__ . '/includes/header.php';
?>
<main>
  <section class="ks-banner bg-deep">
    <div class="ks-banner-bg" data-parallax-speed="0.35">
      <img src="assets/images/gondola.jpg" alt="" />
    </div>
    <div class="ks-banner-scrim"></div>
    <div class="ks-banner-blob animate-blob" aria-hidden="true"></div>
    <div class="ks-container ks-banner-inner">
      <span class="glass ks-banner-eyebrow">Shop</span>
      <h1 class="ks-banner-h1">
        <?php foreach (['Shelving', 'for', 'every', 'shop'] as $i => $w): ?>
          <span class="ks-word-mask"><span class="ks-word animate-word" style="animation-delay: <?= $i * 90 ?>ms;"><?= $w ?></span></span>
        <?php endforeach; ?>
      </h1>
      <p class="ks-banner-sub animate-pop" style="animation-delay: 360ms;">Strong British steel, sharp prices, fast UK delivery.</p>
    </div>
  </section>

  <section class="ks-container ks-shop-section">
    <div class="ks-filter-pills" id="categoryFilters">
      <?php foreach ($validCats as $cat): ?>
        <button type="button" class="ks-filter-pill <?= $selectedCat === $cat ? 'active' : '' ?>" data-cat="<?= htmlspecialchars($cat, ENT_QUOTES, 'UTF-8') ?>">
          <?= htmlspecialchars($cat, ENT_QUOTES, 'UTF-8') ?>
        </button>
      <?php endforeach; ?>
    </div>

    <div class="ks-product-grid" id="productGrid">
      <?php foreach ($catalog as $i => $p):
        $img = is_safe_media_url((string)($p['image_url'] ?? '')) ?: 'assets/images/gondola.jpg';
        $hidden = ($selectedCat !== 'All' && $p['category'] !== $selectedCat) ? 'style="display:none"' : '';
      ?>
        <div class="product-slot reveal" data-reveal="flip" data-category="<?= htmlspecialchars($p['category'], ENT_QUOTES, 'UTF-8') ?>" style="transition-delay: <?= ($i % 3) * 110 ?>ms;" <?= $hidden ?>>
          <article class="ks-product-card glass-light" data-tilt-card>
            <div class="ks-product-media">
              <img src="<?= htmlspecialchars($img, ENT_QUOTES, 'UTF-8') ?>" alt="<?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?>" loading="lazy" />
              <span class="glass ks-badge-cat"><?= htmlspecialchars($p['category'], ENT_QUOTES, 'UTF-8') ?></span>
              <?php if ((int)$p['featured'] === 1): ?>
                <span class="bg-gold ks-badge-best">Bestseller</span>
              <?php endif; ?>
            </div>
            <div class="ks-product-body">
              <h3><?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?></h3>
              <p><?= htmlspecialchars($p['short_spec'] ?? '', ENT_QUOTES, 'UTF-8') ?></p>
              <div class="ks-product-foot">
                <span class="ks-price"><?= $cur . number_format((float)$p['price'], 2) ?></span>
                <button
                  type="button"
                  class="ks-add-btn bg-teal btn-add"
                  data-sku="<?= htmlspecialchars($p['sku'], ENT_QUOTES, 'UTF-8') ?>"
                  data-name="<?= htmlspecialchars($p['name'], ENT_QUOTES, 'UTF-8') ?>"
                  data-price="<?= (float)$p['price'] ?>"
                  data-image="<?= htmlspecialchars($img, ENT_QUOTES, 'UTF-8') ?>"
                >Add</button>
              </div>
            </div>
          </article>
        </div>
      <?php endforeach; ?>
    </div>
  </section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
`;

  const aboutPhp = `<?php
require_once __DIR__ . '/config/db.php';
$settings = get_site_settings($mysqli);
$storyWords = preg_split('/\\s+/', trim((string)($settings['story_headline'] ?? 'Built for British retailers')));
include __DIR__ . '/includes/header.php';
?>
<main>
  <section class="ks-banner bg-deep">
    <div class="ks-banner-bg" data-parallax-speed="0.35">
      <img src="assets/images/warehouse.jpg" alt="" />
    </div>
    <div class="ks-banner-scrim"></div>
    <div class="ks-banner-blob animate-blob" aria-hidden="true"></div>
    <div class="ks-container ks-banner-inner">
      <span class="glass ks-banner-eyebrow">About us</span>
      <h1 class="ks-banner-h1">
        <?php foreach ($storyWords as $i => $w): ?>
          <span class="ks-word-mask"><span class="ks-word animate-word" style="animation-delay: <?= $i * 90 ?>ms;"><?= htmlspecialchars($w, ENT_QUOTES, 'UTF-8') ?></span></span>
        <?php endforeach; ?>
      </h1>
      <p class="ks-banner-sub animate-pop" style="animation-delay: 360ms;"><?= htmlspecialchars($settings['hero_eyebrow'] ?? '', ENT_QUOTES, 'UTF-8') ?></p>
    </div>
  </section>

  <section class="ks-container-narrow ks-about-body">
    <p class="ks-about-lead reveal" data-reveal="blur">
      <?= htmlspecialchars($settings['story_caption'] ?? '', ENT_QUOTES, 'UTF-8') ?>
    </p>

    <div class="ks-steps-list">
      <?php
      $steps = ['Free store survey', '3D layout design', 'Manufacture in the UK', 'Overnight installation'];
      foreach ($steps as $i => $step): ?>
        <div class="glass-light ks-step-card reveal" data-reveal="<?= $i % 2 ? 'right' : 'left' ?>" style="transition-delay: <?= $i * 100 ?>ms;">
          <span class="ks-step-num bg-gold"><?= $i + 1 ?></span>
          <h3><?= htmlspecialchars($step, ENT_QUOTES, 'UTF-8') ?></h3>
        </div>
      <?php endforeach; ?>
    </div>
  </section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
`;

  const contactPhp = `<?php
require_once __DIR__ . '/config/db.php';
$settings = get_site_settings($mysqli);
include __DIR__ . '/includes/header.php';
?>
<main>
  <section class="ks-banner bg-deep">
    <div class="ks-banner-bg" data-parallax-speed="0.35">
      <img src="assets/images/specialist.jpg" alt="" />
    </div>
    <div class="ks-banner-scrim"></div>
    <div class="ks-banner-blob animate-blob" aria-hidden="true"></div>
    <div class="ks-container ks-banner-inner">
      <span class="glass ks-banner-eyebrow">Contact</span>
      <h1 class="ks-banner-h1">
        <?php foreach (["Let's", 'plan', 'your', 'shop'] as $i => $w): ?>
          <span class="ks-word-mask"><span class="ks-word animate-word" style="animation-delay: <?= $i * 90 ?>ms;"><?= htmlspecialchars($w, ENT_QUOTES, 'UTF-8') ?></span></span>
        <?php endforeach; ?>
      </h1>
      <p class="ks-banner-sub animate-pop" style="animation-delay: 360ms;">Free quotes and 3D layouts within 24 hours.</p>
    </div>
  </section>

  <section class="ks-container-form ks-contact-section">
    <form id="contactForm" class="glass-light ks-form-card reveal" data-reveal="zoom">
      <input type="text" name="customer_name" required placeholder="Your name" aria-label="Your name" />
      <input type="email" name="customer_email" required placeholder="Email" aria-label="Email" />
      <input type="tel" name="customer_phone" placeholder="Phone" aria-label="Phone" />
      <input type="text" name="site_address" placeholder="UK Shop Postcode / Address (optional)" aria-label="Address" />
      <textarea name="floorplan_notes" rows="5" maxlength="3000" required placeholder="Tell us about your shop" aria-label="Message"></textarea>
      <div id="contactStatus" class="ks-status-box"></div>
      <button type="submit" class="ks-submit-btn bg-teal">Send enquiry</button>
    </form>
  </section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
`;

  const cartPhp = `<?php
require_once __DIR__ . '/config/db.php';
$settings = get_site_settings($mysqli);
include __DIR__ . '/includes/header.php';
?>
<main class="ks-container-narrow ks-cart-page">
  <h1 class="ks-cart-title">Your basket</h1>
  <div id="paypalReceiptBox" class="ks-receipt-box" style="display:none"></div>
  <div id="cartRoot"></div>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
`;

  const apiStorefrontPhp = `<?php
require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$action = $_GET['action'] ?? 'inquiry';
$input = json_decode(file_get_contents('php://input'), true) ?: $_POST;

$name = trim((string)($input['customer_name'] ?? ''));
$company = trim((string)($input['company_name'] ?? ''));
$phone = trim((string)($input['customer_phone'] ?? ''));
$email = trim((string)($input['customer_email'] ?? ''));
$address = trim((string)($input['site_address'] ?? ''));
$notes = trim((string)($input['floorplan_notes'] ?? ''));
$items = is_array($input['items'] ?? null) ? $input['items'] : [];
$itemsJson = json_encode($items, JSON_UNESCAPED_UNICODE);

if ($name === '' || ($phone === '' && $email === '')) {
    json_response(['error' => 'Please enter your name and email or UK phone'], 422);
}
if ($phone === '') $phone = 'Not provided';

if ($action === 'paypal_capture') {
    if (count($items) === 0) {
        json_response(['error' => 'Basket is empty'], 422);
    }
    $paypalTx = trim((string)($input['paypal_order_id'] ?? ('PP-UK-' . strtoupper(dechex(time())))));
    $subtotal = 0.0;
    $extItems = [];
    foreach ($items as $it) {
        $qty = max(1, (int)($it['qty'] ?? 1));
        $unitPrice = max(0.0, (float)($it['unitPrice'] ?? 0));
        $subtotal += $qty * $unitPrice;
        $extItems[] = [
            'itemName' => (string)($it['name'] ?? 'Shelving Item'),
            'supplierName' => 'Kaaalshelf Online Store',
            'qty' => $qty,
            'customerPrice' => $unitPrice,
            'buyCost' => round($unitPrice * 0.55, 2),
        ];
    }
    $vat = round($subtotal * 0.20, 2);
    $grandTotal = round($subtotal + $vat, 2);
    $extCost = round($subtotal * 0.55, 2);
    $invNum = 'INV-' . date('Y') . '-' . random_int(100, 999);
    $projTitle = ($company ?: $name) . ' — PayPal Online Order';
    $emptyArrJson = '[]';
    $extJson = json_encode($extItems, JSON_UNESCAPED_UNICODE);
    $zero = 0.0;
    $vatRate = 20.0;

    $mysqli->begin_transaction();
    $stmt = $mysqli->prepare("INSERT INTO inquiries (inquiry_type, customer_name, company_name, customer_phone, customer_email, site_address, items_json, estimated_total, floorplan_notes, payment_method, paypal_transaction_id, payment_status, status) VALUES ('order', ?, ?, ?, ?, ?, ?, ?, ?, 'paypal', ?, 'paid', 'converted')");
    $stmt->bind_param('ssssssdss', $name, $company, $phone, $email, $address, $itemsJson, $grandTotal, $notes, $paypalTx);
    $stmt->execute();
    $inqId = $stmt->insert_id;
    $stmt->close();

    $inv = $mysqli->prepare("INSERT INTO invoices (invoice_number, customer_name, customer_company, customer_phone, customer_email, site_address, project_title, warehouse_items_json, external_items_json, labour_charge, discount_type, discount_value, vat_rate, subtotal, discount_amount, vat_amount, grand_total, warehouse_cost_total, external_cost_total, paid_amount, payment_status, payment_method, paypal_transaction_id, stock_deducted, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'fixed', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'PayPal', ?, 0, NOW())");
    $inv->bind_param('sssssssssddddddddddds', $invNum, $name, $company, $phone, $email, $address, $projTitle, $emptyArrJson, $extJson, $zero, $zero, $vatRate, $subtotal, $zero, $vat, $grandTotal, $zero, $extCost, $grandTotal, $paypalTx);
    $inv->execute();
    $inv->close();
    $mysqli->commit();

    log_and_email_alert(
        $mysqli,
        'paypal_payment',
        "PayPal Payment Received: £" . number_format($grandTotal, 2) . " (" . ($company ?: $name) . ")",
        "PayPal Tx: $paypalTx · Invoice $invNum marked PAID for $name ($phone)."
    );
    json_response(['success' => true, 'inquiry_id' => $inqId, 'invoice_number' => $invNum, 'grand_total' => $grandTotal]);
}

$type = ($input['inquiry_type'] ?? 'quote_request') === 'order' ? 'order' : 'quote_request';
$estTotal = max(0.0, (float)($input['estimated_total'] ?? 0));

$stmt = $mysqli->prepare("INSERT INTO inquiries (inquiry_type, customer_name, company_name, customer_phone, customer_email, site_address, items_json, estimated_total, floorplan_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
$stmt->bind_param('sssssssds', $type, $name, $company, $phone, $email, $address, $itemsJson, $estTotal, $notes);
$stmt->execute();
$newId = $stmt->insert_id;
$stmt->close();

$alertCat = $type === 'order' ? 'new_order' : 'new_quote';
$title = ($type === 'order' ? 'New UK Website Order: ' : 'New UK Quote Request: ') . ($company ?: $name);
$msg = "Customer: $name ($phone · $email) · Address: $address · Notes: $notes";
log_and_email_alert($mysqli, $alertCat, $title, $msg);

json_response(['success' => true, 'id' => $newId]);
?>
`;

  const adminLoginPhp = `<?php
require_once __DIR__ . '/../config/db.php';
$settings = get_site_settings($mysqli);

if (!empty($_SESSION['kaaalshelf_admin_email'])) {
    header('Location: dashboard.php');
    exit;
}

$authRes = $mysqli->query("SELECT admin_email, password_hash FROM admin_auth WHERE id = 1 LIMIT 1");
$authRow = $authRes ? $authRes->fetch_assoc() : null;
$requiresSetup = !$authRow;
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $pass = (string)($_POST['password'] ?? '');

    if ($requiresSetup) {
        $confirm = (string)($_POST['confirm_password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6 || $pass !== $confirm) {
            $error = 'Enter a valid Admin Gmail and matching password (min 6 characters).';
        } else {
            $hash = password_hash($pass, PASSWORD_DEFAULT);
            $ins = $mysqli->prepare("INSERT INTO admin_auth (id, admin_email, password_hash) VALUES (1, ?, ?)");
            $ins->bind_param('ss', $email, $hash);
            $ins->execute();
            $ins->close();

            $upd = $mysqli->prepare("UPDATE site_settings SET alert_email = ? WHERE id = 1");
            $upd->bind_param('s', $email);
            $upd->execute();
            $upd->close();

            session_regenerate_id(true);
            $_SESSION['kaaalshelf_admin_email'] = $email;
            header('Location: dashboard.php');
            exit;
        }
    } else {
        $validEmail = strtolower((string)$authRow['admin_email']);
        if ($email === $validEmail && password_verify($pass, (string)$authRow['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['kaaalshelf_admin_email'] = $validEmail;
            header('Location: dashboard.php');
            exit;
        } else {
            $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
            log_and_email_alert(
                $mysqli,
                'security_intrusion',
                "Unauthorized Admin Login Attempt (" . ($email ?: 'blank') . ")",
                "Blocked failed admin login using email '$email' from IP $ip. Security alert sent to Admin Gmail."
            );
            $error = 'Unauthorized credentials. Security alert sent to Admin Gmail.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Login — <?= htmlspecialchars($settings['brand_name'] ?? 'Kaaalshelf', ENT_QUOTES, 'UTF-8') ?></title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../assets/css/style.css" />
</head>
<body class="ks-auth-body bg-hero">
  <div class="ks-auth-blob-1 animate-blob" aria-hidden="true"></div>
  <div class="ks-auth-blob-2 animate-blob" aria-hidden="true"></div>
  <div class="ks-auth-card">
    <a href="../index.php" class="ks-auth-back glass">← Back to <?= htmlspecialchars($settings['brand_name'] ?? 'Kaaalshelf', ENT_QUOTES, 'UTF-8') ?></a>
    <h1><?= $requiresSetup ? 'Claim Admin Access' : 'Admin Only Access' ?></h1>
    <p class="ks-auth-sub">Any failed or unauthorized login attempt immediately sends a security alert to Admin Gmail.</p>
    <?php if ($error): ?>
      <div class="ks-auth-error"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>
    <form method="POST" class="ks-auth-form">
      <input type="email" name="email" value="<?= htmlspecialchars($settings['alert_email'] ?? '', ENT_QUOTES, 'UTF-8') ?>" placeholder="Admin Gmail *" required />
      <input type="password" name="password" placeholder="Admin Password *" required minlength="6" />
      <?php if ($requiresSetup): ?>
        <input type="password" name="confirm_password" placeholder="Confirm Admin Password *" required minlength="6" />
      <?php endif; ?>
      <button type="submit" class="bg-gold ks-auth-btn"><?= $requiresSetup ? 'Lock &amp; Enter Admin' : 'Sign In as Admin' ?></button>
    </form>
  </div>
</body>
</html>
`;

  const apiAdminPhp = `<?php
require_once __DIR__ . '/../config/db.php';
require_admin_session();

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input'), true) ?: [];

if ($action === 'bootstrap' && $method === 'GET') {
    $data = [
        'settings'   => get_site_settings($mysqli),
        'catalog'    => $mysqli->query("SELECT * FROM catalog_items ORDER BY featured DESC, id ASC")->fetch_all(MYSQLI_ASSOC),
        'warehouses' => $mysqli->query("SELECT * FROM warehouses ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC),
        'vendors'    => $mysqli->query("SELECT * FROM vendors ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC),
        'stock'      => $mysqli->query("SELECT s.*, w.name AS warehouse_name, v.name AS vendor_name FROM stock_items s LEFT JOIN warehouses w ON s.warehouse_id = w.id LEFT JOIN vendors v ON s.vendor_id = v.id ORDER BY s.id DESC")->fetch_all(MYSQLI_ASSOC),
        'quotations' => $mysqli->query("SELECT * FROM quotations ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC),
        'invoices'   => $mysqli->query("SELECT * FROM invoices ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC),
        'inquiries'  => $mysqli->query("SELECT * FROM inquiries ORDER BY id DESC")->fetch_all(MYSQLI_ASSOC),
        'alerts'     => $mysqli->query("SELECT * FROM alerts ORDER BY id DESC LIMIT 40")->fetch_all(MYSQLI_ASSOC),
    ];
    json_response($data);
}

if ($action === 'save_settings' && $method === 'POST') {
    $logo = is_safe_media_url((string)($body['logo_data_url'] ?? ''));
    $mode = ($body['paypal_mode'] ?? 'sandbox') === 'live' ? 'live' : 'sandbox';
    $stmt = $mysqli->prepare("UPDATE site_settings SET brand_name=?, logo_data_url=?, hero_eyebrow=?, hero_headline=?, hero_subcaption=?, hero_primary_cta=?, hero_secondary_cta=?, story_headline=?, story_caption=?, footer_text=?, alert_email=?, contact_email=?, contact_phone=?, company_address=?, paypal_client_id=?, paypal_merchant_email=?, paypal_mode=? WHERE id=1");
    $stmt->bind_param(
        'sssssssssssssssss',
        $body['brand_name'],
        $logo,
        $body['hero_eyebrow'],
        $body['hero_headline'],
        $body['hero_subcaption'],
        $body['hero_primary_cta'],
        $body['hero_secondary_cta'],
        $body['story_headline'],
        $body['story_caption'],
        $body['footer_text'],
        $body['alert_email'],
        $body['contact_email'],
        $body['contact_phone'],
        $body['company_address'],
        $body['paypal_client_id'],
        $body['paypal_merchant_email'],
        $mode
    );
    $stmt->execute();
    $stmt->close();
    json_response(['success' => true]);
}

if ($action === 'add_product' && $method === 'POST') {
    $allowedCats = ['Gondola', 'Wall', 'Warehouse', 'Specialist'];
    $cat = in_array($body['category'] ?? '', $allowedCats, true) ? $body['category'] : 'Gondola';
    $imgMap = [
        'Gondola' => 'assets/images/gondola.jpg',
        'Wall' => 'assets/images/wall-shelving.jpg',
        'Warehouse' => 'assets/images/warehouse.jpg',
        'Specialist' => 'assets/images/specialist.jpg',
    ];
    $sku = trim((string)($body['sku'] ?? '')) ?: ('KS-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)));
    $name = trim((string)($body['name'] ?? 'New Shelving Unit'));
    $spec = trim((string)($body['short_spec'] ?? 'Heavy-duty British retail shelving.'));
    $price = max(0.0, (float)($body['price'] ?? 0));
    $feat = !empty($body['featured']) ? 1 : 0;
    $img = $imgMap[$cat];
    $stmt = $mysqli->prepare("INSERT INTO catalog_items (sku, name, category, short_spec, price, image_url, featured) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param('ssssdsi', $sku, $name, $cat, $spec, $price, $img, $feat);
    $stmt->execute();
    $stmt->close();
    json_response(['success' => true]);
}

if ($action === 'delete_product' && $method === 'POST') {
    $id = (int)($body['id'] ?? 0);
    $stmt = $mysqli->prepare("DELETE FROM catalog_items WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $stmt->close();
    json_response(['success' => true]);
}

if ($action === 'stock_takeout' && $method === 'POST') {
    $id = (int)($body['stock_item_id'] ?? 0);
    $takeQty = max(1, (int)($body['qty'] ?? 1));
    $note = trim((string)($body['note'] ?? 'Manual warehouse takeout'));

    $mysqli->begin_transaction();
    $sel = $mysqli->prepare("SELECT * FROM stock_items WHERE id = ? FOR UPDATE");
    $sel->bind_param('i', $id);
    $sel->execute();
    $item = $sel->get_result()->fetch_assoc();
    $sel->close();
    if (!$item) { $mysqli->rollback(); json_response(['error' => 'Item not found'], 404); }

    $newQty = max(0, (int)$item['quantity'] - $takeQty);
    $newDeducted = (int)$item['total_deducted'] + $takeQty;

    $upd = $mysqli->prepare("UPDATE stock_items SET quantity = ?, total_deducted = ? WHERE id = ?");
    $upd->bind_param('iii', $newQty, $newDeducted, $id);
    $upd->execute();
    $upd->close();

    $delta = -$takeQty;
    $whId = (int)$item['warehouse_id'];
    $mov = $mysqli->prepare("INSERT INTO stock_movements (stock_item_id, warehouse_id, movement_type, quantity_delta, note) VALUES (?, ?, 'manual_out', ?, ?)");
    $mov->bind_param('iiis', $id, $whId, $delta, $note);
    $mov->execute();
    $mov->close();
    $mysqli->commit();

    if ($newQty <= (int)$item['min_threshold']) {
        log_and_email_alert($mysqli, 'low_stock', 'Low Stock: ' . $item['name'], "Only $newQty {$item['unit']} remaining (threshold {$item['min_threshold']}). Please restock.");
    }
    json_response(['success' => true, 'remaining' => $newQty]);
}

if ($action === 'stock_restock' && $method === 'POST') {
    $id = (int)($body['stock_item_id'] ?? 0);
    $addQty = max(1, (int)($body['qty'] ?? 10));
    $note = trim((string)($body['note'] ?? 'Vendor warehouse restock'));

    $mysqli->begin_transaction();
    $sel = $mysqli->prepare("SELECT * FROM stock_items WHERE id = ? FOR UPDATE");
    $sel->bind_param('i', $id);
    $sel->execute();
    $item = $sel->get_result()->fetch_assoc();
    $sel->close();
    if (!$item) { $mysqli->rollback(); json_response(['error' => 'Item not found'], 404); }

    $newQty = (int)$item['quantity'] + $addQty;
    $upd = $mysqli->prepare("UPDATE stock_items SET quantity = ?, last_restocked_at = NOW() WHERE id = ?");
    $upd->bind_param('ii', $newQty, $id);
    $upd->execute();
    $upd->close();

    $whId = (int)$item['warehouse_id'];
    $mov = $mysqli->prepare("INSERT INTO stock_movements (stock_item_id, warehouse_id, movement_type, quantity_delta, note) VALUES (?, ?, 'restock', ?, ?)");
    $mov->bind_param('iiis', $id, $whId, $addQty, $note);
    $mov->execute();
    $mov->close();
    $mysqli->commit();

    json_response(['success' => true, 'remaining' => $newQty]);
}

if ($action === 'mark_alerts_read' && $method === 'POST') {
    $mysqli->query("UPDATE alerts SET is_read = 1");
    json_response(['success' => true]);
}

json_response(['error' => 'Unknown action'], 400);
?>
`;

  const adminDashboardPhp = `<?php
require_once __DIR__ . '/../config/db.php';
if (empty($_SESSION['kaaalshelf_admin_email'])) {
    header('Location: login.php');
    exit;
}
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: login.php');
    exit;
}
$settings = get_site_settings($mysqli);
$brandName = htmlspecialchars($settings['brand_name'] ?? 'Kaaalshelf', ENT_QUOTES, 'UTF-8');
?>
<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Console — <?= $brandName ?></title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Space+Grotesk:wght@600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../assets/css/style.css" />
</head>
<body class="ks-admin-shell">
  <aside class="ks-admin-sidebar bg-deep">
    <div class="ks-admin-brand">
      <span class="ks-logo-badge"><?= htmlspecialchars(strtoupper(substr($brandName, 0, 1)), ENT_QUOTES, 'UTF-8') ?></span>
      <span><?= $brandName ?></span>
    </div>
    <nav class="ks-admin-nav">
      <button type="button" class="tab-btn active" data-tab="alerts">Overview, Inquiries &amp; Alerts</button>
      <button type="button" class="tab-btn" data-tab="stock">Warehouses &amp; Stock</button>
      <button type="button" class="tab-btn" data-tab="products">Storefront Products</button>
      <button type="button" class="tab-btn" data-tab="cms">Logo, Captions &amp; PayPal</button>
    </nav>
    <div class="ks-admin-side-foot">
      <a href="../index.php" class="ks-admin-link-btn">View Public Website</a>
      <a href="?logout=1" class="ks-admin-logout-btn">Lock &amp; Log Out</a>
    </div>
  </aside>

  <div class="ks-admin-main">
    <header class="ks-admin-topbar">
      <span class="ks-admin-crumb">Admin Console · <?= htmlspecialchars($_SESSION['kaaalshelf_admin_email'], ENT_QUOTES, 'UTF-8') ?></span>
      <div class="ks-admin-top-actions">
        <a href="../index.php" class="ks-btn-teal bg-teal">Storefront ↗</a>
        <a href="?logout=1" class="ks-btn-outline">Lock</a>
      </div>
    </header>
    <div class="ks-admin-content">
      <section id="tab-alerts" class="tab-panel active"></section>
      <section id="tab-stock" class="tab-panel"></section>
      <section id="tab-products" class="tab-panel"></section>
      <section id="tab-cms" class="tab-panel"></section>
    </div>
  </div>
  <script src="../assets/js/admin.js"></script>
</body>
</html>
`;

  const styleCss = `/* ${brand} UK — Exact kaal-shelf-studio Design Tokens, Glassmorphism, Parallax & Linked Admin Theme */
:root {
  --font-display: 'Space Grotesk', system-ui, sans-serif;
  --font-sans: 'DM Sans', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --bg: #F5FBFB;
  --fg: #112226;
  --deep: #0F2429;
  --deep-fg: #ECF9F8;
  --teal: #0E7B73;
  --mint: #3BB5A8;
  --gold: #E5A93B;
  --gold-ink: #2E2009;
  --muted: #4B676B;
  --surface-muted: #E8F4F3;
  --border: #D6E8E6;
  --gradient-hero: linear-gradient(135deg, #0D353C, #0E7B73 55%, #5E9C4B);
  --gradient-gold: linear-gradient(120deg, #F4C465, #DF9422);
  --gradient-teal: linear-gradient(135deg, #0E7B73, #33A394);
  --shadow-glow: 0 20px 50px -15px rgba(14, 123, 115, 0.55);
  --shadow-gold: 0 15px 40px -12px rgba(229, 169, 59, 0.70);
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: var(--font-sans);
  background: var(--bg);
  color: var(--fg);
  overflow-x: hidden;
  min-height: 100vh;
}
h1, h2, h3, h4 { font-family: var(--font-display); margin: 0; }
a { color: inherit; }

.bg-deep { background-color: var(--deep); color: var(--deep-fg); }
.bg-hero { background-image: var(--gradient-hero); }
.bg-gold { background-image: var(--gradient-gold); color: var(--gold-ink); }
.bg-teal { background-image: var(--gradient-teal); color: #fff; }
.text-teal { color: var(--teal); }
.text-gradient-gold {
  background-image: var(--gradient-gold);
  color: transparent;
  -webkit-background-clip: text;
  background-clip: text;
}
.glass {
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  backdrop-filter: blur(18px) saturate(160%);
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.30);
  box-shadow: 0 8px 32px -8px rgba(15, 36, 41, 0.35);
}
.glass-light {
  -webkit-backdrop-filter: blur(16px) saturate(150%);
  backdrop-filter: blur(16px) saturate(150%);
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 10px 40px -12px rgba(14, 123, 115, 0.30);
}

.ks-container { max-width: 1152px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }
.ks-container-narrow { max-width: 896px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }
.ks-container-form { max-width: 672px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }

/* Toast */
.toast-banner {
  position: fixed; top: 84px; left: 50%; transform: translateX(-50%) translateY(-10px);
  z-index: 80; background: var(--deep); color: var(--deep-fg);
  padding: 10px 20px; border-radius: 9999px; font-size: 14px; font-weight: 600;
  border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 14px 30px rgba(0,0,0,0.25);
  opacity: 0; pointer-events: none; transition: all 0.25s ease;
}
.toast-banner.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* Floating Pill Header */
.ks-header { position: fixed; inset: 0 0 auto 0; z-index: 50; padding: 12px 12px 0; }
.ks-navbar {
  max-width: 1152px; margin: 0 auto; border-radius: 9999px;
  padding: 10px 16px; display: flex; align-items: center; justify-content: space-between;
  color: var(--deep-fg); background: rgba(15, 36, 41, 0.45);
  transition: background 0.45s ease;
}
.ks-navbar.is-solid { background: rgba(15, 36, 41, 0.82); }
.ks-brand { display: flex; align-items: center; gap: 12px; text-decoration: none; min-width: 0; }
.ks-logo-img { width: 42px; height: 42px; border-radius: 9999px; object-fit: cover; border: 2px solid var(--gold); flex-shrink: 0; }
.ks-logo-badge {
  width: 42px; height: 42px; border-radius: 9999px; display: grid; place-items: center;
  background-image: var(--gradient-gold); color: var(--gold-ink);
  font-family: var(--font-display); font-weight: 700; font-size: 18px;
  border: 2px solid rgba(255,255,255,0.45); flex-shrink: 0;
}
.ks-brand-text { font-family: var(--font-display); font-size: 20px; font-weight: 700; white-space: nowrap; }

.ks-desktop-nav { display: none; align-items: center; gap: 4px; }
@media (min-width: 768px) { .ks-desktop-nav { display: flex; } }
.ks-nav-pill {
  padding: 8px 16px; border-radius: 9999px; font-size: 14px; font-weight: 500;
  text-decoration: none; color: var(--deep-fg); transition: background 0.2s ease; white-space: nowrap;
}
.ks-nav-pill:hover { background: rgba(255,255,255,0.15); }
.ks-nav-pill.active { background-image: var(--gradient-gold); color: var(--gold-ink); font-weight: 600; }
.ks-nav-admin { color: var(--gold); }

.ks-header-right { display: flex; align-items: center; gap: 8px; }
.ks-cart-btn {
  position: relative; width: 40px; height: 40px; border-radius: 9999px;
  display: grid; place-items: center; background: rgba(255,255,255,0.15);
  color: var(--deep-fg); text-decoration: none; transition: transform 0.2s ease;
}
.ks-cart-btn:hover { transform: scale(1.08); background: rgba(255,255,255,0.25); }
.ks-cart-badge {
  position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px;
  border-radius: 9999px; background-image: var(--gradient-gold); color: var(--gold-ink);
  font-size: 11px; font-weight: 700; display: grid; place-items: center; padding: 0 4px;
}
.ks-menu-btn {
  width: 40px; height: 40px; border-radius: 9999px; border: 0;
  background: rgba(255,255,255,0.15); display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 4px; cursor: pointer;
}
.ks-menu-btn span { width: 18px; height: 2px; background: var(--deep-fg); border-radius: 2px; }
@media (min-width: 768px) { .ks-menu-btn { display: none; } }

.ks-mobile-drawer-wrap { max-width: 1152px; margin: 8px auto 0; max-height: 0; opacity: 0; overflow: hidden; transition: all 0.3s ease; }
.ks-mobile-drawer-wrap.open { max-height: 380px; opacity: 1; }
.ks-mobile-drawer { border-radius: 24px; padding: 12px; background: rgba(15,36,41,0.92); display: flex; flex-direction: column; gap: 4px; }
.ks-mobile-drawer a { padding: 12px 16px; border-radius: 16px; text-decoration: none; color: var(--deep-fg); font-weight: 500; }
.ks-mobile-drawer a.active { background-image: var(--gradient-gold); color: var(--gold-ink); font-weight: 600; }
.ks-mobile-drawer a.ks-mobile-admin { color: var(--gold); border-top: 1px solid rgba(255,255,255,0.12); margin-top: 4px; }

/* Parallax Hero */
.ks-hero { position: relative; min-height: 100vh; display: flex; align-items: center; overflow: hidden; }
.ks-hero-bg { position: absolute; inset: 0; width: 100%; height: 125%; object-fit: cover; opacity: 0.6; will-change: transform; }
.ks-hero-scrim { position: absolute; inset: 0; background: linear-gradient(135deg, #0F2429, rgba(15,36,41,0.72), rgba(14,123,115,0.32)); }
.ks-hero-blobs { position: absolute; inset: 0; pointer-events: none; will-change: transform; }
.ks-blob { position: absolute; filter: blur(60px); }
.ks-blob-mint { left: 8%; top: 20%; width: 288px; height: 288px; background: rgba(59,181,168,0.35); }
.ks-blob-gold { right: 6%; bottom: 10%; width: 384px; height: 384px; background: rgba(229,169,59,0.30); }
.ks-hero-grid { position: relative; width: 100%; padding-top: 128px; padding-bottom: 80px; display: grid; gap: 48px; align-items: center; }
@media (min-width: 1024px) { .ks-hero-grid { grid-template-columns: 1.2fr 1fr; } }
.ks-eyebrow-pill { display: inline-flex; align-items: center; gap: 8px; border-radius: 9999px; padding: 6px 16px; font-size: 14px; }
.ks-star { color: var(--gold); }
.ks-hero-h1 { margin-top: 24px; font-size: clamp(2.8rem, 6.5vw, 4.5rem); line-height: 1.05; font-weight: 700; }
.ks-word-mask { display: inline-block; overflow: hidden; padding-right: 14px; vertical-align: bottom; }
.ks-word { display: inline-block; }
.ks-hero-sub { margin-top: 24px; max-width: 560px; font-size: 18px; line-height: 1.6; color: rgba(236,249,248,0.82); }
.ks-hero-ctas { margin-top: 32px; display: flex; flex-wrap: wrap; gap: 16px; }
.ks-btn-gold {
  position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 8px;
  border-radius: 9999px; padding: 16px 28px; background-image: var(--gradient-gold);
  color: var(--gold-ink); font-weight: 600; text-decoration: none; box-shadow: var(--shadow-gold);
  transition: transform 0.2s ease;
}
.ks-btn-gold:hover { transform: scale(1.05); }
.ks-btn-glass {
  display: inline-flex; align-items: center; border-radius: 9999px; padding: 16px 28px;
  font-weight: 600; text-decoration: none; color: var(--deep-fg); transition: background 0.2s ease;
}
.ks-btn-glass:hover { background: rgba(255,255,255,0.24); }
.ks-hero-proof { position: relative; height: 420px; display: none; }
@media (min-width: 1024px) { .ks-hero-proof { display: block; } }
.ks-proof-card { position: absolute; border-radius: 24px; padding: 20px; }
.ks-proof-1 { left: 0; top: 24px; width: 240px; }
.ks-proof-2 { right: 0; top: 160px; width: 224px; }
.ks-proof-3 { bottom: 0; left: 48px; width: 256px; }
.ks-proof-num { font-family: var(--font-display); font-size: 36px; font-weight: 700; color: var(--gold); margin: 0; }
.ks-proof-lbl { font-size: 14px; color: rgba(236,249,248,0.82); margin: 4px 0 0; }
.ks-proof-stars { color: var(--gold); font-size: 18px; letter-spacing: 2px; margin: 0; }

/* Marquee */
.ks-marquee-bar { overflow: hidden; padding: 16px 0; }
.ks-marquee-track { display: flex; width: max-content; gap: 48px; white-space: nowrap; font-family: var(--font-display); font-size: 18px; font-weight: 600; }

/* Sections & Category Cards */
.ks-section { padding-top: 96px; padding-bottom: 96px; }
.ks-section-title { text-align: center; font-size: clamp(2.1rem, 4vw, 3rem); font-weight: 700; }
.ks-section-title.left { text-align: left; }
.ks-section-title.light { color: var(--deep-fg); }
.ks-cat-grid { margin-top: 48px; display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.ks-cat-card {
  position: relative; display: block; aspect-ratio: 3 / 4; overflow: hidden;
  border-radius: 24px; box-shadow: var(--shadow-glow); text-decoration: none;
}
.ks-cat-card img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.7s ease; }
.ks-cat-card:hover img { transform: rotate(2deg) scale(1.1); }
.ks-cat-scrim { position: absolute; inset: 0; background: linear-gradient(to top, rgba(15,36,41,0.9), transparent); }
.ks-cat-pill {
  position: absolute; left: 16px; right: 16px; bottom: 16px; border-radius: 16px;
  padding: 16px; color: var(--deep-fg); display: flex; align-items: center; justify-content: space-between;
  font-family: var(--font-display); font-size: 20px; font-weight: 600;
}

/* Bestsellers & Product Grid */
.ks-bestsellers { position: relative; overflow: hidden; padding: 96px 0; }
.ks-spin-ring {
  position: absolute; right: -128px; top: 0; width: 500px; height: 500px;
  border-radius: 9999px; border: 40px solid rgba(255,255,255,0.05); pointer-events: none;
}
.ks-product-grid { margin-top: 48px; display: grid; gap: 24px; grid-template-columns: 1fr; }
@media (min-width: 640px) { .ks-product-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ks-product-grid { grid-template-columns: repeat(3, 1fr); } }
.ks-product-card {
  border-radius: 24px; overflow: hidden; display: flex; flex-direction: column; height: 100%;
  transition: transform 0.3s ease-out;
}
.ks-product-media { position: relative; aspect-ratio: 1 / 1; overflow: hidden; background: var(--surface-muted); }
.ks-product-media img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.7s ease; }
.ks-product-card:hover .ks-product-media img { transform: scale(1.1); }
.ks-badge-cat {
  position: absolute; left: 12px; top: 12px; border-radius: 9999px; padding: 4px 12px;
  font-size: 12px; font-weight: 600; color: var(--deep-fg); background: rgba(15,36,41,0.6);
}
.ks-badge-best {
  position: absolute; right: 12px; top: 12px; border-radius: 9999px; padding: 4px 12px;
  font-size: 12px; font-weight: 700; box-shadow: var(--shadow-gold);
}
.ks-product-body { padding: 20px; display: flex; flex-direction: column; flex: 1; }
.ks-product-body h3 { font-size: 18px; font-weight: 600; color: var(--fg); }
.ks-product-body p { margin: 6px 0 0; font-size: 14px; color: var(--muted); flex: 1; }
.ks-product-foot { margin-top: 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ks-price { font-family: var(--font-display); font-size: 24px; font-weight: 700; color: var(--teal); }
.ks-add-btn {
  border: 0; border-radius: 9999px; padding: 10px 18px; font-weight: 600; font-size: 14px;
  box-shadow: var(--shadow-glow); cursor: pointer; transition: transform 0.2s ease;
}
.ks-add-btn:hover { transform: scale(1.05); }

/* Pillars & Bottom Refit Banner */
.ks-pillars-grid { padding: 96px 20px; display: grid; gap: 24px; }
@media (min-width: 768px) { .ks-pillars-grid { grid-template-columns: repeat(3, 1fr); } }
.ks-pillar-card {
  background: #fff; border: 1px solid var(--border); border-radius: 24px; padding: 32px;
  transition: transform 0.4s ease, box-shadow 0.4s ease;
}
.ks-pillar-card:hover { transform: translateY(-8px); box-shadow: var(--shadow-glow); }
.ks-pillar-icon { width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center; font-size: 24px; }
.ks-pillar-card h3 { margin-top: 24px; font-size: 20px; }
.ks-pillar-card p { margin: 8px 0 0; color: var(--muted); line-height: 1.6; }

.ks-refit-wrap { padding-bottom: 96px; }
.ks-refit-banner {
  position: relative; overflow: hidden; border-radius: 40px; padding: 48px 28px; text-align: center;
  box-shadow: var(--shadow-gold);
}
@media (min-width: 640px) { .ks-refit-banner { padding: 64px; } }
.ks-refit-blob { position: absolute; left: -40px; top: -40px; width: 192px; height: 192px; background: rgba(255,255,255,0.3); filter: blur(36px); pointer-events: none; }
.ks-refit-banner h2 { position: relative; font-size: clamp(1.9rem, 4vw, 3rem); }
.ks-refit-banner p { position: relative; max-width: 560px; margin: 16px auto 0; }
.ks-btn-deep {
  position: relative; display: inline-flex; align-items: center; gap: 8px; margin-top: 32px;
  border-radius: 9999px; padding: 16px 32px; font-weight: 600; text-decoration: none;
  transition: transform 0.2s ease;
}
.ks-btn-deep:hover { transform: scale(1.05); }

/* Sub-Page Parallax Banner */
.ks-banner { position: relative; min-height: 58vh; display: flex; align-items: flex-end; overflow: hidden; padding: 144px 0 64px; }
.ks-banner-bg { position: absolute; inset: -80px 0 0 0; will-change: transform; }
.ks-banner-bg img { width: 100%; height: 120%; object-fit: cover; opacity: 0.5; }
.ks-banner-scrim { position: absolute; inset: 0; background: linear-gradient(to top, var(--deep), rgba(15,36,41,0.65), transparent); }
.ks-banner-blob { position: absolute; right: -80px; top: 80px; width: 288px; height: 288px; background: rgba(229,169,59,0.35); filter: blur(60px); pointer-events: none; }
.ks-banner-inner { position: relative; width: 100%; }
.ks-banner-eyebrow { display: inline-block; border-radius: 9999px; padding: 6px 16px; font-size: 12px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: var(--gold); }
.ks-banner-h1 { margin-top: 20px; max-width: 768px; font-size: clamp(2.25rem, 5vw, 3.75rem); line-height: 1.1; }
.ks-banner-sub { margin-top: 16px; max-width: 560px; font-size: 18px; color: rgba(236,249,248,0.82); }

/* Shop Filters, About Steps, Contact Form, Cart */
.ks-shop-section { padding-top: 64px; padding-bottom: 64px; }
.ks-filter-pills { display: flex; flex-wrap: wrap; gap: 8px; }
.ks-filter-pill {
  border: 0; border-radius: 9999px; padding: 8px 20px; font-size: 14px; font-weight: 600;
  background: var(--surface-muted); color: var(--fg); cursor: pointer; transition: all 0.2s ease;
}
.ks-filter-pill.active { background-image: var(--gradient-teal); color: #fff; box-shadow: var(--shadow-glow); }

.ks-about-body { padding-top: 80px; padding-bottom: 80px; }
.ks-about-lead { font-size: 20px; line-height: 1.7; color: var(--muted); }
.ks-steps-list { margin-top: 64px; display: flex; flex-direction: column; gap: 24px; }
.ks-step-card { border-radius: 24px; padding: 24px; display: flex; align-items: center; gap: 20px; }
.ks-step-num { width: 56px; height: 56px; border-radius: 9999px; display: grid; place-items: center; font-family: var(--font-display); font-size: 20px; font-weight: 700; flex-shrink: 0; }

.ks-contact-section { padding-top: 80px; padding-bottom: 80px; }
.ks-form-card { border-radius: 24px; padding: 32px; display: flex; flex-direction: column; gap: 16px; }
.ks-form-card input, .ks-form-card textarea, .ks-cart-checkout input {
  width: 100%; border-radius: 16px; border: 1px solid var(--border);
  background: rgba(255,255,255,0.85); padding: 12px 16px; font: inherit; font-size: 15px; outline: none;
}
.ks-submit-btn {
  width: 100%; border: 0; border-radius: 9999px; padding: 16px; font-size: 16px; font-weight: 600;
  box-shadow: var(--shadow-glow); cursor: pointer; transition: transform 0.2s ease;
}
.ks-submit-btn:hover { transform: scale(1.02); }
.ks-status-box { font-size: 14px; font-weight: 600; color: var(--teal); }

.ks-cart-page { padding-top: 128px; padding-bottom: 80px; min-height: 70vh; }
.ks-cart-title { font-size: 36px; margin-bottom: 24px; }
.ks-cart-item { border-radius: 24px; padding: 16px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin-bottom: 14px; }
.ks-cart-thumb { width: 80px; height: 80px; border-radius: 16px; object-fit: cover; }
.ks-cart-checkout { border-radius: 24px; padding: 28px; margin-top: 24px; }
.ks-receipt-box { border-radius: 24px; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 20px; margin-bottom: 20px; color: #064e3b; }

/* Footer */
.ks-footer { position: relative; overflow: hidden; }
.ks-footer-blob { position: absolute; left: -96px; top: -96px; width: 320px; height: 320px; background: rgba(14,123,115,0.35); filter: blur(60px); pointer-events: none; }
.ks-footer-grid { position: relative; padding-top: 64px; padding-bottom: 64px; display: grid; gap: 40px; }
@media (min-width: 768px) { .ks-footer-grid { grid-template-columns: repeat(3, 1fr); } }
.ks-footer-title { font-family: var(--font-display); font-size: 24px; font-weight: 700; }
.ks-footer-desc { margin-top: 16px; color: rgba(236,249,248,0.7); line-height: 1.6; }
.ks-footer-heading { color: var(--gold); font-size: 16px; margin-bottom: 16px; }
.ks-footer-links { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; color: rgba(236,249,248,0.82); }
.ks-footer-links a { text-decoration: none; }
.ks-footer-links a:hover { color: var(--gold); }
.ks-footer-admin { color: var(--gold); font-weight: 600; }
.ks-footer-contact p { display: flex; gap: 8px; margin: 10px 0; color: rgba(236,249,248,0.82); }
.ks-gold-dot { color: var(--gold); }
.ks-footer-bottom { position: relative; border-top: 1px solid rgba(255,255,255,0.1); padding: 20px; text-align: center; font-size: 14px; color: rgba(236,249,248,0.6); }

/* Linked Admin Login & Dashboard matching kaal-shelf-studio Deep Petrol & Gold */
.ks-auth-body { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; position: relative; overflow: hidden; }
.ks-auth-blob-1 { position: absolute; top: -80px; left: -80px; width: 320px; height: 320px; background: rgba(229,169,59,0.28); filter: blur(64px); }
.ks-auth-blob-2 { position: absolute; bottom: -80px; right: -80px; width: 360px; height: 360px; background: rgba(59,181,168,0.28); filter: blur(64px); }
.ks-auth-card {
  position: relative; z-index: 2; width: 100%; max-width: 440px; border-radius: 28px; padding: 32px;
  background: rgba(15, 36, 41, 0.84); border: 1px solid rgba(255,255,255,0.24);
  backdrop-filter: blur(22px); color: var(--deep-fg); box-shadow: 0 24px 60px rgba(0,0,0,0.35);
}
.ks-auth-back { display: inline-flex; padding: 8px 14px; border-radius: 9999px; font-size: 12px; font-weight: 600; text-decoration: none; margin-bottom: 20px; }
.ks-auth-sub { font-size: 13px; color: rgba(236,249,248,0.78); margin: 8px 0 18px; line-height: 1.5; }
.ks-auth-form { display: grid; gap: 12px; }
.ks-auth-form input {
  min-height: 44px; padding: 10px 14px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.25);
  background: rgba(255,255,255,0.10); color: #fff; font: inherit;
}
.ks-auth-btn { min-height: 46px; border: 0; border-radius: 9999px; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: var(--shadow-gold); }
.ks-auth-error { background: rgba(239,68,68,0.24); border: 1px solid rgba(248,113,113,0.5); padding: 10px 14px; border-radius: 14px; font-size: 13px; margin-bottom: 12px; }

.ks-admin-shell { display: flex; min-height: 100vh; background: var(--bg); color: var(--fg); }
.ks-admin-sidebar { width: 256px; padding: 20px 14px; display: none; flex-direction: column; justify-content: space-between; position: fixed; inset: 0 auto 0 0; }
@media (min-width: 1024px) { .ks-admin-sidebar { display: flex; } .ks-admin-main { padding-left: 256px; } }
.ks-admin-main { flex: 1; display: flex; flex-direction: column; }
.ks-admin-brand { display: flex; align-items: center; gap: 10px; font-family: var(--font-display); font-weight: 700; font-size: 18px; padding-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.12); }
.ks-admin-nav { display: flex; flex-direction: column; gap: 6px; margin-top: 16px; flex: 1; }
.ks-admin-nav .tab-btn {
  text-align: left; border: 0; border-radius: 14px; padding: 11px 14px; font-size: 13px; font-weight: 600;
  background: transparent; color: rgba(236,249,248,0.78); cursor: pointer;
}
.ks-admin-nav .tab-btn.active { background-image: var(--gradient-gold); color: var(--gold-ink); }
.ks-admin-side-foot { display: flex; flex-direction: column; gap: 8px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.12); }
.ks-admin-link-btn, .ks-admin-logout-btn { text-align: center; padding: 10px; border-radius: 14px; text-decoration: none; font-size: 12px; font-weight: 600; }
.ks-admin-link-btn { background: rgba(255,255,255,0.1); color: var(--deep-fg); }
.ks-admin-logout-btn { background: rgba(239,68,68,0.18); color: #fecaca; }
.ks-admin-topbar {
  height: 64px; border-bottom: 1px solid var(--border); background: rgba(255,255,255,0.86);
  display: flex; align-items: center; justify-content: space-between; padding: 0 24px;
}
.ks-admin-crumb { font-size: 13px; font-weight: 600; color: var(--muted); }
.ks-admin-top-actions { display: flex; gap: 8px; }
.ks-btn-teal { border: 0; border-radius: 9999px; padding: 9px 18px; font-size: 12px; font-weight: 600; text-decoration: none; cursor: pointer; }
.ks-btn-outline { border: 1px solid var(--border); background: #fff; border-radius: 9999px; padding: 8px 16px; font-size: 12px; font-weight: 600; text-decoration: none; cursor: pointer; color: var(--fg); }
.ks-admin-content { padding: 24px; max-width: 1120px; width: 100%; margin: 0 auto; }
.tab-panel { display: none; }
.tab-panel.active { display: block; }

/* Animations */
.shimmer { position: absolute; inset: 0; background-image: linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.55) 50%, transparent 70%); background-size: 200% 100%; animation: shimmer 2.8s linear infinite; }
.animate-blob { animation: blob 14s ease-in-out infinite; }
.animate-float { animation: float-y 6s ease-in-out infinite; }
.animate-marquee { animation: marquee 28s linear infinite; }
.animate-pop { animation: pop-in 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.3) both; }
.animate-word { animation: word-up 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.animate-spin-slow { animation: spin-slow 22s linear infinite; }

.reveal { opacity: 0; transition: opacity 0.7s ease-out, transform 0.7s ease-out, filter 0.7s ease-out; }
.reveal[data-reveal="up"] { transform: translateY(48px); }
.reveal[data-reveal="left"] { transform: translateX(-64px); }
.reveal[data-reveal="right"] { transform: translateX(64px); }
.reveal[data-reveal="zoom"] { transform: scale(0.9); }
.reveal[data-reveal="flip"] { transform: perspective(900px) rotateX(24deg); transform-origin: top; }
.reveal[data-reveal="blur"] { transform: translateY(20px); filter: blur(6px); }
.reveal.is-visible { opacity: 1; transform: none; filter: blur(0); }

@keyframes float-y { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-18px); } }
@keyframes blob {
  0%, 100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; transform: rotate(0) scale(1); }
  50% { border-radius: 70% 30% 46% 54% / 30% 39% 61% 70%; transform: rotate(180deg) scale(1.1); }
}
@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
@keyframes spin-slow { to { transform: rotate(360deg); } }
@keyframes pop-in { 0% { opacity: 0; transform: scale(0.85); } 100% { opacity: 1; transform: scale(1); } }
@keyframes word-up { 0% { opacity: 0; transform: translateY(110%) rotate(6deg); } 100% { opacity: 1; transform: none; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
`;

  const appJs = `// assets/js/app.js — Parallax Scroll, Intersection Reveal, 3D Tilt Cards, Basket & PayPal UK
(() => {
  const saved = localStorage.getItem('kaaalshelf_basket');
  const basket = saved ? JSON.parse(saved) : [];
  const cur = window.SITE_CURRENCY || '£';

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  function showToast(msg) {
    const t = document.getElementById('toastBanner');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
  }

  // Mobile 3-line Hamburger Dropdown
  const menuBtn = document.getElementById('mobileMenuToggle');
  const mobileDrop = document.getElementById('mobileNavDropdown');
  menuBtn?.addEventListener('click', () => {
    const open = mobileDrop?.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileDrop?.setAttribute('aria-hidden', open ? 'false' : 'true');
  });

  // Navbar Scroll State + Parallax Elements
  const navbar = document.getElementById('ksNavbar');
  const parallaxNodes = document.querySelectorAll('[data-parallax-speed]');
  window.addEventListener('scroll', () => {
    const y = window.scrollY || 0;
    if (navbar && !document.body.classList.contains('page-cart')) {
      navbar.classList.toggle('is-solid', y > 30);
    }
    parallaxNodes.forEach(node => {
      const sp = parseFloat(node.getAttribute('data-parallax-speed') || '0');
      node.style.transform = 'translate3d(0,' + (y * sp) + 'px,0)';
    });
  }, { passive: true });

  // Intersection Observer Reveals
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  // 3D Tilt Hover on Product Cards
  document.querySelectorAll('[data-tilt-card]').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateY(' + (x * 9) + 'deg) rotateX(' + (-y * 9) + 'deg) translateY(-6px)';
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  // Shop Category Filter Pills
  document.querySelectorAll('.ks-filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ks-filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.cat;
      document.querySelectorAll('.product-slot').forEach(slot => {
        slot.style.display = (cat === 'All' || slot.dataset.category === cat) ? 'block' : 'none';
      });
    });
  });

  // Basket State & Cart Page Rendering
  function updateBadge() {
    localStorage.setItem('kaaalshelf_basket', JSON.stringify(basket));
    const countEl = document.getElementById('basketCount');
    const qty = basket.reduce((s, i) => s + i.qty, 0);
    if (countEl) countEl.textContent = String(qty);
  }
  updateBadge();

  document.querySelectorAll('.btn-add').forEach(btn => {
    btn.addEventListener('click', () => {
      const sku = btn.dataset.sku;
      const existing = basket.find(i => i.sku === sku);
      if (existing) existing.qty += 1;
      else basket.push({
        sku,
        name: btn.dataset.name,
        unitPrice: parseFloat(btn.dataset.price),
        image: btn.dataset.image || 'assets/images/gondola.jpg',
        qty: 1
      });
      updateBadge();
      btn.textContent = 'Added';
      setTimeout(() => { btn.textContent = 'Add'; }, 1200);
      showToast(btn.dataset.name + ' added to basket');
    });
  });

  // Cart Page Interactive Checkout + PayPal UK
  const cartRoot = document.getElementById('cartRoot');
  function renderCartPage() {
    if (!cartRoot) return;
    if (!basket.length) {
      cartRoot.innerHTML = '<p style="color:#4B676B">Basket is empty. <a href="shop.php" style="color:#0E7B73;font-weight:600;text-decoration:underline">Shop now</a></p>';
      return;
    }
    const sub = basket.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const vat = sub * 0.2;
    const grand = sub + vat;
    cartRoot.innerHTML =
      basket.map((it, idx) =>
        '<div class="glass-light ks-cart-item">' +
          '<img class="ks-cart-thumb" src="' + esc(it.image || 'assets/images/gondola.jpg') + '" alt="" />' +
          '<div style="flex:1;min-width:160px"><strong>' + esc(it.name) + '</strong><div style="color:#0E7B73;font-weight:700">' + cur + it.unitPrice.toFixed(2) + '</div></div>' +
          '<div style="display:flex;align-items:center;gap:8px">' +
            '<button type="button" class="ks-btn-outline cart-dec" data-idx="' + idx + '">-</button>' +
            '<strong style="min-width:24px;text-align:center">' + it.qty + '</strong>' +
            '<button type="button" class="ks-btn-outline cart-inc" data-idx="' + idx + '">+</button>' +
          '</div>' +
          '<button type="button" class="ks-btn-outline cart-del" data-idx="' + idx + '" style="color:#dc2626">Remove</button>' +
        '</div>'
      ).join('') +
      '<form id="cartPayPalForm" class="glass-light ks-cart-checkout">' +
        '<div style="display:flex;justify-content:space-between;font-size:14px;color:#4B676B"><span>Subtotal (Ex-VAT)</span><strong>' + cur + sub.toFixed(2) + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:14px;color:#4B676B;margin-top:6px"><span>UK VAT (20%)</span><strong>' + cur + vat.toFixed(2) + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:22px;font-weight:700;margin-top:10px;padding-top:10px;border-top:1px solid #D6E8E6"><span>Total inc. VAT</span><span style="color:#0E7B73">' + cur + grand.toFixed(2) + '</span></div>' +
        '<div style="display:grid;gap:10px;margin:18px 0">' +
          '<input type="text" name="customer_name" required placeholder="Full Name *" />' +
          '<input type="tel" name="customer_phone" required placeholder="UK Phone (+44...) *" />' +
          '<input type="email" name="customer_email" placeholder="Email for receipt" />' +
          '<input type="text" name="site_address" placeholder="UK Delivery Address & Postcode" />' +
        '</div>' +
        '<div id="cartErr" style="color:#dc2626;font-size:13px;margin-bottom:10px"></div>' +
        '<button type="submit" class="bg-gold ks-auth-btn" style="width:100%">Pay with PayPal UK (' + cur + grand.toFixed(2) + ')</button>' +
      '</form>';

    cartRoot.querySelectorAll('.cart-dec').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.idx);
      if (basket[i].qty > 1) basket[i].qty -= 1;
      updateBadge(); renderCartPage();
    }));
    cartRoot.querySelectorAll('.cart-inc').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.idx);
      basket[i].qty += 1;
      updateBadge(); renderCartPage();
    }));
    cartRoot.querySelectorAll('.cart-del').forEach(b => b.addEventListener('click', () => {
      basket.splice(Number(b.dataset.idx), 1);
      updateBadge(); renderCartPage();
    }));

    document.getElementById('cartPayPalForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch('api/storefront.php?action=paypal_capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paypal_order_id: 'PP-UK-' + Date.now().toString(36).toUpperCase(),
          customer_name: fd.get('customer_name'),
          customer_phone: fd.get('customer_phone'),
          customer_email: fd.get('customer_email'),
          site_address: fd.get('site_address'),
          items: basket
        })
      });
      const data = await res.json();
      if (!res.ok) {
        document.getElementById('cartErr').textContent = data.error || 'PayPal checkout failed';
        return;
      }
      const rec = document.getElementById('paypalReceiptBox');
      if (rec) {
        rec.style.display = 'block';
        rec.innerHTML = '<strong>PayPal Payment Confirmed — ' + esc(data.invoice_number) + '</strong><div>Paid: ' + cur + Number(data.grand_total).toFixed(2) + '. Admin & Gmail alert sent.</div>';
      }
      basket.length = 0;
      updateBadge();
      renderCartPage();
    });
  }
  renderCartPage();

  // Contact Form Submission
  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const res = await fetch('api/storefront.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inquiry_type: 'quote_request',
        customer_name: fd.get('customer_name'),
        customer_email: fd.get('customer_email'),
        customer_phone: fd.get('customer_phone'),
        site_address: fd.get('site_address'),
        floorplan_notes: fd.get('floorplan_notes'),
        items: []
      })
    });
    const data = await res.json();
    const st = document.getElementById('contactStatus');
    if (st) st.textContent = data.success ? "Thanks! We'll be in touch within 24 hours." : (data.error || 'Could not submit');
    if (data.success) {
      contactForm.reset();
      showToast("Thanks! We'll be in touch within 24 hours.");
    }
  });
})();
`;

  const adminJs = `// assets/js/admin.js — Linked Deep Teal & Gold Admin Dashboard Controller (PHP + MySQLi Backend)
(async () => {
  async function loadBootstrap() {
    const res = await fetch('../api/admin.php?action=bootstrap');
    if (res.status === 401) { location.href = 'login.php'; return null; }
    return await res.json();
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab)?.classList.add('active');
    });
  });

  const db = await loadBootstrap();
  if (!db) return;

  const alertsEl = document.getElementById('tab-alerts');
  if (alertsEl) {
    alertsEl.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3>Customer Inquiries &amp; Alerts (' + db.inquiries.length + ')</h3><button id="markReadBtn" class="ks-btn-outline">Mark Alerts Read</button></div>' +
      db.inquiries.map(i =>
        '<div style="padding:14px;border:1px solid #D6E8E6;border-radius:18px;margin-bottom:10px;background:#fff">' +
        '<strong>[' + esc(i.payment_method === 'paypal' ? 'PayPal Paid' : 'Quote Request') + '] ' + esc(i.customer_name) + '</strong>' +
        '<div style="font-size:13px;color:#4B676B;margin-top:4px">' + esc(i.customer_email) + ' · ' + esc(i.customer_phone) + ' · ' + esc(i.floorplan_notes) + '</div></div>'
      ).join('') +
      '<h3 style="margin:24px 0 12px">Security, Stock &amp; PayPal Alerts</h3>' +
      db.alerts.map(a =>
        '<div style="padding:12px;border:1px solid #D6E8E6;border-radius:16px;margin-bottom:8px;background:#fff">' +
        '<strong>[' + esc(a.category) + '] ' + esc(a.title) + '</strong>' +
        '<div style="font-size:12px;color:#4B676B;margin-top:4px">' + esc(a.message) + '</div></div>'
      ).join('');

    document.getElementById('markReadBtn')?.addEventListener('click', async () => {
      await fetch('../api/admin.php?action=mark_alerts_read', { method: 'POST' });
      location.reload();
    });
  }

  const stockEl = document.getElementById('tab-stock');
  if (stockEl) {
    stockEl.innerHTML = '<h3 style="margin-bottom:14px">Warehouse Stock Control</h3>' + db.stock.map(s =>
      '<div style="padding:14px;border:1px solid #D6E8E6;border-radius:18px;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;background:#fff">' +
      '<div><strong>' + esc(s.name) + '</strong><div style="font-size:12px;color:#4B676B">' + esc(s.warehouse_name) + ' · Qty: ' + Number(s.quantity) + ' ' + esc(s.unit) + ' (Min: ' + Number(s.min_threshold) + ')</div></div>' +
      '<div style="display:flex;gap:8px"><button data-id="' + Number(s.id) + '" class="ks-btn-outline take-btn">Take Out 1</button><button data-id="' + Number(s.id) + '" class="ks-btn-teal bg-teal restock-btn">+ Restock 10</button></div></div>'
    ).join('');

    stockEl.querySelectorAll('.take-btn').forEach(btn => btn.addEventListener('click', async () => {
      await fetch('../api/admin.php?action=stock_takeout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock_item_id: Number(btn.dataset.id), qty: 1 })
      });
      location.reload();
    }));
    stockEl.querySelectorAll('.restock-btn').forEach(btn => btn.addEventListener('click', async () => {
      await fetch('../api/admin.php?action=stock_restock', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock_item_id: Number(btn.dataset.id), qty: 10 })
      });
      location.reload();
    }));
  }

  const prodEl = document.getElementById('tab-products');
  if (prodEl) {
    prodEl.innerHTML =
      '<h3 style="margin-bottom:14px">Public Storefront Catalog (' + db.catalog.length + ')</h3>' +
      '<form id="addProdForm" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));padding:16px;border:1px solid #D6E8E6;border-radius:18px;background:#fff;margin-bottom:16px">' +
        '<input name="name" required placeholder="Product Name *" style="padding:10px;border:1px solid #D6E8E6;border-radius:12px" />' +
        '<select name="category" style="padding:10px;border:1px solid #D6E8E6;border-radius:12px"><option>Gondola</option><option>Wall</option><option>Warehouse</option><option>Specialist</option></select>' +
        '<input name="price" type="number" step="0.01" required placeholder="Price (£)" style="padding:10px;border:1px solid #D6E8E6;border-radius:12px" />' +
        '<input name="short_spec" placeholder="Short description" style="padding:10px;border:1px solid #D6E8E6;border-radius:12px" />' +
        '<button type="submit" class="ks-btn-teal bg-teal">+ Publish Product</button>' +
      '</form>' +
      db.catalog.map(p =>
        '<div style="padding:12px 16px;border:1px solid #D6E8E6;border-radius:16px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;background:#fff">' +
        '<div><strong>' + esc(p.name) + '</strong> <span style="font-size:12px;color:#0E7B73">(' + esc(p.category) + ')</span></div>' +
        '<div style="display:flex;align-items:center;gap:12px"><strong>£' + Number(p.price).toFixed(2) + '</strong>' +
        '<button data-id="' + Number(p.id) + '" class="ks-btn-outline del-prod" style="color:#dc2626">Remove</button></div></div>'
      ).join('');

    document.getElementById('addProdForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await fetch('../api/admin.php?action=add_product', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fd.get('name'), category: fd.get('category'), price: Number(fd.get('price')), short_spec: fd.get('short_spec') })
      });
      location.reload();
    });
    prodEl.querySelectorAll('.del-prod').forEach(btn => btn.addEventListener('click', async () => {
      await fetch('../api/admin.php?action=delete_product', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(btn.dataset.id) })
      });
      location.reload();
    }));
  }

  const cmsEl = document.getElementById('tab-cms');
  if (cmsEl) {
    const s = db.settings || {};
    cmsEl.innerHTML =
      '<h3 style="margin-bottom:14px">Brand, Captions &amp; PayPal Settings</h3>' +
      '<form id="cmsForm" style="display:grid;gap:12px;background:#fff;border:1px solid #D6E8E6;border-radius:20px;padding:20px">' +
        '<label>Brand Name<input name="brand_name" value="' + esc(s.brand_name) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Hero Eyebrow<input name="hero_eyebrow" value="' + esc(s.hero_eyebrow) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Hero Headline<input name="hero_headline" value="' + esc(s.hero_headline) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Hero Subcaption<input name="hero_subcaption" value="' + esc(s.hero_subcaption) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Story Headline<input name="story_headline" value="' + esc(s.story_headline) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Story Caption<input name="story_caption" value="' + esc(s.story_caption) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Footer Description<input name="footer_text" value="' + esc(s.footer_text) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Admin Alert Gmail<input name="alert_email" value="' + esc(s.alert_email) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Contact Email<input name="contact_email" value="' + esc(s.contact_email) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Contact Phone<input name="contact_phone" value="' + esc(s.contact_phone) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>Company Address<input name="company_address" value="' + esc(s.company_address) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<label>PayPal Client ID<input name="paypal_client_id" value="' + esc(s.paypal_client_id) + '" style="width:100%;padding:10px;border:1px solid #D6E8E6;border-radius:12px;margin-top:4px" /></label>' +
        '<button type="submit" class="ks-btn-teal bg-teal" style="justify-self:start">Save Settings Live</button>' +
      '</form>';

    document.getElementById('cmsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      payload.logo_data_url = s.logo_data_url || '';
      payload.hero_primary_cta = s.hero_primary_cta || 'Shop shelving';
      payload.hero_secondary_cta = s.hero_secondary_cta || 'Free store plan';
      payload.paypal_merchant_email = s.paypal_merchant_email || payload.alert_email;
      payload.paypal_mode = s.paypal_mode || 'sandbox';
      await fetch('../api/admin.php?action=save_settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      location.reload();
    });
  }
})();
`;

  const readmeTxt = `${brand.toUpperCase()} UK — PHP + MYSQLI COMPLETE SOURCE BUNDLE
==========================================================
Exact replica of kaal-shelf-studio design + animations + linked Deep Petrol & Gold Admin Console.

1. Upload all files & folders (including assets/images/*.jpg) to your PHP 8+ web root (XAMPP htdocs or cPanel public_html).
2. Import 'database.sql' into phpMyAdmin to create the 'kaaalshelf_uk' database.
3. Configure DB credentials in 'config/db.php' if needed (default: localhost / root / empty password).
4. Public Storefront Pages:
   - index.php     (Parallax Hero, Gold Marquee, Category Cards, Bestselling 3D Cards, Pillars, Refit Banner)
   - shop.php      (Filterable UK Shelving Catalog with Category URL support ?category=Gondola)
   - about.php     (About Story & 4 Numbered Steps)
   - contact.php   (Live Contact / Quote Form -> MySQLi + Gmail Alert)
   - cart.php      (Shopping Basket + PayPal UK 20% VAT Checkout)
5. Linked Protected Admin Console (header & footer links):
   - admin/login.php      (First-run Owner Setup + Failed Login Gmail Security Alerts)
   - admin/dashboard.php  (Deep Petrol & Gold Console: Inquiries/Alerts, Warehouse Stock, Products CRUD, CMS)
`;

  return [
    { path: 'database.sql', language: 'sql', description: 'MySQL/MariaDB schema with kaal-shelf-studio products, settings, stock & security logs', content: databaseSql },
    { path: 'config/db.php', language: 'php', description: 'MySQLi connection, HTTP-only sessions, safe media URL check & Gmail alerts', content: configPhp },
    { path: 'includes/header.php', language: 'php', description: 'Floating glass navbar, round gold-ringed logo, Admin link & 3-line mobile drawer', content: headerIncludePhp },
    { path: 'includes/footer.php', language: 'php', description: 'Deep Petrol footer with animated teal blob, Contact details & Admin link', content: footerIncludePhp },
    { path: 'index.php', language: 'php', description: 'Home page with parallax hero, gold marquee, categories, bestsellers & service pillars', content: indexPhp },
    { path: 'shop.php', language: 'php', description: 'Shop page with parallax banner, category filter pills & 3D tilt product cards', content: shopPhp },
    { path: 'about.php', language: 'php', description: 'About page with story caption & alternating left/right numbered step cards', content: aboutPhp },
    { path: 'contact.php', language: 'php', description: 'Contact page with glass form wired to api/storefront.php', content: contactPhp },
    { path: 'cart.php', language: 'php', description: 'Basket page with quantity controls, 20% UK VAT & PayPal UK capture', content: cartPhp },
    { path: 'api/storefront.php', language: 'php', description: 'Prepared-statement endpoint for inquiries, PayPal capture & Gmail alerts', content: apiStorefrontPhp },
    { path: 'admin/login.php', language: 'php', description: 'Admin-only owner setup & login gate with failed-attempt Gmail alerts', content: adminLoginPhp },
    { path: 'api/admin.php', language: 'php', description: 'Session-protected MySQLi API for stock, products CRUD & CMS settings', content: apiAdminPhp },
    { path: 'admin/dashboard.php', language: 'php', description: 'Deep Petrol & Gold Admin Console UI', content: adminDashboardPhp },
    { path: 'assets/css/style.css', language: 'css', description: 'Complete Teal/Gold/Deep Petrol design system, keyframes, glass & 3D transitions', content: styleCss },
    { path: 'assets/js/app.js', language: 'js', description: 'Scroll parallax, IntersectionObserver reveals, 3D card tilt, basket & PayPal handler', content: appJs },
    { path: 'assets/js/admin.js', language: 'js', description: 'Admin dashboard client controller wired to api/admin.php', content: adminJs },
    { path: 'README_SETUP.txt', language: 'txt', description: 'XAMPP / cPanel / LAMP installation instructions', content: readmeTxt },
  ];
}

export async function downloadPhpZipArchive(settings: SiteSettings): Promise<void> {
  const files = buildPhpMySqliBundle(settings);
  const zip = new JSZip();
  for (const f of files) {
    zip.file(f.path, f.content);
  }

  // Embed the 5 storefront photographs from /assets/images/ into the ZIP bundle
  await Promise.all(
    IMAGE_FILES.map(async (imgName) => {
      try {
        const res = await fetch(`/assets/images/${imgName}`);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          zip.file(`assets/images/${imgName}`, buf);
        }
      } catch {
        // Ignore if unreachable in headless context
      }
    })
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(settings.brandName || 'kaaalshelf').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-uk-php-mysqli.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
