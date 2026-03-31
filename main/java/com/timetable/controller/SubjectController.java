package com.timetable.controller;

import com.timetable.model.Subject;
import com.timetable.repository.SubjectRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subjects")
public class SubjectController {

    @Autowired
    private SubjectRepository repo;

    @GetMapping
    public List<Subject> getAll() { return repo.findAll(); }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody @NonNull Subject subject) {
        if (repo.existsByCode(subject.getCode())) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "A subject with code '" + subject.getCode() + "' already exists"));
        }
        return ResponseEntity.ok(repo.save(subject));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable @NonNull Long id, @RequestBody @NonNull Subject subject) {
        return repo.findById(id).map(existing -> {
            existing.setName(subject.getName());
            existing.setCode(subject.getCode());
            existing.setWeeklyLectures(subject.getWeeklyLectures());
            existing.setType(subject.getType());
            return ResponseEntity.ok(repo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable @NonNull Long id) { repo.deleteById(id); }
}
