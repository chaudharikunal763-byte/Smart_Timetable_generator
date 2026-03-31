package com.timetable.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired private JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Public: login and static frontend files
                .requestMatchers("/api/auth/login", "/api/auth/admin-exists", "/api/auth/register", "/api/auth/register-courses",
                    "/h2-console/**", "/error",
                    "/", "/login", "/register", "/app",
                    "/dashboard", "/teachers", "/subjects", "/courses", "/timeslots", "/assign", "/generate", "/users", "/timetables",
                    "/login.html", "/register.html", "/index.html", "/*.html", "/*.css", "/*.js", "/favicon.ico").permitAll()
                .requestMatchers("/api/auth/users/**").hasRole("ADMIN")
                .requestMatchers("/api/auth/transfer-admin").hasRole("ADMIN")
                .requestMatchers("/api/auth/verify").authenticated()
                // Admin only - must be listed BEFORE broader patterns
                .requestMatchers("/api/timetables/generate").hasRole("ADMIN")
                .requestMatchers("/api/timetables/stats").hasAnyRole("ADMIN", "TEACHER", "STUDENT")
                .requestMatchers("/api/timetables/**").hasAnyRole("ADMIN", "TEACHER", "STUDENT")
                .requestMatchers("/api/teachers/**").hasRole("ADMIN")
                .requestMatchers("/api/subjects/**").hasRole("ADMIN")
                .requestMatchers("/api/courses/**").hasRole("ADMIN")
                .requestMatchers("/api/assignments/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/timeslots/**").hasAnyRole("ADMIN", "TEACHER", "STUDENT")
                .requestMatchers("/api/timeslots/auto-generate").hasRole("ADMIN")
                .requestMatchers("/api/timeslots/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, e) -> {
                    res.setContentType("application/json");
                    res.setStatus(HttpStatus.UNAUTHORIZED.value());
                    res.getWriter().write("{\"error\":\"Unauthorized\"}");
                })
                .accessDeniedHandler((req, res, e) -> {
                    res.setContentType("application/json");
                    res.setStatus(HttpStatus.FORBIDDEN.value());
                    res.getWriter().write("{\"error\":\"Forbidden\"}");
                })
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
