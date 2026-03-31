package com.timetable.repository;

import com.timetable.model.Course;
import com.timetable.model.Timetable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

public interface TimetableRepository extends JpaRepository<Timetable, Long> {
    @Transactional
    void deleteByCourse(Course course);
    @Transactional
    void deleteByTimeSlotId(Long timeSlotId);
    List<Timetable> findByTeacherEmailIgnoreCase(String email);
    List<Timetable> findByCourseId(Long courseId);
}
