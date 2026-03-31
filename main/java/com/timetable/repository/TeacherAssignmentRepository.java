package com.timetable.repository;

import com.timetable.model.TeacherAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TeacherAssignmentRepository extends JpaRepository<TeacherAssignment, Long> {
    List<TeacherAssignment> findByCourseId(Long courseId);
    boolean existsByTeacherIdAndSubjectIdAndCourseId(Long teacherId, Long subjectId, Long courseId);
    void deleteByCourseId(Long courseId);
}
