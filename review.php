<?php
header("Content-Type: application/json; charset=utf-8");
require_once "db.php";

if (!isset($conn) || !($conn instanceof mysqli)) {
    echo json_encode(["ok" => false, "error" => "Database connection missing in db.php"]);
    exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

$action = trim($data["action"] ?? "");

function review_summary($conn) {
    $summary = ["count" => 0, "avg" => 0, "dist" => ["1" => 0, "2" => 0, "3" => 0, "4" => 0, "5" => 0]];
    $res = $conn->query("SELECT rating, COUNT(*) AS c FROM reviews GROUP BY rating");
    if ($res) {
        $total = 0;
        $sum = 0;
        while ($r = $res->fetch_assoc()) {
            $k = (string)(int)$r["rating"];
            $c = (int)$r["c"];
            if (isset($summary["dist"][$k])) {
                $summary["dist"][$k] = $c;
                $total += $c;
                $sum += ((int)$k) * $c;
            }
        }
        $summary["count"] = $total;
        $summary["avg"] = $total > 0 ? round($sum / $total, 1) : 0;
    }
    return $summary;
}

if ($action === "submit_review") {
    $user_id = trim($data["user_id"] ?? "");
    $user_name = trim($data["user_name"] ?? "");
    $rating = (int)($data["rating"] ?? 0);
    $comment = trim($data["comment"] ?? "");

    if ($user_id === "") {
        echo json_encode(["ok" => false, "error" => "User ID required"]);
        exit;
    }
    if ($rating < 1 || $rating > 5) {
        echo json_encode(["ok" => false, "error" => "Please choose a rating from 1 to 5"]);
        exit;
    }
    if ($user_name === "") {
        $user_name = $user_id;
    }
    $user_name = mb_substr($user_name, 0, 100, "UTF-8");
    $comment = mb_substr($comment, 0, 500, "UTF-8");

    $stmt = $conn->prepare("INSERT INTO reviews (user_id, user_name, rating, comment) VALUES (?, ?, ?, ?)");
    if (!$stmt) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }
    $stmt->bind_param("ssis", $user_id, $user_name, $rating, $comment);
    if ($stmt->execute()) {
        echo json_encode(["ok" => true, "review_id" => $stmt->insert_id]);
    } else {
        echo json_encode(["ok" => false, "error" => $stmt->error]);
    }
    $stmt->close();
    exit;
}

if ($action === "list_reviews") {
    $scope = trim($data["scope"] ?? "mine");
    $user_id = trim($data["user_id"] ?? "");
    $reviews = [];

    if ($scope === "all") {
        $res = $conn->query("SELECT review_id, user_id, user_name, rating, comment, created_at FROM reviews ORDER BY review_id DESC LIMIT 500");
        if (!$res) {
            echo json_encode(["ok" => false, "error" => $conn->error]);
            exit;
        }
        while ($row = $res->fetch_assoc()) {
            $reviews[] = $row;
        }
    } else {
        if ($user_id === "") {
            echo json_encode(["ok" => false, "error" => "User ID required"]);
            exit;
        }
        $stmt = $conn->prepare("SELECT review_id, user_id, user_name, rating, comment, created_at FROM reviews WHERE user_id = ? ORDER BY review_id DESC LIMIT 50");
        if (!$stmt) {
            echo json_encode(["ok" => false, "error" => $conn->error]);
            exit;
        }
        $stmt->bind_param("s", $user_id);
        $stmt->execute();
        $res = $stmt->get_result();
        while ($res && ($row = $res->fetch_assoc())) {
            $reviews[] = $row;
        }
        $stmt->close();
    }

    echo json_encode(["ok" => true, "reviews" => $reviews, "summary" => review_summary($conn)]);
    exit;
}

echo json_encode(["ok" => false, "error" => "Invalid action"]);