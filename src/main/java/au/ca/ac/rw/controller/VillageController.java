package au.ca.ac.rw.controller;

import au.ca.ac.rw.dto.VillageDTO;
import au.ca.ac.rw.entity.Location;
import au.ca.ac.rw.dto.LocationRequest;
import au.ca.ac.rw.entity.Location.LocationType;
import au.ca.ac.rw.repository.LocationRepository;
import au.ca.ac.rw.service.LocationMapperService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/villages")
public class VillageController {
    @Autowired
    private LocationRepository locationRepository;
    @Autowired
    private LocationMapperService mapperService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllVillages(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir) {
    Page<Location> villagePage = locationRepository.findByType(LocationType.VILLAGE,
        PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

    List<VillageDTO> villageDTOs = villagePage.getContent().stream()
        .map(mapperService::mapToVillageDTO)
        .collect(Collectors.toList());

    return ResponseEntity.ok(Map.of(
        "content", villageDTOs,
        "currentPage", villagePage.getNumber(),
        "totalItems", villagePage.getTotalElements(),
        "totalPages", villagePage.getTotalPages()
    ));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<VillageDTO> createVillage(@RequestBody LocationRequest request) {
        if (request.getParentId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Location parent = locationRepository.findById(request.getParentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent location not found with id: " + request.getParentId()));
        if (parent.getType() != LocationType.CELL) {
            throw new IllegalStateException("Village must have a Cell as parent");
        }
        Location location = new Location();
        location.setType(LocationType.VILLAGE);
        location.setName(request.getName());
        location.setCode(request.getCode());
        location.setParent(parent);

        Location saved = locationRepository.save(location);
        VillageDTO villageDTO = mapperService.mapToVillageDTO(saved);
        return ResponseEntity.ok(villageDTO);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<VillageDTO> getVillageById(@PathVariable Long id) {
        Location village = locationRepository.findByIdWithChildren(id).orElse(null);
        if (village == null || village.getType() != LocationType.VILLAGE) {
            return ResponseEntity.notFound().build();
        }
        VillageDTO villageDTO = mapperService.mapToVillageDTO(village);
        return ResponseEntity.ok(villageDTO);
    }

    @GetMapping("/cell/{cellId}")
    public ResponseEntity<?> getVillagesByCell(@PathVariable Long cellId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir) {
    Page<Location> villagePage = locationRepository.findByTypeAndParent_Id(
        LocationType.VILLAGE, cellId,
        PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

    List<VillageDTO> villageDTOs = villagePage.getContent().stream()
        .map(mapperService::mapToVillageDTO)
        .collect(Collectors.toList());

    return ResponseEntity.ok(Map.of(
        "content", villageDTOs,
        "currentPage", villagePage.getNumber(),
        "totalItems", villagePage.getTotalElements(),
        "totalPages", villagePage.getTotalPages()
    ));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<VillageDTO> updateVillage(@PathVariable Long id,
            @RequestBody LocationRequest locationDetails) {
        Location village = locationRepository.findById(id).orElse(null);
        if (village == null || village.getType() != LocationType.VILLAGE) {
            return ResponseEntity.notFound().build();
        }
        village.setName(locationDetails.getName());
        village.setCode(locationDetails.getCode());
        // Optionally update parent: load and validate if provided
        if (locationDetails.getParentId() != null) {
            Location newParent = locationRepository.findById(locationDetails.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Parent location not found with id: " + locationDetails.getParentId()));
            if (newParent.getType() != LocationType.CELL) {
                throw new IllegalStateException("Village must have a Cell as parent");
            }
            village.setParent(newParent);
        }
        Location updated = locationRepository.save(village);
        VillageDTO villageDTO = mapperService.mapToVillageDTO(updated);
        return ResponseEntity.ok(villageDTO);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteVillage(@PathVariable Long id) {
        Location village = locationRepository.findById(id).orElse(null);
        if (village == null || village.getType() != LocationType.VILLAGE) {
            return ResponseEntity.notFound().build();
        }
        locationRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
