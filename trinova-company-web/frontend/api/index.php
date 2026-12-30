<?php
use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
define('LARAVEL_START', microtime(true));
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';
if (file_exists($maintenance = '/home/trinovad/trinova-api/storage/framework/maintenance.php')) {
    require $maintenance;
}
require '/home/trinovad/trinova-api/vendor/autoload.php';
$app = require_once '/home/trinovad/trinova-api/bootstrap/app.php';
$app->handleRequest(Request::capture());
