package com.timetable.controller;

import com.timetable.model.Teacher;
import com.timetable.model.User;
import com.timetable.repository.TeacherRepository;
import com.timetable.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@Transactional
@RequestMapping("/api/teachers")
public class TeacherController {

    @Autowired
    private TeacherRepository repo;

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @GetMapping
    public List<Teacher> getAll() { return repo.findAll(); }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody @NonNull TeacherRequest request) {
        String email = normalize(request.getEmail());
        if (email == null || request.getLoginPassword() == null || request.getLoginPassword().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Teacher email and password are required"));
        }
        if (repo.existsByEmail(email)) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "A teacher with email '" + email + "' already exists"));
        }
        if (userRepo.existsByUsername(email)) {
            return ResponseEntity.badRequest().body(Map.of("error", "This email is already used by another login account"));
        }

        Teacher teacher = new Teacher();
        teacher.setName(request.getName());
        teacher.setEmail(email);
        teacher.setDepartment(request.getDepartment());
        Teacher savedTeacher = repo.save(teacher);

        User user = new User();
        user.setUsername(email);
        user.setPassword(passwordEncoder.encode(request.getLoginPassword()));
        user.setRole(User.Role.TEACHER);
        userRepo.save(user);

        return ResponseEntity.ok(savedTeacher);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable @NonNull Long id, @RequestBody @NonNull TeacherRequest request) {
        return repo.findById(id).map(existing -> {
            String oldEmail = normalize(existing.getEmail());
            String newEmail = normalize(request.getEmail());

            if (newEmail == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Teacher email is required"));
            }
            if (!oldEmail.equals(newEmail) && repo.existsByEmail(newEmail)) {
                return ResponseEntity.badRequest().body(Map.of("error", "A teacher with this email already exists"));
            }

            User linkedUser = userRepo.findByUsername(oldEmail).orElse(null);
            if (linkedUser == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "No teacher login account exists for this teacher"));
            }
            if (!oldEmail.equals(newEmail) && userRepo.existsByUsername(newEmail)) {
                return ResponseEntity.badRequest().body(Map.of("error", "This email is already used by another login account"));
            }

            existing.setName(request.getName());
            existing.setEmail(newEmail);
            existing.setDepartment(request.getDepartment());
            Teacher savedTeacher = repo.save(existing);

            linkedUser.setUsername(newEmail);
            if (request.getLoginPassword() != null && !request.getLoginPassword().isBlank()) {
                linkedUser.setPassword(passwordEncoder.encode(request.getLoginPassword()));
            }
            userRepo.save(linkedUser);

            return ResponseEntity.ok(savedTeacher);
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable @NonNull Long id) {
        return repo.findById(id).map(teacher -> {
            userRepo.findByUsername(normalize(teacher.getEmail())).ifPresent(userRepo::delete);
            repo.delete(teacher);
            return ResponseEntity.ok(Map.of("message", "Teacher deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }

    public static class TeacherRequest {
        private String name;
        private String email;
        private String department;
        private String loginPassword;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }

        public String getDepartment() { return department; }
        public void setDepartment(String department) { this.department = department; }

        public String getLoginPassword() { return loginPassword; }
        public void setLoginPassword(String loginPassword) { this.loginPassword = loginPassword; }
    }
}
