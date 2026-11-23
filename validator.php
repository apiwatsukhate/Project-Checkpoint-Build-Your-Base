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

function validatePortfolio($data) {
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

    return null;
}

function validatePortfolioItem($item) {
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

    return null;
}