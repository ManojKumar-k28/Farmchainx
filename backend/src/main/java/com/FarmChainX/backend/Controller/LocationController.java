package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.District;
import com.FarmChainX.backend.Model.State;
import com.FarmChainX.backend.Repository.DistrictRepository;
import com.FarmChainX.backend.Repository.StateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public/locations")
@RequiredArgsConstructor
public class LocationController {

    private final StateRepository stateRepository;
    private final DistrictRepository districtRepository;

    @GetMapping("/states")
    public ResponseEntity<ApiResponse<List<State>>> getAllStates() {
        return ResponseEntity.ok(ApiResponse.success("States fetched successfully", stateRepository.findAll()));
    }

    @GetMapping("/states/{stateName}/districts")
    public ResponseEntity<ApiResponse<List<District>>> getDistrictsByState(@PathVariable String stateName) {
        return ResponseEntity.ok(
                ApiResponse.success("Districts fetched successfully", districtRepository.findByStateName(stateName)));
    }
}
