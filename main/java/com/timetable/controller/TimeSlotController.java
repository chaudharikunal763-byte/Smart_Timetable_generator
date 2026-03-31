package com.timetable.controller;

import com.timetable.model.TimeSlot;
import com.timetable.model.TimeSlot.SlotType;
import com.timetable.repository.TimeSlotRepository;
import com.timetable.repository.TimetableRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/timeslots")
public class TimeSlotController {

    @Autowired
    private TimeSlotRepository repo;

    @Autowired
    private TimetableRepository timetableRepo;

    @GetMapping
    public List<TimeSlot> getAll() { return repo.findAll(); }

    @PostMapping
    public TimeSlot create(@RequestBody @NonNull TimeSlot slot) { return repo.save(slot); }

    @PutMapping("/{id}")
    public TimeSlot update(@PathVariable @NonNull Long id, @RequestBody @NonNull TimeSlot slot) {
        slot.setId(id);
        return repo.save(slot);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable @NonNull Long id) {
        timetableRepo.deleteByTimeSlotId(id);
        repo.deleteById(id);
    }

    @PostMapping("/auto-generate")
    public List<TimeSlot> autoGenerate() {
        timetableRepo.deleteAll();
        repo.deleteAll();
        String[] days = {"Monday", "Tuesday", "Wednesday", "Thursday", "Friday"};
        String[][] periods = {
            {"1", "09:00", "10:00"}, {"2", "10:00", "11:00"},
            {"B", "11:00", "11:15"},
            {"3", "11:15", "12:15"}, {"4", "12:15", "13:15"},
            {"L", "13:15", "14:00"},
            {"5", "14:00", "15:00"}, {"6", "15:00", "16:00"}
        };

        List<TimeSlot> slots = new ArrayList<>();
        for (String day : days) {
            int periodNum = 1;
            for (String[] p : periods) {
                TimeSlot slot = new TimeSlot();
                slot.setDay(day);
                slot.setStartTime(p[1]);
                slot.setEndTime(p[2]);
                boolean isBreak = p[0].equals("B") || p[0].equals("L");
                slot.setType(isBreak ? SlotType.BREAK : SlotType.LECTURE);
                slot.setPeriod(isBreak ? 0 : periodNum++);
                slots.add(repo.save(slot));
            }
        }
        return slots;
    }
}
