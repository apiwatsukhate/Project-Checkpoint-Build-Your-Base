<?php

require_once __DIR__ . '/validator.php';
require_once __DIR__ . '/item-exchange-validator.php';

define('DATA_DIR', __DIR__ . '/data');
define('DATA_FILE', DATA_DIR . '/portfolio.json');
define('PUBLIC_DIR', realpath(__DIR__ . '/public'));

// สร้าง timestamp ระดับ millisecond ให้เหมือน Date.now() ใน JavaScript
function currentMillis() {
    return (int) round(microtime(true) * 1000);
}

// ตรวจสอบและสร้างไฟล์ data/portfolio.json เริ่มต้นหากยังไม่มี
function ensureDataFile() {
    if (!is_dir(DATA_DIR)) {
        mkdir(DATA_DIR, 0777, true);
    }
    if (!file_exists(DATA_FILE)) {
        $sample1Path = DATA_DIR . '/sample-portfolio-1.json';
        $sample2Path = DATA_DIR . '/sample-portfolio-2.json';
        $initialData = [];

        if (file_exists($sample1Path)) {
            $s1 = json_decode(file_get_contents($sample1Path), true);
            if ($s1) $initialData[] = $s1;
        }
        if (file_exists($sample2Path)) {
            $s2 = json_decode(file_get_contents($sample2Path), true);
            if ($s2) $initialData[] = $s2;
        }

        file_put_contents(
            DATA_FILE,
            json_encode($initialData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            LOCK_EX
        );
    }
}

function readPortfolios() {
    ensureDataFile();
    $raw = file_get_contents(DATA_FILE);
    $data = json_decode($raw ?: '[]', true);
    return is_array($data) ? $data : [];
}

function writePortfolios($portfolios) {
    ensureDataFile();
    file_put_contents(
        DATA_FILE,
        json_encode(array_values($portfolios), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );
}

function sendJson($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getRequestBody() {
    $raw = file_get_contents('php://input');
    if (empty($raw)) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

// แยก Method และ Path
$method = $_SERVER['REQUEST_METHOD'];
$uriPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// =========================================================================
// API ROUTES (ขึ้นต้นด้วย /api/)
// =========================================================================
if (strpos($uriPath, '/api/') === 0) {

    // 1. GET /api/portfolios - ดึงข้อมูล Portfolio ทั้งหมด
    if ($method === 'GET' && $uriPath === '/api/portfolios') {
        try {
            $portfolios = readPortfolios();
            sendJson($portfolios, 200);
        } catch (Throwable $e) {
            sendJson(['error' => 'Failed to read portfolios from server.'], 500);
        }
    }

    // 2. POST /api/portfolios - สร้าง Portfolio ใหม่
    if ($method === 'POST' && $uriPath === '/api/portfolios') {
        $body = getRequestBody();
        $error = validatePortfolio($body);
        if ($error !== null) {
            sendJson(['error' => $error], 400);
        }

        $portfolios = readPortfolios();
        $name = trim($body['displayedName'] ?? $body['name']);

        // เช็กชื่อ Portfolio ซ้ำ (ไม่สนตัวพิมพ์เล็ก-ใหญ่)
        if (isDuplicateDisplayedName($portfolios, $name)) {
            sendJson([
                'error' => "ชื่อ \"{$name}\" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น"
            ], 409);
        }

        // เช็ก Portfolio ID ซ้ำ (ถ้ามีการส่ง id มาเอง)
        $requestedId = isset($body['id']) ? trim((string)$body['id']) : '';
        if ($requestedId !== '' && isDuplicatePortfolioId($portfolios, $requestedId)) {
            sendJson([
                'error' => "Duplicate Portfolio ID ({$requestedId}): รหัสนี้มีอยู่ในไฟล์แล้ว"
            ], 409);
        }

        $newId = ($requestedId !== '')
            ? $requestedId
            : generateUniquePortfolioId($portfolios, 'portfolio');

        $newPortfolio = [
            'id' => $newId,
            'displayedName' => $name,
            'whatIEnjoy' => trim($body['whatIEnjoy']),
            'whatIveTried' => trim($body['whatIveTried']),
            'whatImCuriousAbout' => trim($body['whatImCuriousAbout']),
            'items' => []
        ];

        $portfolios[] = $newPortfolio;
        writePortfolios($portfolios);
        sendJson($newPortfolio, 201);
    }

    // 3. POST /api/portfolios/:id/items - เพิ่ม Portfolio Item ปกติ
    if ($method === 'POST' && preg_match('#^/api/portfolios/([^/]+)/items$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $portfolios = readPortfolios();

        $idx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $idx = $i;
                break;
            }
        }
        if ($idx === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        $body = getRequestBody();
        $error = validatePortfolioItem($body);
        if ($error !== null) {
            sendJson(['error' => $error], 400);
        }

        // เช็ก Item ID ซ้ำทั้งระบบ (ถ้ามีการส่ง id มาเอง)
        $requestedItemId = isset($body['id']) ? trim((string)$body['id']) : '';
        if ($requestedItemId !== '' && isDuplicateItemId($portfolios, $requestedItemId)) {
            sendJson([
                'error' => "Duplicate Item ID ({$requestedItemId}): รหัส Item นี้มีอยู่ในไฟล์แล้ว"
            ], 409);
        }

        $newItemId = ($requestedItemId !== '')
            ? $requestedItemId
            : generateUniqueItemId($portfolios, 'item');

        $skills = array_values(array_filter(array_map('trim', $body['skills']), fn($s) => $s !== ''));
        $evidence = array_values(array_map('trim', $body['evidence']));

        $newItem = [
            'id' => $newItemId,
            'title' => trim($body['title']),
            'type' => trim($body['type']),
            'date' => trim($body['date']),
            'role' => trim($body['role']),
            'description' => trim($body['description']),
            'skills' => $skills,
            'reflection' => [
                'whatIDid' => trim($body['reflection']['whatIDid']),
                'whatILearned' => trim($body['reflection']['whatILearned']),
                'challenge' => trim($body['reflection']['challenge']),
                'nextStep' => trim($body['reflection']['nextStep']),
            ],
            'evidence' => $evidence,
        ];

        $portfolios[$idx]['items'][] = $newItem;
        writePortfolios($portfolios);
        sendJson($newItem, 201);
    }

    // 4. POST /api/portfolios/:id/import-item - Import Portfolio Item จากบูธเพื่อน
    if ($method === 'POST' && preg_match('#^/api/portfolios/([^/]+)/import-item$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $portfolios = readPortfolios();

        $idx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $idx = $i;
                break;
            }
        }
        if ($idx === null) {
            sendJson(['error' => 'Target portfolio not found.'], 404);
        }

        $rawBody = file_get_contents('php://input');
        $validation = validateExchangeItem($rawBody);
        if (!$validation['valid']) {
            sendJson(['error' => $validation['error']], 400);
        }

        $item = $validation['item'];

        // ป้องกัน ID ซ้ำใน Portfolio เดียวกัน
        foreach ($portfolios[$idx]['items'] as $existing) {
            if ($existing['id'] === $item['id']) {
                sendJson([
                    'error' => "Duplicate Item ID ({$item['id']}): รายการนี้ถูกบันทึกใน Portfolio นี้แล้ว"
                ], 409);
            }
        }

        $skills = array_values(array_filter(array_map('trim', $item['skills']), fn($s) => $s !== ''));
        $evidence = array_values(array_map('trim', $item['evidence']));

        $importedItem = [
            'id' => $item['id'],
            'title' => trim($item['title']),
            'type' => trim($item['type']),
            'date' => trim($item['date']),
            'role' => trim($item['role']),
            'description' => trim($item['description']),
            'skills' => $skills,
            'reflection' => [
                'whatIDid' => trim($item['reflection']['whatIDid']),
                'whatILearned' => trim($item['reflection']['whatILearned']),
                'challenge' => trim($item['reflection']['challenge']),
                'nextStep' => trim($item['reflection']['nextStep']),
            ],
            'evidence' => $evidence,
        ];

        // เก็บ metadata เสริมของ Challenge ถ้ามี
        $optionalFields = ['challengeId', 'hostGroup', 'category', 'schemaVersion'];
        foreach ($optionalFields as $opt) {
            if (!empty($item[$opt])) {
                $importedItem[$opt] = $item[$opt];
            }
        }

        $portfolios[$idx]['items'][] = $importedItem;
        writePortfolios($portfolios);
        sendJson($importedItem, 201);
    }

    // 5. PUT /api/portfolios/:id - แก้ไขข้อมูลหลักของ Portfolio
    if ($method === 'PUT' && preg_match('#^/api/portfolios/([^/]+)$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $portfolios = readPortfolios();

        $idx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $idx = $i;
                break;
            }
        }
        if ($idx === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        $body = getRequestBody();
        $error = validatePortfolio($body);
        if ($error !== null) {
            sendJson(['error' => $error], 400);
        }

        $name = $body['displayedName'] ?? $body['name'];
        $portfolios[$idx]['displayedName'] = trim($name);
        $portfolios[$idx]['whatIEnjoy'] = trim($body['whatIEnjoy']);
        $portfolios[$idx]['whatIveTried'] = trim($body['whatIveTried']);
        $portfolios[$idx]['whatImCuriousAbout'] = trim($body['whatImCuriousAbout']);

        writePortfolios($portfolios);
        sendJson($portfolios[$idx], 200);
    }

    // 6. PUT /api/portfolios/:id/items/:itemId - แก้ไข Portfolio Item
    if ($method === 'PUT' && preg_match('#^/api/portfolios/([^/]+)/items/([^/]+)$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $itemId = urldecode($matches[2]);
        $portfolios = readPortfolios();

        $pIdx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $pIdx = $i;
                break;
            }
        }
        if ($pIdx === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        $portfolios[$pIdx]['items'] = $portfolios[$pIdx]['items'] ?? [];
        $itemIdx = null;
        foreach ($portfolios[$pIdx]['items'] as $j => $item) {
            if ($item['id'] === $itemId) {
                $itemIdx = $j;
                break;
            }
        }
        if ($itemIdx === null) {
            sendJson(['error' => 'Portfolio item not found.'], 404);
        }

        $body = getRequestBody();
        $error = validatePortfolioItem($body);
        if ($error !== null) {
            sendJson(['error' => $error], 400);
        }

        $skills = array_values(array_filter(array_map('trim', $body['skills']), fn($s) => $s !== ''));
        $evidence = array_values(array_map('trim', $body['evidence']));

        $portfolios[$pIdx]['items'][$itemIdx] = array_merge(
            $portfolios[$pIdx]['items'][$itemIdx],
            [
                'title' => trim($body['title']),
                'type' => trim($body['type']),
                'date' => trim($body['date']),
                'role' => trim($body['role']),
                'description' => trim($body['description']),
                'skills' => $skills,
                'reflection' => [
                    'whatIDid' => trim($body['reflection']['whatIDid']),
                    'whatILearned' => trim($body['reflection']['whatILearned']),
                    'challenge' => trim($body['reflection']['challenge']),
                    'nextStep' => trim($body['reflection']['nextStep']),
                ],
                'evidence' => $evidence,
            ]
        );

        writePortfolios($portfolios);
        sendJson($portfolios[$pIdx]['items'][$itemIdx], 200);
    }

    // 7. DELETE /api/portfolios/:id - ลบ Portfolio ทั้งรายการ
    if ($method === 'DELETE' && preg_match('#^/api/portfolios/([^/]+)$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $portfolios = readPortfolios();

        $idx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $idx = $i;
                break;
            }
        }
        if ($idx === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        $deleted = $portfolios[$idx];
        array_splice($portfolios, $idx, 1);
        writePortfolios($portfolios);
        sendJson(['message' => 'Portfolio deleted.', 'deletedId' => $deleted['id']], 200);
    }

    // 8. DELETE /api/portfolios/:id/items/:itemId - ลบ Portfolio Item
    if ($method === 'DELETE' && preg_match('#^/api/portfolios/([^/]+)/items/([^/]+)$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $itemId = urldecode($matches[2]);
        $portfolios = readPortfolios();

        $pIdx = null;
        foreach ($portfolios as $i => $p) {
            if ($p['id'] === $portfolioId) {
                $pIdx = $i;
                break;
            }
        }
        if ($pIdx === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        $portfolios[$pIdx]['items'] = $portfolios[$pIdx]['items'] ?? [];
        $itemIdx = null;
        foreach ($portfolios[$pIdx]['items'] as $j => $item) {
            if ($item['id'] === $itemId) {
                $itemIdx = $j;
                break;
            }
        }
        if ($itemIdx === null) {
            sendJson(['error' => 'Portfolio item not found.'], 404);
        }

        $deletedItem = $portfolios[$pIdx]['items'][$itemIdx];
        array_splice($portfolios[$pIdx]['items'], $itemIdx, 1);
        writePortfolios($portfolios);
        sendJson(['message' => 'Portfolio item deleted.', 'deletedItemId' => $deletedItem['id']], 200);
    }

    // 9. GET /api/portfolios/:id/export - Export เฉพาะ Portfolio รายบุคคล
    if ($method === 'GET' && preg_match('#^/api/portfolios/([^/]+)/export$#', $uriPath, $matches)) {
        $portfolioId = urldecode($matches[1]);
        $portfolios = readPortfolios();

        $found = null;
        foreach ($portfolios as $p) {
            if ($p['id'] === $portfolioId) {
                $found = $p;
                break;
            }
        }
        if ($found === null) {
            sendJson(['error' => 'Portfolio not found.'], 404);
        }

        http_response_code(200);
        header('Content-Disposition: attachment; filename="my-portfolio.json"');
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($found, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // หากไม่ตรงกับ API Route ใดเลย
    sendJson(['error' => 'API endpoint not found.'], 404);
}

// =========================================================================
// STATIC FILES (ให้บริการไฟล์เฉพาะในโฟลเดอร์ public/ ป้องกัน Path Traversal)
// =========================================================================
$relativePath = ($uriPath === '/') ? '/index.html' : $uriPath;
$targetFile = realpath(PUBLIC_DIR . $relativePath);

// ตรวจสอบว่าไฟล์อยู่ภายใต้ public/ จริงๆ (ป้องกันการเข้าถึง data/ หรือไฟล์ระบบ)
if ($targetFile !== false && strpos($targetFile, PUBLIC_DIR) === 0 && is_file($targetFile)) {
    return false; // ให้ PHP Built-in Server ส่งไฟล์ Static (HTML, CSS, JS, รูปภาพ) ออกไปตาม MIME type อัตโนมัติ
}

http_response_code(404);
echo "404 Not Found";