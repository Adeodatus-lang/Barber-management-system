package au.ca.ac.rw.controller;

import au.ca.ac.rw.dto.SectorDTO;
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
@RequestMapping("/api/sectors")
public class SectorController {
    @Autowired
    private LocationRepository locationRepository;
    @Autowired
    private LocationMapperService mapperService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllSectors(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir) {
    Page<Location> sectorPage = locationRepository.findByType(LocationType.SECTOR,
        PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

    List<SectorDTO> sectorDTOs = sectorPage.getContent().stream()
        .map(mapperService::mapToSectorDTO)
        .collect(Collectors.toList());

    return ResponseEntity.ok(Map.of(
        "content", sectorDTOs,
        "currentPage", sectorPage.getNumber(),
        "totalItems", sectorPage.getTotalElements(),
        "totalPages", sectorPage.getTotalPages()
    ));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<SectorDTO> createSector(@RequestBody LocationRequest request) {
        if (request.getParentId() == null) {
            return ResponseEntity.badRequest().build();
        }
        Location parent = locationRepository.findById(request.getParentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent location not found with id: " + request.getParentId()));
        if (parent.getType() != LocationType.DISTRICT) {
            throw new IllegalStateException("Sector must have a District as parent");
        }
        Location location = new Location();
        location.setType(LocationType.SECTOR);
        location.setName(request.getName());
        location.setCode(request.getCode());
        location.setParent(parent);

        Location saved = locationRepository.save(location);
        SectorDTO sectorDTO = mapperService.mapToSectorDTO(saved);
        return ResponseEntity.ok(sectorDTO);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<SectorDTO> getSectorById(@PathVariable Long id) {
        Location sector = locationRepository.findByIdWithChildren(id).orElse(null);
        if (sector == null || sector.getType() != LocationType.SECTOR) {
            return ResponseEntity.notFound().build();
        }
        SectorDTO sectorDTO = mapperService.mapToSectorDTO(sector);
        return ResponseEntity.ok(sectorDTO);
    }

    @GetMapping("/district/{districtId}")
    public ResponseEntity<?> getSectorsByDistrict(@PathVariable Long districtId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir) {
    Page<Location> sectorPage = locationRepository.findByTypeAndParent_Id(
        LocationType.SECTOR, districtId,
        PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

    List<SectorDTO> sectorDTOs = sectorPage.getContent().stream()
        .map(mapperService::mapToSectorDTO)
        .collect(Collectors.toList());

    return ResponseEntity.ok(Map.of(
        "content", sectorDTOs,
        "currentPage", sectorPage.getNumber(),
        "totalItems", sectorPage.getTotalElements(),
        "totalPages", sectorPage.getTotalPages()
    ));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<SectorDTO> updateSector(@PathVariable Long id,
            @RequestBody LocationRequest locationDetails) {
        Location sector = locationRepository.findById(id).orElse(null);
        if (sector == null || sector.getType() != LocationType.SECTOR) {
            return ResponseEntity.notFound().build();
        }
        sector.setName(locationDetails.getName());
        sector.setCode(locationDetails.getCode());
        // Optionally update parent: load and validate if provided
        if (locationDetails.getParentId() != null) {
            Location newParent = locationRepository.findById(locationDetails.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Parent location not found with id: " + locationDetails.getParentId()));
            if (newParent.getType() != LocationType.DISTRICT) {
                throw new IllegalStateException("Sector must have a District as parent");
            }
            sector.setParent(newParent);
        }
        Location updated = locationRepository.save(sector);
        SectorDTO sectorDTO = mapperService.mapToSectorDTO(updated);
        return ResponseEntity.ok(sectorDTO);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteSector(@PathVariable Long id) {
        Location sector = locationRepository.findById(id).orElse(null);
        if (sector == null || sector.getType() != LocationType.SECTOR) {
            return ResponseEntity.notFound().build();
        }
        locationRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
