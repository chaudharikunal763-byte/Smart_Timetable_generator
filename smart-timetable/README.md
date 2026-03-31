# Smart Timetable

A responsive "Smart Timetable" full-stack web application designed for managing schedules, teachers, courses, time slots, and timetables efficiently.

## Tech Stack

*   **Backend:** Java 21, Spring Boot 3.2.0
*   **Database:** MySQL (via Spring Data JPA)
*   **Security:** Spring Security & JWT (JSON Web Tokens)
*   **Frontend:** HTML, CSS, JavaScript (Vanilla fetch API)

## Getting Started

### Prerequisites

*   Java Development Kit (JDK) 21
*   Maven
*   MySQL Server

### Backend Setup

1.  Clone the repository and navigate to the root directory `smart-timetable/`.
2.  Configure your MySQL database connection in `src/main/resources/application.properties`.
3.  Build the project using Maven:
    ```bash
    mvn clean install
    ```
4.  Run the application:
    ```bash
    mvn spring-boot:run
    ```
    The backend REST API will be available at `http://localhost:8080`.

### Frontend Setup

1.  Navigate to the `frontend/` directory.
2.  Open `index.html` (or serve it with a simple HTTP server like live server).
3.  The UI will communicate with the backend API automatically based on correct configuration.

## Features

*   **Authentication:** JWT-based secure login and registration.
*   **Dashboard:** Overview of active teachers, subjects, and schedules.
*   **Management:** CRUD operations for Teachers, Subjects, Courses, and Time Slots.
*   **Timetable Generation:** View and manage timetables interactively.
