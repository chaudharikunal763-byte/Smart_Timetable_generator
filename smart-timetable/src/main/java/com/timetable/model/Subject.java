package com.timetable.model;

import jakarta.persistence.*;

@Entity
@Table(name = "subjects")
public class Subject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String code;

    private int weeklyLectures;

    @Enumerated(EnumType.STRING)
    private SubjectType type;

    public enum SubjectType { THEORY, PRACTICAL }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public int getWeeklyLectures() { return weeklyLectures; }
    public void setWeeklyLectures(int weeklyLectures) { this.weeklyLectures = weeklyLectures; }

    public SubjectType getType() { return type; }
    public void setType(SubjectType type) { this.type = type; }
}
