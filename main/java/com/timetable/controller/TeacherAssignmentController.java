package com.timetable.controller;

import com.timetable.model.*;
import com.timetable.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/assignments")
public class TeacherAssignmentController {

    @Autowired private TeacherAssignmentRepository assignRepo;
    @Autowired private TeacherRepository teacherRepo;
    @Autowired private SubjectRepository subjectRepo;
    @Autowired private CourseRepository courseRepo;

    @GetMapping
    public List<TeacherAssignment> getAll() { return assignRepo.findAll(); }

    @GetMapping("/course/{courseId}")
    public List<TeacherAssignment> getByCourse(@PathVariable @NonNull Long courseId) {
        return assignRepo.findByCourseId(courseId);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody @NonNull Map<String, Long> body) {
        Long teacherId = body.get("teacherId");
        Long subjectId = body.get("subjectId");
        Long courseId  = body.get("courseId");

        if (teacherId == null || subjectId == null || courseId == null)
            return ResponseEntity.badRequest().body(Map.of("error", "teacherId, subjectId and courseId are required"));

        if (assignRepo.existsByTeacherIdAndSubjectIdAndCourseId(teacherId, subjectId, courseId))
            return ResponseEntity.badRequest().body(Map.of("error", "This assignment already exists"));

        Teacher teacher = teacherRepo.findById(teacherId).orElse(null);
        Subject subject = subjectRepo.findById(subjectId).orElse(null);
        Course  course  = courseRepo.findById(courseId).orElse(null);

        if (teacher == null || subject == null || course == null)
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid teacher, subject or course ID"));

        TeacherAssignment a = new TeacherAssignment();
        a.setTeacher(teacher);
        a.setSubject(subject);
        a.setCourse(course);
        return ResponseEntity.ok(assignRepo.save(a));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable @NonNull Long id, @RequestBody @NonNull Map<String, Long> body) {
        Long teacherId = body.get("teacherId");
        Long subjectId = body.get("subjectId");
        Long courseId  = body.get("courseId");

        if (teacherId == null || subjectId == null || courseId == null)
            return ResponseEntity.badRequest().body(Map.of("error", "teacherId, subjectId and courseId are required"));

        return assignRepo.findById(id).map(existing -> {
            Teacher teacher = teacherRepo.findById(teacherId).orElse(null);
            Subject subject = subjectRepo.findById(subjectId).orElse(null);
            Course  course  = courseRepo.findById(courseId).orElse(null);
            if (teacher == null || subject == null || course == null)
                return ResponseEntity.badRequest().<Object>body(Map.of("error", "Invalid teacher, subject or course ID"));
            existing.setTeacher(teacher);
            existing.setSubject(subject);
            existing.setCourse(course);
            return ResponseEntity.ok(assignRepo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable @NonNull Long id) { assignRepo.deleteById(id); }
}
