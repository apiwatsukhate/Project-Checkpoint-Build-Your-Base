<?php

function isValidHttpUrl($string) {
    if (!is_string($string)) {
        return false;
    }
    if (filter_var($string, FILTER_VALIDATE_URL) === false) {
        return false;
    }
    $scheme = parse_url($string, PHP_URL_SCHEME);
    return $scheme === 'http' || $scheme === 'https';
}

function normalizeDuplicateText($value) {
    if (!is_string($value) && !is_numeric($value)) {
        return '';
    }
    return strtolower(trim((string)$value));
}

function isDuplicateDisplayedName(array $portfolios, $displayedName, $excludePortfolioId = null) {
    $target = normalizeDuplicateText($displayedName);
    if ($target === '') {
        return false;
    }

    foreach ($portfolios as $portfolio) {
        if (!is_array($portfolio)) {
            continue;
        }
        $currentId = (string)($portfolio['id'] ?? '');
        if ($excludePortfolioId !== null && $currentId === (string)$excludePortfolioId) {
            continue;
        }
        $existingName = $portfolio['displayedName'] ?? ($portfolio['name'] ?? '');
        if (normalizeDuplicateText($existingName) === $target) {
            return true;
        }
    }

    return false;
}

function isDuplicatePortfolioId(array $portfolios, $portfolioId, $excludePortfolioId = null) {
    if (!is_string($portfolioId) && !is_numeric($portfolioId)) {
        return false;
    }
    $targetId = trim((string)$portfolioId);
    if ($targetId === '') {
        return false;
    }

    foreach ($portfolios as $portfolio) {
        if (!is_array($portfolio)) {
            continue;
        }
        $currentId = (string)($portfolio['id'] ?? '');
        if ($excludePortfolioId !== null && $currentId === (string)$excludePortfolioId) {
            continue;
        }
        if ($currentId === $targetId) {
            return true;
        }
    }

    return false;
}

function isDuplicateItemId(array $portfolios, $itemId, $excludeItemId = null) {
    if (!is_string($itemId) && !is_numeric($itemId)) {
        return false;
    }
    $targetItemId = trim((string)$itemId);
    if ($targetItemId === '') {
        return false;
    }

    foreach ($portfolios as $portfolio) {
        if (!is_array($portfolio) || !isset($portfolio['items']) || !is_array($portfolio['items'])) {
            continue;
        }
        foreach ($portfolio['items'] as $item) {
            if (!is_array($item)) {
                continue;
            }
            $currentItemId = (string)($item['id'] ?? '');
            if ($excludeItemId !== null && $currentItemId === (string)$excludeItemId) {
                continue;
            }
            if ($currentItemId === $targetItemId) {
                return true;
            }
        }
    }

    return false;
}

function generateUniquePortfolioId(array $portfolios, $prefix = 'portfolio') {
    $milliseconds = (int)round(microtime(true) * 1000);
    $candidate = $prefix . $milliseconds;
    $counter = 1;

    while (isDuplicatePortfolioId($portfolios, $candidate)) {
        $candidate = $prefix . $milliseconds . '_' . $counter;
        $counter++;
    }

    return $candidate;
}

function generateUniqueItemId(array $portfolios, $prefix = 'item') {
    $milliseconds = (int)round(microtime(true) * 1000);
    $candidate = $prefix . $milliseconds;
    $counter = 1;

    while (isDuplicateItemId($portfolios, $candidate)) {
        $candidate = $prefix . $milliseconds . '_' . $counter;
        $counter++;
    }

    return $candidate;
}

function validatePortfolio($data, array $portfolios = [], $excludePortfolioId = null) {
    if (!is_array($data)) {
        return "Invalid portfolio payload.";
    }

    $name = $data['displayedName'] ?? ($data['name'] ?? null);
    if (!is_string($name) || trim($name) === '') {
        return "Displayed Name is required.";
    }
    if (!isset($data['whatIEnjoy']) || !is_string($data['whatIEnjoy']) || trim($data['whatIEnjoy']) === '') {
        return "What I Enjoy is required.";
    }
    if (!isset($data['whatIveTried']) || !is_string($data['whatIveTried']) || trim($data['whatIveTried']) === '') {
        return "What I've Tried is required.";
    }
    if (!isset($data['whatImCuriousAbout']) || !is_string($data['whatImCuriousAbout']) || trim($data['whatImCuriousAbout']) === '') {
        return "What I'm Curious About is required.";
    }

    if (!empty($portfolios)) {
        $cleanName = trim($name);
        if (isDuplicateDisplayedName($portfolios, $cleanName, $excludePortfolioId)) {
            return "Displayed Name '{$cleanName}' already exists.";
        }

        if (isset($data['id']) && (is_string($data['id']) || is_numeric($data['id']))) {
            $cleanId = trim((string)$data['id']);
            if ($cleanId !== '' && isDuplicatePortfolioId($portfolios, $cleanId, $excludePortfolioId)) {
                return "Duplicate Portfolio ID: {$cleanId}";
            }
        }
    }

    return null;
}

function validatePortfolioItem($item, array $portfolios = [], $excludeItemId = null) {
    if (!is_array($item)) {
        return "Invalid item payload.";
    }

    $requiredStrings = ['title', 'type', 'date', 'role', 'description'];
    foreach ($requiredStrings as $field) {
        if (!isset($item[$field]) || !is_string($item[$field]) || trim($item[$field]) === '') {
            return "Field '{$field}' is required and must be a non-empty string.";
        }
    }

    if (!isset($item['skills']) || !is_array($item['skills']) || !array_is_list($item['skills']) || count($item['skills']) === 0) {
        return "Field 'skills' must be a non-empty array of strings.";
    }

    if (!isset($item['reflection']) || !is_array($item['reflection'])) {
        return "Field 'reflection' must be an object.";
    }

    $reflectionFields = ['whatIDid', 'whatILearned', 'challenge', 'nextStep'];
    foreach ($reflectionFields as $rField) {
        if (
            !isset($item['reflection'][$rField]) ||
            !is_string($item['reflection'][$rField]) ||
            trim($item['reflection'][$rField]) === ''
        ) {
            return "Reflection field '{$rField}' is required.";
        }
    }

    if (!isset($item['evidence']) || !is_array($item['evidence']) || !array_is_list($item['evidence']) || count($item['evidence']) === 0) {
        return "Field 'evidence' must be an array with at least one URL.";
    }

    foreach ($item['evidence'] as $url) {
        if (!is_string($url) || !isValidHttpUrl($url)) {
            $urlStr = is_scalar($url) ? (string)$url : gettype($url);
            return "Invalid evidence URL: {$urlStr}";
        }
    }

    if (!empty($portfolios) && isset($item['id']) && (is_string($item['id']) || is_numeric($item['id']))) {
        $cleanItemId = trim((string)$item['id']);
        if ($cleanItemId !== '' && isDuplicateItemId($portfolios, $cleanItemId, $excludeItemId)) {
            return "Duplicate Item ID: {$cleanItemId}";
        }
    }

    return null;
}