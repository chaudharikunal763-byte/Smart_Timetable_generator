package com.timetable.controller;

import com.timetable.repository.CourseRepository;
import com.timetable.model.Course;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.NonNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    @Autowired
    private CourseRepository repo;
    @Autowired
    private JdbcTemplate jdbc;

    @GetMapping
    public List<Course> getAll() { return repo.findAll(); }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody @NonNull Course course) {
        if (repo.existsByCode(course.getCode())) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "A course with code '" + course.getCode() + "' already exists"));
        }
        return ResponseEntity.ok(repo.save(course));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable @NonNull Long id, @RequestBody @NonNull Course course) {
        return repo.findById(id).map(existing -> {
            existing.setName(course.getName());
            existing.setCode(course.getCode());
            existing.setSubjects(course.getSubjects());
            return ResponseEntity.ok(repo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable @NonNull Long id) {
        if (!repo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        try {
            jdbc.update("DELETE FROM timetables WHERE course_id = ?", id);
            jdbc.update("DELETE FROM teacher_assignments WHERE course_id = ?", id);
            jdbc.update("DELETE FROM course_subjects WHERE course_id = ?", id);
            jdbc.update("DELETE FROM courses WHERE id = ?", id);
            return ResponseEntity.ok(Map.of("message", "Course deleted successfully"));
        } catch (org.springframework.dao.DataAccessException e) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Course could not be deleted: " + e.getMostSpecificCause().getMessage()));
        }
    }
}
