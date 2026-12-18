<?php
/**
 * Proxy ringan untuk API Data Terbuka Resmi BMKG (https://data.bmkg.go.id/DataMKG/TEWS/)
 * Digunakan untuk menghindari kendala CORS browser saat aplikasi demo dijalankan di server lokal PHP.
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$allowed = [
    'autogempa'      => 'https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json',
    'gempaterkini'   => 'https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json',
    'gempadirasakan' => 'https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json',
];

$type = $_GET['type'] ?? 'autogempa';
if (!isset($allowed[$type])) {
    http_response_code(400);
    echo json_encode(['error' => 'Parameter type tidak valid. Gunakan: autogempa, gempaterkini, atau gempadirasakan.']);
    exit;
}

$url = $allowed[$type];
$context = stream_context_create([
    'http' => [
        'method'  => 'GET',
        'timeout' => 6,
        'header'  => "User-Agent: SiagaGempa-Jateng-PWA/1.0 (SKPL-SC-08)\r\nAccept: application/json\r\n"
    ],
    'ssl' => [
        'verify_peer'      => true,
        'verify_peer_name' => true,
    ]
]);

$response = @file_get_contents($url, false, $context);
if ($response === false) {
    http_response_code(502);
    echo json_encode([
        'error'   => 'Gagal menghubungi server BMKG. Aplikasi akan menggunakan cache lokal.',
        'source'  => $url
    ]);
    exit;
}

echo $response;
