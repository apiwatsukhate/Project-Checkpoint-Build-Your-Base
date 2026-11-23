<?php

require_once __DIR__ . '/validator.php';

function validateExchangeItem($rawJson) {
    $item = null;

    if (is_string($rawJson)) {
        $item = json_decode($rawJson, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            return [
                'valid' => false,
                'error' => 'รูปแบบ JSON ไม่ถูกต้อง (Invalid JSON syntax)'
            ];
        }
    } else {
        $item = $rawJson;
    }

    $baseError = validatePortfolioItem($item);
    if ($baseError !== null) {
        return [
            'valid' => false,
            'error' => $baseError
        ];
    }

    if (!isset($item['id']) || !is_string($item['id']) || trim($item['id']) === '') {
        return [
            'valid' => false,
            'error' => "Item must have a valid string 'id'."
        ];
    }

    return [
        'valid' => true,
        'item' => $item
    ];
}