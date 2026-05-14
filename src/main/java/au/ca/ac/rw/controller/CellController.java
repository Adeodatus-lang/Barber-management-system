package au.ca.ac.rw.controller;

import au.ca.ac.rw.dto.CellDTO;
import au.ca.ac.rw.entity.Location;
import au.ca.ac.rw.entity.Location.LocationType;
import au.ca.ac.rw.repository.LocationRepository;
import au.ca.ac.rw.service.LocationMapperService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

@RestController
@RequestMapping("/api/cells")
public class CellController {
    @Autowired
    private LocationRepository locationRepository;
    @Autowired
    private LocationMapperService mapperService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllCells(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Page<Location> cellPage = locationRepository.findByType(LocationType.CELL,
                    PageRequest.of(page, size, Sort.by(sortDir.equalsIgnoreCase("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, sortBy)));

            List<CellDTO> cellDTOs = cellPage.getContent().stream()
                    .map(mapperService::mapToCellDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", cellDTOs,
                    "currentPage", cellPage.getNumber(),
                    "totalItems", cellPage.getTotalElements(),
                    "totalPages", cellPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving cells: " + e.getMessage());
        }
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createCell(
            @RequestBody au.ca.ac.rw.dto.LocationRequest request) {
        try {
            // Validate required fields
            if (request.getParentId() == null) {
                return ResponseEntity.badRequest()
                    .body("Parent ID is required");
            }
            if (request.getName() == null || request.getName().trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body("Name is required");
            }
            if (request.getCode() == null || request.getCode().trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body("Code is required");
            }

            // Validate parent existence and type
            Location parent = locationRepository.findById(request.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Parent location not found with id: " + request.getParentId()));
            
            if (parent.getType() != LocationType.SECTOR) {
                return ResponseEntity.badRequest()
                    .body("Cell must have a Sector as parent");
            }

            // Create and save the location
            Location location = new Location();
            location.setType(LocationType.CELL);
            location.setName(request.getName().trim());
            location.setCode(request.getCode().trim());
            location.setParent(parent);

            Location saved = locationRepository.save(location);
            CellDTO cellDTO = mapperService.mapToCellDTO(saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(cellDTO);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body("Invalid input: " + e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating cell: " + e.getMessage());
        }
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getCellById(@PathVariable Long id) {
        try {
            Location cell = locationRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Cell not found with id: " + id));
            
            if (cell.getType() != LocationType.CELL) {
                return ResponseEntity.badRequest()
                        .body("Location with id " + id + " is not a cell");
            }

            return ResponseEntity.ok(mapperService.mapToCellDTO(cell));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving cell: " + e.getMessage());
        }
    }

    @GetMapping("/sector/{sectorId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getCellsBySector(@PathVariable Long sectorId) {
        try {
            // Validate sector exists
            Location sector = locationRepository.findById(sectorId)
                    .orElseThrow(() -> new IllegalArgumentException("Sector not found with id: " + sectorId));
            
            if (sector.getType() != LocationType.SECTOR) {
                return ResponseEntity.badRequest()
                        .body("Location with id " + sectorId + " is not a sector");
            }

        Page<Location> cellPage = locationRepository.findByTypeAndParent_Id(LocationType.CELL, sectorId,
            PageRequest.of(0, 50, Sort.by(Sort.Direction.ASC, "id")));
        List<CellDTO> cellDTOs = cellPage.getContent().stream()
            .map(mapperService::mapToCellDTO)
            .collect(Collectors.toList());

        return ResponseEntity.ok(Map.of(
            "content", cellDTOs,
            "currentPage", cellPage.getNumber(),
            "totalItems", cellPage.getTotalElements(),
            "totalPages", cellPage.getTotalPages()
        ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving cells: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateCell(@PathVariable Long id,
            @RequestBody au.ca.ac.rw.dto.LocationRequest locationDetails) {
        try {
            // Validate cell exists
            Location cell = locationRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Cell not found with id: " + id));

            if (cell.getType() != LocationType.CELL) {
                return ResponseEntity.badRequest()
                        .body("Location with id " + id + " is not a cell");
            }

            // Validate input
            if (locationDetails.getName() == null || locationDetails.getName().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Name is required");
            }
            if (locationDetails.getCode() == null || locationDetails.getCode().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Code is required");
            }

            // Update basic fields
            cell.setName(locationDetails.getName().trim());
            cell.setCode(locationDetails.getCode().trim());

            // Optionally update parent
            if (locationDetails.getParentId() != null) {
                Location newParent = locationRepository.findById(locationDetails.getParentId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Parent location not found with id: " + locationDetails.getParentId()));
                
                if (newParent.getType() != LocationType.SECTOR) {
                    return ResponseEntity.badRequest()
                            .body("Cell must have a Sector as parent");
                }
                cell.setParent(newParent);
            }

            Location updated = locationRepository.save(cell);
            return ResponseEntity.ok(mapperService.mapToCellDTO(updated));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating cell: " + e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteCell(@PathVariable Long id) {
        try {
            Location cell = locationRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Cell not found with id: " + id));

            if (cell.getType() != LocationType.CELL) {
                return ResponseEntity.badRequest()
                        .body("Location with id " + id + " is not a cell");
            }

            locationRepository.delete(cell);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error deleting cell: " + e.getMessage());
        }
    }
}
