# Exam Timetable Scheduler

A web application that builds a conflict-free exam timetable. Courses are vertices of a graph, two courses are connected when they share students, and the graph is coloured with the DSatur algorithm. Each colour is one exam slot.

The project was developed as a bachelor thesis at the Faculty of Electrical and Computer Engineering, University of Prishtina.

## Features

- imports exam registrations from CSV or generates test data
- shows the conflict graph and a step-by-step DSatur animation
- generates the timetable with dates and times, skipping weekends and Kosovo public holidays
- supports a "one exam per day per student" rule
- saves the timetable as a draft, exports it to PDF and publishes it
- compares DSatur with Greedy and Welsh–Powell
- students and staff sign in with their official university e-mail and see their own exams

The user interface is available in Albanian and English, with a flag switch in the header.

## Tech stack

- Backend: PHP 8.3, Laminas MVC, PostgreSQL, PHPUnit
- Frontend: React, TypeScript, Vite, Bootstrap, SCSS, Cytoscape.js, Chart.js, jsPDF

## Installation

Requirements: PHP 8.3 (with `pdo_pgsql`, `mbstring`, `intl`, `openssl`), Composer, PostgreSQL 16+ and Node.js 20+.

```powershell
git clone https://github.com/Gentiana-Idrizi/exam-timetable-scheduler.git
cd exam-timetable-scheduler

psql -U postgres -c "CREATE DATABASE exam_timetable;"
psql -U postgres -d exam_timetable -f backend\data\schema.sql
```

Backend:

```powershell
cd backend
composer install
copy config\autoload\local.php.dist config\autoload\local.php
php bin/create-admin.php admin@uni-pr.edu StrongPassword123 "FIEK Administration"
composer serve
```

Set the PostgreSQL password in `local.php`. The API runs on `http://localhost:8080`.

Frontend, in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The application opens at `http://localhost:5173`.

## Usage

1. Sign in as administrator and import `frontend/public/samples/sample-registrations.csv` on the "Të dhënat" (Data) page.
2. On "Vizualizimi DSatur" (DSatur visualizer), click "Ngarko grafin" (Load graph).
3. On "Orari i provimeve" (Exam timetable), click "Gjenero orarin" (Generate timetable), then publish it on "Publikimi" (Publishing).
4. Register as a student with an ID from the CSV file to see "Provimet e mia" (My exams).

## CSV format

```
student_id;course_code;course_name;program;year
200719100024;IKS-201;Bazat e të dhënave;IKS;2
200719100024;IKS-202;Algoritmet;IKS;2
```

`student_id` and `course_code` are required. The separator can be `;` or `,`.

## Tests

```powershell
cd backend
composer test
```
