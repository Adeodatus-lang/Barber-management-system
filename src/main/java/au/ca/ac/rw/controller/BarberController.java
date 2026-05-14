package au.ca.ac.rw.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import au.ca.ac.rw.dto.BarberRequest;
import au.ca.ac.rw.dto.BarberResponseDTO;
import au.ca.ac.rw.dto.ServiceSummaryDTO;
import au.ca.ac.rw.entity.Barber;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.repository.BarberRepository;
import au.ca.ac.rw.repository.UserRepository;

import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/barbers")
@CrossOrigin(origins = "*")
public class BarberController {

    @Autowired
    private BarberRepository barberRepository;

    @Autowired
    private UserRepository userRepository;

    // POST - Create Barber Profile
    @PostMapping
    public ResponseEntity<?> createBarber(@RequestBody BarberRequest request) {
        try {
            // Validate user ID
            if (request.getUserId() == null) {
                return ResponseEntity.badRequest()
                    .body("User ID is required");
            }

            // Find the user
            Optional<User> user = userRepository.findById(request.getUserId());
            if (user.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found with ID: " + request.getUserId());
            }

            // Check if barber profile already exists for this user
            if (barberRepository.findByUserId(request.getUserId()).isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Barber profile already exists for user with ID: " + request.getUserId());
            }

            // Create barber profile
            Barber barber = new Barber();
            
            // Validate license number
            if (request.getLicenseNumber() == null || request.getLicenseNumber().trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body("License number is required");
            }
            barber.setLicenseNumber(request.getLicenseNumber());
            
            // Set specialization
            barber.setSpecialization(request.getSpecialization());
            
            // Validate years of experience
            Integer yearsOfExperience = request.getYearsOfExperience();
            if (yearsOfExperience != null && yearsOfExperience < 0) {
                return ResponseEntity.badRequest().build();
            }
            barber.setYearsOfExperience(yearsOfExperience);
            
            // Validate rating (should be between 0 and 5)
            Double rating = request.getRating();
            if (rating != null && (rating < 0 || rating > 5)) {
                return ResponseEntity.badRequest().build();
            }
            barber.setRating(rating);
            
            barber.setUser(user.get());

            Barber savedBarber = barberRepository.save(barber);
            Optional<Barber> fetched = barberRepository.findByIdWithServices(savedBarber.getId());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(convertToDTO(fetched.orElse(savedBarber)));
        } catch (Exception e) {
            // ...existing code...
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // GET - All Barbers with pagination
    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllBarbers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ?
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);

            // Step 1: paginate without fetch join (avoids HibernateException)
            Page<Barber> barberPage = barberRepository.findAllPaged(pageable);

            // Step 2: eagerly load users for current page's IDs
            List<Long> ids = barberPage.getContent().stream()
                    .map(Barber::getId)
                    .collect(Collectors.toList());

            List<Barber> barbersWithUser = ids.isEmpty()
                    ? java.util.Collections.emptyList()
                    : barberRepository.findAllWithUserByIds(ids);

            // Preserve original page order
            java.util.Map<Long, Barber> barberMap = barbersWithUser.stream()
                    .collect(Collectors.toMap(Barber::getId, b -> b));

            List<BarberResponseDTO> barberDTOs = ids.stream()
                    .map(id -> convertToDTO(barberMap.getOrDefault(id, null)))
                    .filter(dto -> dto != null)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", barberDTOs,
                    "currentPage", barberPage.getNumber(),
                    "totalItems", barberPage.getTotalElements(),
                    "totalPages", barberPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving barbers: " + e.getMessage());
        }
    }

    
    // GET - Barber by ID
    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getBarberById(@PathVariable Long id) {
        try {
            Optional<Barber> barber = barberRepository.findByIdWithServices(id);
            if (barber.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Barber not found with ID: " + id);
            }
            return ResponseEntity.ok(convertToDTO(barber.get()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving barber: " + e.getMessage());
        }
    }

    // GET - Available Barbers
    @GetMapping("/available")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAvailableBarbers() {
        try {
            List<Barber> availableBarbers = barberRepository.findAvailableWithServices();
            List<BarberResponseDTO> barberDTOs = availableBarbers.stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(barberDTOs);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving available barbers: " + e.getMessage());
        }
    }

    // PUT - Update Barber
    @PutMapping("/{id}")
    public ResponseEntity<?> updateBarber(@PathVariable Long id,
            @RequestBody BarberRequest request) {
        try {
            Optional<Barber> existingBarber = barberRepository.findById(id);
            if (existingBarber.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Barber not found with ID: " + id);
            }

            Barber barber = existingBarber.get();
            
            // Validate and update license number if provided
            if (request.getLicenseNumber() != null) {
                if (request.getLicenseNumber().trim().isEmpty()) {
                    return ResponseEntity.badRequest()
                        .body("License number cannot be empty");
                }
                barber.setLicenseNumber(request.getLicenseNumber());
            }
            
            // Update specialization if provided
            if (request.getSpecialization() != null) {
                barber.setSpecialization(request.getSpecialization());
            }
            
            // Validate and update years of experience if provided
            Integer yearsOfExperience = request.getYearsOfExperience();
            if (yearsOfExperience != null) {
                if (yearsOfExperience < 0) {
                    return ResponseEntity.badRequest()
                        .body("Years of experience cannot be negative");
                }
                barber.setYearsOfExperience(yearsOfExperience);
            }
            barber.setRating(request.getRating());
            // Remove the problematic line - barber.setAvailable() doesn't exist

            Barber updatedBarber = barberRepository.save(barber);
            Optional<Barber> fetched = barberRepository.findByIdWithServices(updatedBarber.getId());
            return ResponseEntity.ok(convertToDTO(fetched.orElse(updatedBarber)));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // DELETE - Delete Barber
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBarber(@PathVariable Long id) {
        try {
            if (!barberRepository.existsById(id)) {
                return ResponseEntity.notFound().build();
            }
            barberRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // Helper to map Barber -> BarberResponseDTO, including service summaries
    private BarberResponseDTO convertToDTO(Barber b) {
        if (b == null)
            return null;
        Long userId = b.getUser() != null ? b.getUser().getId() : null;
        String userEmail = b.getUser() != null ? b.getUser().getEmail() : null;
        String userFullName = b.getUser() != null ? b.getUser().getFullName() : null;
        java.util.List<ServiceSummaryDTO> services = java.util.Collections.emptyList();
        try {
            if (b.getServices() != null) {
                services = b.getServices().stream()
                        .map(s -> new ServiceSummaryDTO(s.getId(), s.getName()))
                        .collect(Collectors.toList());
            }
        } catch (Exception e) {
            // Services not loaded (lazy) — return empty list rather than failing
            services = java.util.Collections.emptyList();
        }
        return new BarberResponseDTO(b.getId(), b.getSpecialization(), b.getRating(),
                b.getYearsOfExperience(), b.getIsAvailable(), b.getLicenseNumber(), userId,
                userEmail, userFullName, services);
    }

    // Request DTO is now a top-level class: au.ca.ac.rw.dto.BarberRequest
}
