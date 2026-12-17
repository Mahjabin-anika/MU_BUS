# MU BUS – University Bus Seat Booking System

A web application for Metropolitan University, Sylhet. Visitors are greeted with a welcome screen on entry, and passengers can check bus schedules, book a seat, get a digital ticket, chat with friends, and enjoy mini games during the ride.
Course project: Database Management System (CSE 223).

## Features
- **Welcome & Home Page:** A welcoming landing screen at startup, followed by bus schedules with filters, university notices, and driver contacts.
- **Passenger Panel:**
  - Seat booking and digital ticket generation
  - GPS tracking page (using sample data)
  - Private group chat with friends
  - Submit reviews and feedback about the bus service
  - Mini games (**Tic Tac Toe** & **Guess a Number**) to play while riding the bus
- **Schedule Assistant:** Rule-based assistant supporting both Bangla and English.
- **Driver Panel:** Access to GPS location view (sample data) and route/schedule details.
- **Admin Panel:**
  - Activate or pause bus schedules/routes
  - View and manage passenger reviews
  - Publish notices and oversee bus operations

## Tech Stack
- Frontend: HTML, CSS, JavaScript
- Backend: PHP
- Database: MySQL
- Server: Apache (XAMPP)

## How to Run
1. Install XAMPP and start Apache and MySQL.
2. Copy this folder to `htdocs/MU_BUS`.
3. In phpMyAdmin, create the database `mu_bus` and import `mu_bus.sql`.
4. Open `http://localhost/MU_BUS/`.

## Team
- Mahjabin Jahan Anika (Team Leader)
- Sadia Khatun Mim
- Sanjida Akther

## Note
GPS uses sample data, and the schedule assistant is rule-based (no LLM).
## Interface Preview
Full UI screens and interface walkthrough (34 screens): View Canva Presentation-> https://canva.link/zxx3sla0bdxf84d
