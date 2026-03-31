package com.timetable.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class RootController {
    @GetMapping("/")
    public String root() {
        return "redirect:/login";
    }

    @GetMapping("/login")
    public String login() {
        return "forward:/login.html";
    }

    @GetMapping("/register")
    public String register() {
        return "forward:/register.html";
    }

    @GetMapping({
        "/app",
        "/dashboard",
        "/teachers",
        "/subjects",
        "/courses",
        "/timeslots",
        "/assign",
        "/generate",
        "/users",
        "/timetables"
    })
    public String app() {
        return "forward:/index.html";
    }
}
