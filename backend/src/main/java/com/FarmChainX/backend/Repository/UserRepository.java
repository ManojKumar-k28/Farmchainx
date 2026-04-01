package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserRepository extends JpaRepository<User, String> {

    java.util.Optional<User> findFirstByEmail(String email);

    java.util.Optional<User> findFirstByPhone(String phone);

    long countByRole(String role);

    List<User> findByRole(String role);

    User findByVerificationToken(String token);

    User findByResetToken(String token);
}