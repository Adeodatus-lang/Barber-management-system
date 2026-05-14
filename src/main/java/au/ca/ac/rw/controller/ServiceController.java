package au.ca.ac.rw.controller;

import au.ca.ac.rw.entity.Service;
import au.ca.ac.rw.repository.ServiceRepository;
import au.ca.ac.rw.dto.ServiceSummaryDTO;
import au.ca.ac.rw.dto.ServiceRequest;
import au.ca.ac.rw.dto.ServiceResponseDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "*")
public class ServiceController {

    @Autowired
    private ServiceRepository serviceRepository;

    /**
     * List all services with optional filtering and pagination
     * @param active Filter for active services only (optional)
     * @param page Page number (0-based)
     * @param size Page size
     * @param sortBy Field to sort by
     * @param sortDir Sort direction (asc/desc)
     * @return Paginated list of services
     */
    @GetMapping
    public ResponseEntity<?> listServices(
            @RequestParam(value = "active", required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ? 
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);
            
            Page<Service> servicePage;
            if (active != null && active) {
                servicePage = serviceRepository.findByIsActiveTrue(pageable);
            } else {
                servicePage = serviceRepository.findAll(pageable);
            }

            List<ServiceResponseDTO> serviceDTOs = servicePage.getContent().stream()
                    .map(s -> new ServiceResponseDTO(
                            s.getId(), s.getName(), s.getDescription(),
                            s.getPrice(), s.getDurationMinutes(), s.getIsActive()))
                    .collect(Collectors.toList());

            return ResponseEntity.ok()
                    .body(Map.of(
                        "content", serviceDTOs,
                        "currentPage", servicePage.getNumber(),
                        "totalItems", servicePage.getTotalElements(),
                        "totalPages", servicePage.getTotalPages()
                    ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving services: " + e.getMessage());
        }
    }

    /**
     * Get a service by its ID
     * @param id Service ID
     * @return Service details or error message
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getService(@PathVariable Long id) {
        try {
            if (id == null) {
                return ResponseEntity.badRequest().body("Service ID is required");
            }
            
            Service service = serviceRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Service not found with id: " + id));
            
            ServiceResponseDTO resp = new ServiceResponseDTO(
                service.getId(), 
                service.getName(), 
                service.getDescription(),
                service.getPrice(), 
                service.getDurationMinutes(), 
                service.getIsActive()
            );
            return ResponseEntity.ok(resp);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving service: " + e.getMessage());
        }
    }

    /**
     * Create a new service
     * @param req Service creation request containing name, description, price, and duration
     * @return Created service details or error message
     */
    @PostMapping
    public ResponseEntity<?> createService(@RequestBody ServiceRequest req) {
        try {
            // Validate required fields
            if (req.getName() == null || req.getName().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Name is required");
            }
            if (req.getPrice() == null) {
                return ResponseEntity.badRequest().body("Price is required");
            }
            if (req.getDurationMinutes() == null) {
                return ResponseEntity.badRequest().body("Duration is required");
            }

            // Validate field values
            if (req.getPrice() < 0) {
                return ResponseEntity.badRequest().body("Price must be greater than or equal to 0");
            }
            if (req.getDurationMinutes() <= 0) {
                return ResponseEntity.badRequest().body("Duration must be greater than 0 minutes");
            }

            // Create and save service
            Service service = new Service();
            service.setName(req.getName().trim());
            service.setDescription(req.getDescription() != null ? req.getDescription().trim() : null);
            service.setPrice(req.getPrice());
            service.setDurationMinutes(req.getDurationMinutes());
            service.setIsActive(true); // New services are active by default

            Service saved = serviceRepository.save(service);
            ServiceResponseDTO resp = new ServiceResponseDTO(
                saved.getId(), 
                saved.getName(), 
                saved.getDescription(),
                saved.getPrice(), 
                saved.getDurationMinutes(), 
                saved.getIsActive()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(resp);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating service: " + e.getMessage());
        }
    }

    /**
     * Update an existing service
     * @param id Service ID to update
     * @param req Service update request containing the fields to update
     * @return Updated service details or error message
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateService(@PathVariable Long id, @RequestBody ServiceRequest req) {
        try {
            if (id == null) {
                return ResponseEntity.badRequest().body("Service ID is required");
            }
            
            // Check if service exists
            Service service = serviceRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Service not found with id: " + id));

            // Validate inputs
            if (req.getName() != null) {
                if (req.getName().trim().isEmpty()) {
                    return ResponseEntity.badRequest().body("Name cannot be empty");
                }
                service.setName(req.getName().trim());
            }
            
            if (req.getDescription() != null) {
                service.setDescription(req.getDescription().trim());
            }
            if (req.getPrice() != null) {
                if (req.getPrice() < 0) {
                    return ResponseEntity.badRequest()
                            .body("Price must be greater than or equal to 0");
                }
                service.setPrice(req.getPrice());
            }
            
            if (req.getDurationMinutes() != null) {
                if (req.getDurationMinutes() <= 0) {
                    return ResponseEntity.badRequest()
                            .body("Duration must be greater than 0 minutes");
                }
                service.setDurationMinutes(req.getDurationMinutes());
            }
            
            if (req.getIsActive() != null) {
                service.setIsActive(req.getIsActive());
            }

            Service saved = serviceRepository.save(service);
            ServiceResponseDTO resp = new ServiceResponseDTO(
                saved.getId(), 
                saved.getName(), 
                saved.getDescription(),
                saved.getPrice(), 
                saved.getDurationMinutes(), 
                saved.getIsActive()
            );
            return ResponseEntity.ok(resp);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating service: " + e.getMessage());
        }
    }

    /**
     * Soft-delete a service by setting isActive to false
     * @param id Service ID to deactivate
     * @return No content on success, or error message on failure
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteService(@PathVariable Long id) {
        try {
            if (id == null) {
                return ResponseEntity.badRequest().body("Service ID is required");
            }
            Service service = serviceRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Service not found with id: " + id));
            
            service.setIsActive(false);
            serviceRepository.save(service);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error deactivating service: " + e.getMessage());
        }
    }

}
