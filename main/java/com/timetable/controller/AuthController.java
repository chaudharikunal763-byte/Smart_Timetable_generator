package com.timetable.controller;

import com.timetable.model.User;
import com.timetable.model.User.Role;
import com.timetable.model.Course;
import com.timetable.repository.CourseRepository;
import com.timetable.repository.UserRepository;
import com.timetable.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired private UserRepository userRepo;
    @Autowired private CourseRepository courseRepo;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String username = normalizeLogin(body.get("username"));
        String password = body.get("password");

        if (username == null || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email/username and password are required"));
        }

        return userRepo.findByUsername(username)
            .filter(u -> passwordEncoder.matches(password, u.getPassword()))
            .map(u -> {
                String token = jwtUtil.generateToken(u.getUsername(), u.getRole().name());
                Map<String, Object> response = new LinkedHashMap<>();
                response.put("token", token);
                response.put("role", u.getRole().name());
                response.put("username", u.getUsername());
                response.put("courseId", u.getCourse() != null ? u.getCourse().getId() : null);
                response.put("courseName", u.getCourse() != null ? u.getCourse().getName() : null);
                return ResponseEntity.ok(response);
            })
            .orElse(ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Invalid email/username or password")));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String username = normalizeLogin(body.get("username"));
        String password = body.get("password");
        String role = body.get("role");
        Long courseId = parseLong(body.get("courseId"));

        if (username == null || password == null || role == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username/email, password and role are required"));
        }

        if (userRepo.existsByUsername(username)) {
            return ResponseEntity.badRequest().body(Map.of("error", "This email/username already exists"));
        }

        String passwordError = validatePassword(password);
        if (passwordError != null) {
            return ResponseEntity.badRequest().body(Map.of("error", passwordError));
        }

        Role parsedRole;
        try {
            parsedRole = Role.valueOf(role.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid role. Use ADMIN, TEACHER or STUDENT"));
        }

        if (parsedRole == Role.ADMIN && userRepo.existsByRole(Role.ADMIN)) {
            return ResponseEntity.badRequest().body(Map.of("error", "An Admin account already exists. Only one Admin is allowed."));
        }
        if (parsedRole == Role.STUDENT && courseId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Student access must be assigned to a course"));
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(parsedRole);

        if (parsedRole == Role.STUDENT) {
            return courseRepo.findById(courseId)
                .map(course -> {
                    user.setCourse(course);
                    userRepo.save(user);
                    return ResponseEntity.ok(Map.of("message", "User registered successfully"));
                })
                .orElse(ResponseEntity.badRequest().body(Map.of("error", "Invalid course selected")));
        }

        userRepo.save(user);
        return ResponseEntity.ok(Map.of("message", "User registered successfully"));
    }

    @GetMapping("/register-courses")
    public ResponseEntity<?> registerCourses() {
        return ResponseEntity.ok(courseRepo.findAll().stream()
            .map(course -> Map.of(
                "id", course.getId(),
                "name", course.getName(),
                "code", course.getCode()
            ))
            .toList());
    }

    private String validatePassword(String password) {
        if (password == null || password.length() < 8) {
            return "Password must be at least 8 characters long";
        }
        if (!password.matches(".*[A-Z].*")) {
            return "Password must contain at least one uppercase letter";
        }
        if (!password.matches(".*[0-9].*")) {
            return "Password must contain at least one number";
        }
        if (!password.matches(".*[!@#$%^&*()\\-_+=].*")) {
            return "Password must contain at least one special character (!@#$%^&*()-_+=)";
        }
        return null;
    }

    @GetMapping("/admin-exists")
    public ResponseEntity<?> adminExists() {
        return ResponseEntity.ok(Map.of("exists", userRepo.existsByRole(Role.ADMIN)));
    }

    @GetMapping("/verify")
    public ResponseEntity<?> verify() {
        return ResponseEntity.ok(Map.of("valid", true));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/users")
    public ResponseEntity<?> listUsers() {
        return ResponseEntity.ok(userRepo.findAll().stream()
            .map(u -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("id", u.getId());
                item.put("username", u.getUsername());
                item.put("role", u.getRole().name());
                item.put("courseId", u.getCourse() != null ? u.getCourse().getId() : null);
                item.put("courseName", u.getCourse() != null ? u.getCourse().getName() : null);
                return item;
            })
            .toList());
    }

    @PostMapping("/transfer-admin")
    public ResponseEntity<?> transferAdmin(@RequestBody Map<String, String> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        String currentAdminUsername = normalizeLogin(authentication.getName());
        String currentPassword = body.get("currentPassword");
        String newUsername = normalizeLogin(body.get("newUsername"));
        String newPassword = body.get("newPassword");

        if (currentPassword == null || currentPassword.isBlank() || newUsername == null || newPassword == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Current password, new admin email/username and new password are required"));
        }

        String passwordError = validatePassword(newPassword);
        if (passwordError != null) {
            return ResponseEntity.badRequest().body(Map.of("error", passwordError));
        }

        User currentAdmin = userRepo.findByUsername(currentAdminUsername).orElse(null);
        if (currentAdmin == null || currentAdmin.getRole() != Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only the current admin can transfer admin access"));
        }

        if (!passwordEncoder.matches(currentPassword, currentAdmin.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Current admin password is incorrect"));
        }

        if (currentAdminUsername.equals(newUsername)) {
            currentAdmin.setPassword(passwordEncoder.encode(newPassword));
            userRepo.save(currentAdmin);
            return ResponseEntity.ok(Map.of(
                "message", "Admin password updated successfully",
                "newAdminUsername", currentAdmin.getUsername()
            ));
        }

        User newAdmin = userRepo.findByUsername(newUsername).orElseGet(() -> {
            User user = new User();
            user.setUsername(newUsername);
            return user;
        });

        newAdmin.setPassword(passwordEncoder.encode(newPassword));
        newAdmin.setRole(Role.ADMIN);
        newAdmin.setCourse(null);
        userRepo.save(newAdmin);

        userRepo.delete(currentAdmin);

        return ResponseEntity.ok(Map.of(
            "message", "Admin access transferred successfully",
            "newAdminUsername", newAdmin.getUsername()
        ));
    }

    @PutMapping("/users/{id}/course")
    public ResponseEntity<?> assignCourse(@PathVariable @NonNull Long id, @RequestBody Map<String, String> body) {
        Long courseId = parseLong(body.get("courseId"));

        return userRepo.findById(id).map(user -> {
            if (user.getRole() != Role.STUDENT) {
                return ResponseEntity.badRequest().body(Map.of("error", "Course can only be assigned to student users"));
            }
            if (courseId == null) {
                user.setCourse(null);
                userRepo.save(user);
                return ResponseEntity.ok(Map.of("message", "Student course removed successfully"));
            }

            return courseRepo.findById(courseId)
                .map(course -> {
                    user.setCourse(course);
                    userRepo.save(user);
                    return ResponseEntity.ok(Map.of("message", "Student course assigned successfully"));
                })
                .orElse(ResponseEntity.badRequest().body(Map.of("error", "Invalid course selected")));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable @NonNull Long id) {
        if (!userRepo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "User deleted successfully"));
    }

    private String normalizeLogin(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private Long parseLong(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
