package com.timetable.repository;

import com.timetable.model.User;
import com.timetable.model.User.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByRole(Role role);
    java.util.List<User> findByRole(Role role);
}
