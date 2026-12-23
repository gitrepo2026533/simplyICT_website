<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'Method not allowed']);
    exit;
}

$SUCCESS_MESSAGE = 'Thanks for getting in touch. Your enquiry has been sent and we will reply within one business day.';

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '{}', true);
if (!is_array($body)) {
    $body = $_POST;
}

function clean_str($value): string {
    if ($value === null) return '';
    return trim((string) preg_replace('/\s+/', ' ', (string) $value));
}

function clean_multiline($value): string {
    if ($value === null) return '';
    $str = str_replace("\r\n", "\n", (string) $value);
    $str = (string) preg_replace('/[ \t]+$/m', '', $str);
    $str = (string) preg_replace('/\n{3,}/', "\n\n", $str);
    return trim($str);
}

function header_safe(string $value): string {
    return (string) preg_replace('/[\r\n\x00-\x1f\x7f]/', '', clean_str($value));
}

function esc_html(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function esc_html_multiline(string $value): string {
    return str_replace("\n", '<br>', esc_html($value));
}

function format_address(string $name, string $address): string {
    $safeAddr = header_safe($address);
    $safeName = header_safe($name);
    return $safeName !== '' ? '"' . str_replace('"', '\"', $safeName) . "\" <{$safeAddr}>" : $safeAddr;
}

// --- Validate input --------------------------------------------------------
$name     = clean_str($body['name'] ?? '');
$email    = strtolower(clean_str($body['email'] ?? ''));
$phone    = clean_str($body['phone'] ?? '');
$company  = clean_str($body['company'] ?? ($body['companyName'] ?? ''));
$message  = clean_multiline($body['message'] ?? '');
$pageUrl  = substr(clean_str($body['pageUrl'] ?? ''), 0, 500);
$honeypot = clean_str($body['website'] ?? ($body['_honey'] ?? ''));

$rawServices = is_array($body['services'] ?? null)
    ? $body['services']
    : [$body['services'] ?? ($body['service'] ?? ($body['interest'] ?? ''))];

$services = [];
foreach ($rawServices as $item) {
    $val = substr(clean_str($item), 0, 80);
    if ($val !== '' && !in_array($val, $services, true)) {
        $services[] = $val;
    }
}

$errors = [];
if ($name === '') {
    $errors['name'] = 'Name is required.';
} elseif (strlen($name) < 2) {
    $errors['name'] = 'Please enter your full name.';
} elseif (strlen($name) > 100) {
    $errors['name'] = 'Name must be 100 characters or fewer.';
}

if ($email === '') {
    $errors['email'] = 'Email is required.';
} elseif (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}

if ($phone !== '') {
    if (strlen($phone) > 30) {
        $errors['phone'] = 'Phone number must be 30 characters or fewer.';
    } elseif (!preg_match('/^[\d\s()+.\-]{6,}$/', $phone)) {
        $errors['phone'] = 'Please enter a valid phone number.';
    }
}

if (strlen($company) > 120) {
    $errors['company'] = 'Company name must be 120 characters or fewer.';
}

if ($message === '') {
    $errors['message'] = 'Message is required.';
// } elseif (strlen($message) < 10) {
//     $errors['message'] = 'Please tell us a little more about what you need.';
} elseif (strlen($message) > 5000) {
    $errors['message'] = 'Message must be 5000 characters or fewer.';
}

if (count($services) === 0) {
    $errors['services'] = 'Please select what you are looking for.';
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode([
        'ok'      => false,
        // 'message' => 'Please correct the highlighted fields before submitting.',
        'message' => implode(' ', array_values($errors)),
        'errors'  => $errors,
    ]);
    exit;
}

if ($honeypot !== '') {
    echo json_encode(['ok' => true, 'message' => $SUCCESS_MESSAGE]);
    exit;
}

// --- Build email content ---------------------------------------------------
$config = require __DIR__ . '/mail-config.php';

// --- Verify reCAPTCHA Enterprise -------------------------------------------
function verify_enterprise_captcha(array $cfg, string $token): bool {
    if (empty($cfg['recaptcha_enabled'])) {
        return true;
    }
    $projectId = trim((string) ($cfg['recaptcha_project_id'] ?? ''));
    $apiKey    = trim((string) ($cfg['recaptcha_api_key'] ?? ''));
    $siteKey   = trim((string) ($cfg['recaptcha_site_key'] ?? ''));
    $minScore  = (float) ($cfg['recaptcha_min_score'] ?? 0.5);

    if ($projectId === '' || $apiKey === '' || $siteKey === '') {
        return true;
    }
    if ($token === '') {
        return false;
    }

    $url = 'https://recaptchaenterprise.googleapis.com/v1/projects/'
        . rawurlencode($projectId) . '/assessments?key=' . rawurlencode($apiKey);
    $payload = json_encode([
        'event' => [
            'token'          => $token,
            'siteKey'        => $siteKey,
            'expectedAction' => 'CONTACT_ENQUIRY',
        ],
    ]);

    $response = false;
    $status = 0;

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS     => $payload,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $ctx = stream_context_create([
            'http' => [
                'method'  => 'POST',
                'header'  => "Content-Type: application/json\r\n",
                'content' => $payload,
                'timeout' => 15,
                'ignore_errors' => true,
            ],
        ]);
        $response = @file_get_contents($url, false, $ctx);
        if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
            $status = (int) $m[1];
        }
    }

    if (!is_string($response) || $status < 200 || $status >= 300) {
        return false;
    }
    $result = json_decode($response, true);
    if (!is_array($result)) {
        return false;
    }

    $valid  = ($result['tokenProperties']['valid'] ?? false) === true;
    $action = (string) ($result['tokenProperties']['action'] ?? '');
    $score  = (float) ($result['riskAnalysis']['score'] ?? 0.0);

    return $valid && $action === 'CONTACT_ENQUIRY' && $score >= $minScore;
}

$recaptchaToken = is_string($body['recaptchaToken'] ?? null) ? trim($body['recaptchaToken']) : '';
if (!verify_enterprise_captcha($config, $recaptchaToken)) {
    http_response_code(400);
    echo json_encode([
        'ok'      => false,
        'message' => 'Google reCAPTCHA verification failed. Please try again.',
    ]);
    exit;
}

$reference = bin2hex(random_bytes(16));

$tz = new DateTimeZone('Australia/Brisbane');
$now = new DateTimeImmutable('now', $tz);
$submittedAt = $now->format('l, j F Y \a\t g:i A');

$topic = implode(', ', $services);
$subject = header_safe("{$config['mail_subject_prefix']}: {$topic} \u{2014} {$name}");

$rows = array_values(array_filter([
    ['Name', $name],
    ['Email', $email],
    ['Phone', $phone],
    ['Company', $company],
    ['Looking for', $topic],
    ['Submitted', $submittedAt],
    ['Page', $pageUrl],
], static fn(array $r): bool => $r[1] !== ''));

$textLines = ["New enquiry from the {$config['brand_name']} website", ''];
foreach ($rows as [$label, $val]) {
    $textLines[] = "{$label}: {$val}";
}
$textLines[] = '';
$textLines[] = 'Message';
$textLines[] = '-------';
$textLines[] = $message;
$textLines[] = '';
$textLines[] = "Delivered by the {$config['brand_name']} enquiry API.";
$textBody = implode("\n", $textLines);

$detailRowsHtml = '';
foreach ($rows as [$label, $val]) {
    $safeLabel = esc_html($label);
    $safeVal = esc_html($val);
    $cellVal = $label === 'Email'
        ? "<a href=\"mailto:{$safeVal}\" style=\"color:#3B82F6;text-decoration:none;\">{$safeVal}</a>"
        : $safeVal;
    $detailRowsHtml .= "
            <tr>
              <td style=\"padding:10px 16px;border-bottom:1px solid #e3e8f0;color:#5b6678;font-size:13px;white-space:nowrap;vertical-align:top;\">{$safeLabel}</td>
              <td style=\"padding:10px 16px;border-bottom:1px solid #e3e8f0;color:#0b1220;font-size:14px;font-weight:500;word-break:break-word;\">{$cellVal}</td>
            </tr>";
}

$safeBrand = esc_html($config['brand_name']);
$safeName = esc_html($name);
$safeEmail = esc_html($email);
$safeMessageHtml = esc_html_multiline($message);
$replySubject = rawurlencode("Re: your enquiry to {$config['brand_name']}");
$safeSubjectTitle = esc_html($subject);

$htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{$safeSubjectTitle}</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  </head>
  <body style="margin:0;padding:24px 12px;background:#f5f7fb;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e3e8f0;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(11,18,32,0.08);">
      <tr>
        <td style="height:4px;background:#3B82F6;background-image:linear-gradient(120deg,#3b82f6 0%,#22d3ee 100%);font-size:0;line-height:0;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:24px 24px 18px;background:#07101f;">
          <p style="margin:0;color:#22D3EE;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;">{$safeBrand} website</p>
          <h1 style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:600;">New enquiry from {$safeName}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 8px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            {$detailRowsHtml}
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px 8px;">
          <p style="margin:0 0 8px;color:#5b6678;font-size:13px;">Message</p>
          <div style="padding:16px;background:#f5f7fb;border:1px solid #e3e8f0;border-radius:8px;color:#0b1220;font-size:14px;line-height:1.6;white-space:normal;">{$safeMessageHtml}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 24px 24px;">
          <a href="mailto:{$safeEmail}?subject={$replySubject}" style="display:inline-block;padding:10px 20px;background:#3B82F6;color:#ffffff;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;">Reply to {$safeName}</a>
          <p style="margin:14px 0 0;color:#5b6678;font-size:12px;line-height:1.5;">
            Delivered by the {$safeBrand} enquiry API.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
HTML;

// --- Minimal zero-dependency SMTP client -----------------------------------
function smtp_read($sock): string {
    $data = '';
    while (($line = fgets($sock, 515)) !== false) {
        $data .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    return $data;
}

function smtp_cmd($sock, string $cmd, array $expectedCodes): string {
    if ($cmd !== '') {
        fwrite($sock, $cmd . "\r\n");
    }
    $resp = smtp_read($sock);
    $code = (int) substr($resp, 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException("SMTP error ({$code}): " . trim($resp));
    }
    return $resp;
}

function send_smtp_mail(array $cfg, string $replyTo, string $subject, string $text, string $html, string $ref): void {
    $host = $cfg['smtp_host'];
    $port = (int) $cfg['smtp_port'];
    $useSsl = ($port === 465 || $port === 8465);
    $transport = ($useSsl ? 'ssl://' : 'tcp://') . $host . ':' . $port;

    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
    $sock = @stream_socket_client($transport, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$sock) {
        throw new RuntimeException("Could not connect to SMTP ({$errno}): {$errstr}");
    }
    stream_set_timeout($sock, 20);

    try {
        smtp_cmd($sock, '', [220]);
        $ehloHost = $_SERVER['SERVER_NAME'] ?? 'localhost';
        smtp_cmd($sock, "EHLO {$ehloHost}", [250]);

        if (!$useSsl) {
            smtp_cmd($sock, 'STARTTLS', [220]);
            if (!stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                throw new RuntimeException('Failed to enable TLS encryption.');
            }
            smtp_cmd($sock, "EHLO {$ehloHost}", [250]);
        }

        smtp_cmd($sock, 'AUTH LOGIN', [334]);
        smtp_cmd($sock, base64_encode($cfg['smtp_user']), [334]);
        smtp_cmd($sock, base64_encode(str_replace(' ', '', $cfg['smtp_pass'])), [235]);

        $fromAddr = header_safe($cfg['mail_from']);
        $toList = array_filter(array_map('trim', explode(',', $cfg['mail_to'])));

        smtp_cmd($sock, "MAIL FROM:<{$fromAddr}>", [250]);
        foreach ($toList as $rcpt) {
            smtp_cmd($sock, 'RCPT TO:<' . header_safe($rcpt) . '>', [250, 251]);
        }
        smtp_cmd($sock, 'DATA', [354]);

        $boundary = 'b_' . bin2hex(random_bytes(12));
        $fromHeader = format_address($cfg['mail_from_name'], $fromAddr);
        $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

        $headers = [
            "From: {$fromHeader}",
            'To: ' . implode(', ', array_map('header_safe', $toList)),
            "Reply-To: {$replyTo}",
            "Subject: {$encodedSubject}",
            'Date: ' . date('r'),
            "Message-ID: <{$ref}@simplyict.com.au>",
            "X-Enquiry-Source: " . header_safe($cfg['brand_name']),
            "X-Entity-Ref-ID: {$ref}",
            'MIME-Version: 1.0',
            "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
        ];

        $body = "--{$boundary}\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($text))
            . "--{$boundary}\r\n"
            . "Content-Type: text/html; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($html))
            . "--{$boundary}--\r\n";

        // Dot-stuff lines starting with '.' per RFC 5321
        $payload = implode("\r\n", $headers) . "\r\n\r\n" . $body;
        $payload = (string) preg_replace('/^\./m', '..', $payload);

        fwrite($sock, $payload . "\r\n.\r\n");
        smtp_cmd($sock, '', [250]);
        smtp_cmd($sock, 'QUIT', [221]);
    } finally {
        fclose($sock);
    }
}

try {
    send_smtp_mail($config, format_address($name, $email), $subject, $textBody, $htmlBody, $reference);
    echo json_encode([
        'ok'        => true,
        'message'   => $SUCCESS_MESSAGE,
        'reference' => $reference,
    ]);
} catch (Throwable $e) {
    error_log('[api/enquiry.php] send failed: ' . $e->getMessage());
    http_response_code(502);
    echo json_encode([
        'ok'      => false,
        'message' => 'We could not send your enquiry right now. Please try again in a moment, or email us directly.',
    ]);
}
