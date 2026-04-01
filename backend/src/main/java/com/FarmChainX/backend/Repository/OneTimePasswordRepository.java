package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.OneTimePassword;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface OneTimePasswordRepository extends JpaRepository<OneTimePassword, Long> {
    Optional<OneTimePassword> findFirstByUserIdAndStatusOrderByExpiryTimeDesc(String userId, String status);

    List<OneTimePassword> findAllByUserIdAndStatus(String userId, String status);
}
