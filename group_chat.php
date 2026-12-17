<?php
header("Content-Type: application/json; charset=utf-8");
require_once "db.php";

if (!isset($conn) || !($conn instanceof mysqli)) {
    echo json_encode(["ok" => false, "error" => "Database connection (\$conn) missing in db.php"]);
    exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

$action = trim($data["action"] ?? "");
$user_id = trim($data["user_id"] ?? "");

if ($action === "create_group") {
    $group_code = trim($data["group_code"] ?? "");
    $owner_id = trim($data["owner_id"] ?? "");
    $members = $data["members"] ?? [];
    $route_info = trim($data["route_info"] ?? "");
    $group_name = trim($data["group_name"] ?? "");
    if (mb_strlen($group_name, "UTF-8") > 50) {
        echo json_encode(["ok" => false, "error" => "Name too long (max 50 characters)"]);
        exit;
    }
    $group_name = ($group_name === "") ? null : $group_name;

    if ($group_code === "" || $owner_id === "") {
        echo json_encode(["ok" => false, "error" => "Missing group info"]);
        exit;
    }

    if (!is_array($members)) {
        $members = [];
    }

    $clean_members = [];
    foreach (array_merge([$owner_id], $members) as $m) {
        $m = trim((string)$m);
        if ($m !== "" && !in_array($m, $clean_members, true)) {
            $clean_members[] = $m;
        }
    }

    $member_json = json_encode($clean_members, JSON_UNESCAPED_UNICODE);

    $stmt = $conn->prepare(
        "INSERT IGNORE INTO booking_groups (group_code, owner_id, member_ids, route_info, group_name) VALUES (?, ?, ?, ?, ?)"
    );
    if (!$stmt) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $stmt->bind_param("sssss", $group_code, $owner_id, $member_json, $route_info, $group_name);
    if ($stmt->execute()) {
        echo json_encode(["ok" => true, "group_code" => $group_code, "members" => $clean_members]);
    } else {
        echo json_encode(["ok" => false, "error" => $stmt->error]);
    }
    $stmt->close();
    exit;
}

if ($action === "list_groups") {
    if ($user_id === "") {
        echo json_encode(["ok" => false, "error" => "User ID required"]);
        exit;
    }

    $res = $conn->query(
        "SELECT group_code, owner_id, member_ids, route_info, group_name, created_at FROM booking_groups ORDER BY group_id DESC"
    );
    if (!$res) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $groups = [];
    while ($row = $res->fetch_assoc()) {
        $members = json_decode($row["member_ids"], true);
        if (!is_array($members)) {
            $members = [];
        }
        if ($row["owner_id"] === $user_id || in_array($user_id, $members, true)) {
            $row["members"] = $members;
            $groups[] = $row;
        }
    }

    echo json_encode(["ok" => true, "groups" => $groups]);
    exit;
}

if ($action === "get_messages") {
    $group_code = trim($data["group_code"] ?? "");
    if ($user_id === "" || $group_code === "") {
        echo json_encode(["ok" => false, "error" => "User ID and group code required"]);
        exit;
    }

    $gStmt = $conn->prepare("SELECT owner_id, member_ids FROM booking_groups WHERE group_code = ? LIMIT 1");
    if (!$gStmt) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $gStmt->bind_param("s", $group_code);
    $gStmt->execute();
    $gRes = $gStmt->get_result();
    $grp = $gRes ? $gRes->fetch_assoc() : null;
    $gStmt->close();

    if (!$grp) {
        echo json_encode(["ok" => false, "error" => "Group not found"]);
        exit;
    }

    $members = json_decode($grp["member_ids"], true);
    if (!is_array($members)) {
        $members = [];
    }

    if ($grp["owner_id"] !== $user_id && !in_array($user_id, $members, true)) {
        echo json_encode(["ok" => false, "error" => "Access denied to this group"]);
        exit;
    }

    $mStmt = $conn->prepare(
        "SELECT msg_id, sender_id, sender_name, message_text, sent_at FROM group_chat_messages WHERE group_code = ? ORDER BY msg_id ASC"
    );
    if (!$mStmt) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $mStmt->bind_param("s", $group_code);
    $mStmt->execute();
    $mRes = $mStmt->get_result();
    $messages = [];
    while ($mRes && ($mRow = $mRes->fetch_assoc())) {
        $messages[] = $mRow;
    }
    $mStmt->close();

    echo json_encode(["ok" => true, "messages" => $messages]);
    exit;
}

if ($action === "send_message") {
    $group_code = trim($data["group_code"] ?? "");
    $sender_name = trim($data["sender_name"] ?? "");
    $message_text = trim($data["message_text"] ?? "");

    if ($user_id === "" || $group_code === "" || $message_text === "") {
        echo json_encode(["ok" => false, "error" => "Missing message data"]);
        exit;
    }

    $gStmt = $conn->prepare("SELECT owner_id, member_ids FROM booking_groups WHERE group_code = ? LIMIT 1");
    if (!$gStmt) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $gStmt->bind_param("s", $group_code);
    $gStmt->execute();
    $gRes = $gStmt->get_result();
    $grp = $gRes ? $gRes->fetch_assoc() : null;
    $gStmt->close();

    if (!$grp) {
        echo json_encode(["ok" => false, "error" => "Group not found"]);
        exit;
    }

    $members = json_decode($grp["member_ids"], true);
    if (!is_array($members)) {
        $members = [];
    }

    if ($grp["owner_id"] !== $user_id && !in_array($user_id, $members, true)) {
        echo json_encode(["ok" => false, "error" => "Not a member of this group"]);
        exit;
    }

    if ($sender_name === "") {
        $sender_name = $user_id;
    }

    $ins = $conn->prepare(
        "INSERT INTO group_chat_messages (group_code, sender_id, sender_name, message_text) VALUES (?, ?, ?, ?)"
    );
    if (!$ins) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $ins->bind_param("ssss", $group_code, $user_id, $sender_name, $message_text);
    if ($ins->execute()) {
        echo json_encode(["ok" => true, "msg_id" => $ins->insert_id]);
    } else {
        echo json_encode(["ok" => false, "error" => $ins->error]);
    }
    $ins->close();
    exit;
}

if ($action === "enter_group") {
    $group_name = trim($data["group_name"] ?? "");
    if ($user_id === "" || $group_name === "") {
        echo json_encode(["ok" => false, "error" => "Group name required"]);
        exit;
    }
    if (mb_strlen($group_name, "UTF-8") > 50) {
        echo json_encode(["ok" => false, "error" => "Name too long (max 50 characters)"]);
        exit;
    }

    $res = $conn->query(
        "SELECT group_code, owner_id, member_ids, group_name FROM booking_groups ORDER BY group_id DESC"
    );
    if (!$res) {
        echo json_encode(["ok" => false, "error" => $conn->error]);
        exit;
    }

    $mine = [];
    while ($row = $res->fetch_assoc()) {
        $m = json_decode($row["member_ids"], true);
        if (!is_array($m)) {
            $m = [];
        }
        if ($row["owner_id"] === $user_id || in_array($user_id, $m, true)) {
            $mine[] = $row;
        }
    }

    // 1) one of my groups already has this name -> open it
    foreach ($mine as $g) {
        if ($g["group_name"] !== null && mb_strtolower($g["group_name"], "UTF-8") === mb_strtolower($group_name, "UTF-8")) {
            echo json_encode(["ok" => true, "group_code" => $g["group_code"], "named" => false]);
            exit;
        }
    }

    // 2) my newest booking group without a name -> give it this name
    foreach ($mine as $g) {
        if ($g["group_name"] === null || trim($g["group_name"]) === "") {
            $upd = $conn->prepare("UPDATE booking_groups SET group_name = ? WHERE group_code = ?");
            if (!$upd) {
                echo json_encode(["ok" => false, "error" => $conn->error]);
                exit;
            }
            $upd->bind_param("ss", $group_name, $g["group_code"]);
            if ($upd->execute()) {
                echo json_encode(["ok" => true, "group_code" => $g["group_code"], "named" => true]);
            } else {
                echo json_encode(["ok" => false, "error" => $upd->error]);
            }
            $upd->close();
            exit;
        }
    }

    echo json_encode(["ok" => false, "error" => "No booking group found. Book a seat with your friends first."]);
    exit;
}

echo json_encode(["ok" => false, "error" => "Invalid action"]);