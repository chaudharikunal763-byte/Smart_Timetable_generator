package com.timetable.model;

import jakarta.persistence.*;

@Entity
@Table(name = "time_slots")
public class TimeSlot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "slot_day")
    private String day;

    @Column(name = "day_of_week", nullable = true)
    private String dayOfWeek;

    private int period;
    private String startTime;
    private String endTime;

    @Enumerated(EnumType.STRING)
    private SlotType type;

    public enum SlotType { LECTURE, BREAK }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getDay() { return day; }
    public void setDay(String day) { this.day = day; }

    public int getPeriod() { return period; }
    public void setPeriod(int period) { this.period = period; }

    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }

    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }

    public SlotType getType() { return type; }
    public void setType(SlotType type) { this.type = type; }
}
