package com.timetable.repository;

import com.timetable.model.Teacher;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeacherRepository extends JpaRepository<Teacher, Long> {
    boolean existsByEmail(String email);
    java.util.Optional<Teacher> findByEmail(String email);
}
