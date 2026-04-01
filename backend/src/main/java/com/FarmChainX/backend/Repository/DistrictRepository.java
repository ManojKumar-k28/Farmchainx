package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.District;
import com.FarmChainX.backend.Model.State;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DistrictRepository extends JpaRepository<District, Long> {
    List<District> findByState(State state);

    List<District> findByStateName(String stateName);
}
