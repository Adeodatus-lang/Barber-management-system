package au.ca.ac.rw.controller;

import au.ca.ac.rw.dto.DistrictDTO;
import au.ca.ac.rw.entity.Location;
import au.ca.ac.rw.dto.LocationRequest;
import au.ca.ac.rw.entity.Location.LocationType;
import au.ca.ac.rw.repository.LocationRepository;
import au.ca.ac.rw.service.LocationMapperService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/districts")
public class DistrictController {
    @Autowired
    private LocationRepository locationRepository;
    @Autowired
    private LocationMapperService mapperService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllDistricts(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir) {
    Page<Location> districtPage = locationRepository.findByType(LocationType.DISTRICT,
        PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

    List<DistrictDTO> districtDTOs = districtPage.getContent().stream()
        .map(mapperService::mapToDistrictDTO)
        .collect(Collectors.toList());

    return ResponseEntity.ok(Map.of(
        "content", districtDTOs,
        "currentPage", districtPage.getNumber(),
        "totalItems", districtPage.getTotalElements(),
        "totalPages", districtPage.getTotalPages()
    ));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<DistrictDTO> createDistrict(@RequestBody LocationRequest request) {
        // Build and validate
        if (request.getParentId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Location parent = locationRepository.findById(request.getParentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent location not found with id: " + request.getParentId()));
        if (parent.getType() != LocationType.PROVINCE) {
            throw new IllegalStateException("District must have a Province as parent");
        }
        Location location = new Location();
        location.setType(LocationType.DISTRICT);
        location.setName(request.getName());
        location.setCode(request.getCode());
        location.setParent(parent);

        Location saved = locationRepository.save(location);
        DistrictDTO districtDTO = mapperService.mapToDistrictDTO(saved);
        return ResponseEntity.ok(districtDTO);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<DistrictDTO> getDistrictById(@PathVariable Long id) {
        Location district = locationRepository.findByIdWithChildren(id).orElse(null);
        if (district == null || district.getType() != LocationType.DISTRICT) {
            return ResponseEntity.notFound().build();
        }
        DistrictDTO districtDTO = mapperService.mapToDistrictDTO(district);
        return ResponseEntity.ok(districtDTO);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<DistrictDTO> updateDistrict(@PathVariable Long id,
            @RequestBody LocationRequest locationDetails) {
        Location district = locationRepository.findById(id).orElse(null);
        if (district == null || district.getType() != LocationType.DISTRICT) {
            return ResponseEntity.notFound().build();
        }
        district.setName(locationDetails.getName());
        district.setCode(locationDetails.getCode());
        // Optionally update parent: if provided, load and validate
        if (locationDetails.getParentId() != null) {
            Location newParent = locationRepository.findById(locationDetails.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Parent location not found with id: " + locationDetails.getParentId()));
            if (newParent.getType() != LocationType.PROVINCE) {
                throw new IllegalStateException("District must have a Province as parent");
            }
            district.setParent(newParent);
        }
        Location updated = locationRepository.save(district);
        DistrictDTO districtDTO = mapperService.mapToDistrictDTO(updated);
        return ResponseEntity.ok(districtDTO);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteDistrict(@PathVariable Long id) {
        Location district = locationRepository.findById(id).orElse(null);
        if (district == null || district.getType() != LocationType.DISTRICT) {
            return ResponseEntity.notFound().build();
        }
        locationRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
