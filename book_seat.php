<?php
require_once "db.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["ok" => false, "error" => "Only POST requests are allowed."]);
    exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "Invalid JSON payload."]);
    exit;
}

$name    = trim($data["name"] ?? "");
$userId  = trim($data["user_id"] ?? "");
$role    = trim($data["role"] ?? "Student");
$route   = trim($data["route"] ?? "");
$time    = trim($data["time"] ?? "");
$drop    = trim($data["drop_stop"] ?? "");
$token   = trim($data["token"] ?? "");
$seats   = isset($data["seats"]) && is_array($data["seats"]) ? array_values(array_filter(array_map("trim", $data["seats"]))) : [];
$friends = isset($data["friends"]) && is_array($data["friends"]) ? array_values(array_filter(array_map("trim", $data["friends"]))) : [];

if ($name === "" || $userId === "" || $route === "" || $time === "" || $drop === "" || empty($seats)) {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "Missing required booking fields."]);
    exit;
}

$parseIdParts = function ($idStr) {
    $parts = explode("-", $idStr);
    $dept = isset($parts[1]) && preg_match("/^\d{3}$/", $parts[1]) ? $parts[1] : "000";
    $batch = isset($parts[0]) && preg_match("/^\d{3}$/", $parts[0]) ? $parts[0] : "000";
    return [$dept, $batch];
};

$upsertStudent = function ($conn, $studentId, $fullName, $deptCode, $batchCode) {
    $stmt = $conn->prepare(
        "INSERT INTO students (student_id, full_name, dept_code, batch_code)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), dept_code = VALUES(dept_code), batch_code = VALUES(batch_code)"
    );
    if (!$stmt) {
        throw new Exception("Prepare failed on students: " . $conn->error);
    }
    $stmt->bind_param("ssss", $studentId, $fullName, $deptCode, $batchCode);
    if (!$stmt->execute()) {
        throw new Exception("Execute failed on students: " . $stmt->error);
    }
    $stmt->close();
};

$conn->begin_transaction();

try {
    [$mainDept, $mainBatch] = $parseIdParts($userId);
    $upsertStudent($conn, $userId, $name, $mainDept, $mainBatch);

    foreach ($friends as $fId) {
        [$fDept, $fBatch] = $parseIdParts($fId);
        $friendName = "Friend (" . $fId . ")";
        $upsertStudent($conn, $fId, $friendName, $fDept, $fBatch);
    }

    // Find matching trip in bus_trips or insert a default trip row
    $tripId = null;
    $likeRoute = "%" . $route . "%";
    $findTrip = $conn->prepare(
        "SELECT trip_id FROM bus_trips
         WHERE (route_stops LIKE ? OR departure_time = ?)
         ORDER BY trip_id ASC LIMIT 1"
    );
    if (!$findTrip) {
        throw new Exception("Prepare failed on bus_trips select: " . $conn->error);
    }
    $findTrip->bind_param("ss", $likeRoute, $time);
    $findTrip->execute();
    $res = $findTrip->get_result();
    if ($row = $res->fetch_assoc()) {
        $tripId = (int) $row["trip_id"];
    }
    $findTrip->close();

    if ($tripId === null) {
        $busCode = "MU-05";
        $arrivalTime = $time;
        $forGroup = ($role === "Student") ? "Students" : "Teachers & Staff";
        $tripGroup = "reg";
        $totalSeats = 72;
        $reservedCount = count($seats);

        $insTrip = $conn->prepare(
            "INSERT INTO bus_trips (bus_code, route_stops, arrival_time, departure_time, for_group, trip_group, total_seats, reserved_seats)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        if (!$insTrip) {
            throw new Exception("Prepare failed on bus_trips insert: " . $conn->error);
        }
        $insTrip->bind_param("ssssssii", $busCode, $route, $arrivalTime, $time, $forGroup, $tripGroup, $totalSeats, $reservedCount);
        if (!$insTrip->execute()) {
            throw new Exception("Execute failed on bus_trips insert: " . $insTrip->error);
        }
        $tripId = (int) $conn->insert_id;
        $insTrip->close();
    } else {
        $addedCount = count($seats);
        $updTrip = $conn->prepare(
            "UPDATE bus_trips SET reserved_seats = reserved_seats + ? WHERE trip_id = ?"
        );
        if (!$updTrip) {
            throw new Exception("Prepare failed on bus_trips update: " . $conn->error);
        }
        $updTrip->bind_param("ii", $addedCount, $tripId);
        if (!$updTrip->execute()) {
            throw new Exception("Execute failed on bus_trips update: " . $updTrip->error);
        }
        $updTrip->close();
    }

    // Insert seat bookings
    $insBooking = $conn->prepare(
        "INSERT INTO seat_bookings (trip_id, booked_by_id, passenger_id, seat_label, drop_stop, ticket_token, status)
         VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED')"
    );
    if (!$insBooking) {
        throw new Exception("Prepare failed on seat_bookings insert: " . $conn->error);
    }

    foreach ($seats as $idx => $seatLabel) {
        $passengerId = ($idx === 0) ? $userId : ($friends[$idx - 1] ?? $userId);
        $seatToken = ($idx === 0) ? $token : ($token . "-" . ($idx + 1));
        $insBooking->bind_param("isssss", $tripId, $userId, $passengerId, $seatLabel, $drop, $seatToken);
        if (!$insBooking->execute()) {
            throw new Exception("Execute failed on seat_bookings insert: " . $insBooking->error);
        }
    }
    $insBooking->close();

    $conn->commit();
    echo json_encode([
        "ok" => true,
        "trip_id" => $tripId,
        "token" => $token,
        "seats" => $seats,
        "message" => "Booking saved to mu_bus database."
    ]);
} catch (Exception $e) {
    $conn->rollback();
    http_response_code(500);
    echo json_encode([
        "ok" => false,
        "error" => $e->getMessage()
    ]);
}