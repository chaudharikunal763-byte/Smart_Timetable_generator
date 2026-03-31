package com.timetable.controller;

import com.timetable.model.*;
import com.timetable.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/timetables")
public class TimetableController {

    @Autowired private TimetableRepository timetableRepo;
    @Autowired private CourseRepository courseRepo;
    @Autowired private TeacherRepository teacherRepo;
    @Autowired private SubjectRepository subjectRepo;
    @Autowired private TimeSlotRepository slotRepo;
    @Autowired private TeacherAssignmentRepository teacherAssignmentRepo;
    @Autowired private UserRepository userRepo;

    @GetMapping
    public List<Timetable> getAll(Authentication authentication) {
        if (authentication == null) {
            return List.of();
        }

        return userRepo.findByUsername(authentication.getName())
            .map(user -> {
                if (user.getRole() == User.Role.ADMIN) {
                    return timetableRepo.findAll();
                }
                if (user.getRole() == User.Role.TEACHER) {
                    return timetableRepo.findByTeacherEmailIgnoreCase(user.getUsername());
                }
                if (user.getRole() == User.Role.STUDENT) {
                    return user.getCourse() == null
                        ? java.util.Collections.<Timetable>emptyList()
                        : timetableRepo.findByCourseId(user.getCourse().getId());
                }
                return java.util.Collections.<Timetable>emptyList();
            })
            .orElse(java.util.Collections.<Timetable>emptyList());
    }

    @PostMapping
    public Timetable create(@RequestBody @NonNull Timetable t) { return timetableRepo.save(t); }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable @NonNull Long id, @RequestBody @NonNull Timetable t) {
        return timetableRepo.findById(id).map(existing -> {
            existing.setCourse(t.getCourse());
            existing.setSubject(t.getSubject());
            existing.setTeacher(t.getTeacher());
            existing.setTimeSlot(t.getTimeSlot());
            return ResponseEntity.ok(timetableRepo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable @NonNull Long id) { timetableRepo.deleteById(id); }

    @GetMapping("/stats")
    public Map<String, Long> stats() {
        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("teachers", teacherRepo.count());
        stats.put("subjects", subjectRepo.count());
        stats.put("courses", courseRepo.count());
        stats.put("timetables", timetableRepo.count());
        return stats;
    }

    @PostMapping("/generate")
    public List<Timetable> generate() {
        timetableRepo.deleteAll();
        return generateForCourses(courseRepo.findAll());
    }

    @PostMapping("/generate/{courseId}")
    public List<Timetable> generateForCourse(@PathVariable @NonNull Long courseId) {
        Course course = courseRepo.findById(courseId).orElseThrow();
        // Delete only this course's existing timetable entries
        timetableRepo.deleteByCourse(course);
        return generateForCourses(List.of(course));
    }

    private static class Lecture {
        Subject subject;
        Teacher teacher;
        Lecture(Subject s, Teacher t) { this.subject = s; this.teacher = t; }
    }

    private List<Timetable> generateForCourses(List<Course> courses) {
        List<TeacherAssignment> allAssignments = teacherAssignmentRepo.findAll();
        List<Timetable> result = new ArrayList<>();

        // Group ALL slots by period key for the grid rows (including BREAK for proper time ordering)
        List<TimeSlot> allSlots = slotRepo.findAll().stream()
            .sorted(Comparator.comparing(TimeSlot::getStartTime))
            .collect(Collectors.toList());

        Map<String, List<TimeSlot>> slotsByPeriod = new LinkedHashMap<>();
        for (TimeSlot s : allSlots) {
            String key = s.getStartTime() + "-" + s.getEndTime();
            slotsByPeriod.computeIfAbsent(key, k -> new ArrayList<>()).add(s);
        }
        List<String> periodKeys = new ArrayList<>(slotsByPeriod.keySet());

        for (Course course : courses) {
            // Build lecture queue: one entry per required lecture
            List<Lecture> lectureQueue = new ArrayList<>();
            for (Subject subject : course.getSubjects()) {
                Teacher teacher = allAssignments.stream()
                    .filter(a -> a.getCourse().getId().equals(course.getId())
                              && a.getSubject().getId().equals(subject.getId()))
                    .map(TeacherAssignment::getTeacher)
                    .findFirst().orElse(null);
                for (int i = 0; i < subject.getWeeklyLectures(); i++)
                    lectureQueue.add(new Lecture(subject, teacher));
            }
            Collections.shuffle(lectureQueue);

            // slot grid: periodKey -> day -> TimeSlot (LECTURE only for assignment)
            Map<String, Map<String, TimeSlot>> slotGrid = new LinkedHashMap<>();
            for (String pk : periodKeys) {
                Map<String, TimeSlot> dayMap = new LinkedHashMap<>();
                for (TimeSlot s : slotsByPeriod.get(pk)) {
                    if (s.getType() == TimeSlot.SlotType.LECTURE) dayMap.put(s.getDay(), s);
                }
                if (!dayMap.isEmpty()) slotGrid.put(pk, dayMap);
            }

            Set<Long> usedSlotIds = new HashSet<>();
            Map<String, Set<Long>> subjectsPerDay = new HashMap<>();

            List<Lecture> unplaced = new ArrayList<>(lectureQueue);

            // Up to 10 shuffle-retry passes
            for (int pass = 0; pass < 10 && !unplaced.isEmpty(); pass++) {
                List<Lecture> stillUnplaced = new ArrayList<>();
                List<String> shuffledPeriods = new ArrayList<>(periodKeys);
                Collections.shuffle(shuffledPeriods);

                for (Lecture lecture : unplaced) {
                    boolean placed = false;
                    for (String pk : shuffledPeriods) {
                        Map<String, TimeSlot> dayMap = slotGrid.get(pk);
                        if (dayMap == null || dayMap.isEmpty()) continue;
                        List<String> shuffledDays = new ArrayList<>(dayMap.keySet());
                        Collections.shuffle(shuffledDays);
                        for (String day : shuffledDays) {
                            TimeSlot slot = slotGrid.get(pk).get(day);
                            if (usedSlotIds.contains(slot.getId())) continue;
                            Set<Long> daySubjects = subjectsPerDay.computeIfAbsent(day, k -> new HashSet<>());
                            if (daySubjects.contains(lecture.subject.getId())) continue;
                            usedSlotIds.add(slot.getId());
                            daySubjects.add(lecture.subject.getId());
                            Timetable t = new Timetable();
                            t.setCourse(course); t.setSubject(lecture.subject);
                            t.setTimeSlot(slot); t.setTeacher(lecture.teacher);
                            result.add(timetableRepo.save(t));
                            placed = true;
                            break;
                        }
                        if (placed) break;
                    }
                    if (!placed) stillUnplaced.add(lecture);
                }
                unplaced = stillUnplaced;
                Collections.shuffle(unplaced);
            }

            // Fallback: place remaining ignoring day-uniqueness
            for (Lecture lecture : unplaced) {
                for (String pk : periodKeys) {
                    Map<String, TimeSlot> dayMap = slotGrid.get(pk);
                    if (dayMap == null) continue;
                    for (TimeSlot slot : dayMap.values()) {
                        if (usedSlotIds.contains(slot.getId())) continue;
                        usedSlotIds.add(slot.getId());
                        Timetable t = new Timetable();
                        t.setCourse(course); t.setSubject(lecture.subject);
                        t.setTimeSlot(slot); t.setTeacher(lecture.teacher);
                        result.add(timetableRepo.save(t));
                        break;
                    }
                }
            }
        }
        return result;
    }
}
