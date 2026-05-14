package au.ca.ac.rw.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import au.ca.ac.rw.config.JwtUtil;
import au.ca.ac.rw.dto.UserRequest;
import au.ca.ac.rw.dto.UserResponseDTO;
import au.ca.ac.rw.entity.Location;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.enums.UserRole;
import au.ca.ac.rw.repository.LocationRepository;
import au.ca.ac.rw.repository.UserRepository;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private JwtUtil jwtUtil;

    // GET - Current user from JWT token (avoids email-in-URL issues)
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(jakarta.servlet.http.HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("No token provided");
            }
            String token = authHeader.substring(7);
            
            // Use JwtUtil to properly decode the token
            String email = jwtUtil.getEmailFromToken(token);
            if (email == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid token");
            }
            
            java.util.Optional<User> userOpt = userRepository.findByEmailWithVillage(email);
            if (userOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
            return ResponseEntity.ok(new UserResponseDTO(userOpt.get()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error: " + e.getMessage());
        }
    }

    // POST - Create User
    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody UserRequest userReq) {
        try {
            User user = new User();
            if (userReq.getEmail() != null)
                user.setEmail(userReq.getEmail());
            if (userReq.getPassword() != null)
                user.setPassword(userReq.getPassword());
            if (userReq.getFullName() != null)
                user.setFullName(userReq.getFullName());
            if (userReq.getPhoneNumber() != null)
                user.setPhoneNumber(userReq.getPhoneNumber());
            if (userReq.getRole() != null) {
                try {
                    user.setRole(UserRole.valueOf(userReq.getRole().toUpperCase()));
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body("Invalid role: " + userReq.getRole());
                }
            }

            // Validate and set village if provided
            if (userReq.getVillageId() != null) {
                Optional<Location> locationOpt =
                        locationRepository.findById(userReq.getVillageId());
                if (locationOpt.isEmpty()) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body("Village location not found with id: " + userReq.getVillageId());
                }
                Location location = locationOpt.get();
                if (location.getType() != Location.LocationType.VILLAGE) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body("Location is not a village (type: " + location.getType() + ")");
                }
                user.setVillage(location);
            }

            User savedUser = userRepository.save(user);
            // Fetch with village to ensure DTO mapping has location loaded
            java.util.Optional<au.ca.ac.rw.entity.User> fetched =
                    userRepository.findByIdWithVillageOptional(savedUser.getId());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new UserResponseDTO(fetched.orElse(savedUser)));
        } catch (Exception e) {
            System.out.println("=== ERROR CREATING USER ===");
            // ...existing code...
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error creating user: " + e.getMessage());
        }
    }

    // GET - All Users with optional pagination
    @GetMapping
    public ResponseEntity<?> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ?
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);

            Page<au.ca.ac.rw.entity.User> userPage = userRepository.findAllWithVillage(pageable);
            List<UserResponseDTO> responseDTOs =
                    userPage.getContent().stream().map(UserResponseDTO::new).collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", responseDTOs,
                    "currentPage", userPage.getNumber(),
                    "totalItems", userPage.getTotalElements(),
                    "totalPages", userPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving users: " + e.getMessage());
        }
    }

    // GET - User by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(@PathVariable Long id) {
        try {
            java.util.Optional<au.ca.ac.rw.entity.User> user =
                    userRepository.findByIdWithVillageOptional(id);
            if (user.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("User not found with id: " + id);
            }
            UserResponseDTO responseDTO = new UserResponseDTO(user.get());
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error retrieving user: " + e.getMessage());
        }
    }

    // GET - User by Email
    @GetMapping("/email/{email}")
    public ResponseEntity<?> getUserByEmail(@PathVariable String email) {
        try {
            java.util.Optional<au.ca.ac.rw.entity.User> user =
                    userRepository.findByEmailWithVillage(email);
            if (user.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("User not found with email: " + email);
            }
            UserResponseDTO responseDTO = new UserResponseDTO(user.get());
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error retrieving user: " + e.getMessage());
        }
    }

    // GET - Users by Role with optional pagination
    @GetMapping("/role/{role}")
    public ResponseEntity<?> getUsersByRole(@PathVariable String role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ?
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);

            Page<au.ca.ac.rw.entity.User> userPage = userRepository.findByRoleWithVillage(role, pageable);
            List<UserResponseDTO> responseDTOs =
                    userPage.getContent().stream().map(UserResponseDTO::new).collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", responseDTOs,
                    "currentPage", userPage.getNumber(),
                    "totalItems", userPage.getTotalElements(),
                    "totalPages", userPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error retrieving users: " + e.getMessage());
        }
    }

    // PUT - Update User
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id,
            @RequestBody UserRequest userDetails) {
        try {
            Optional<User> optionalUser = userRepository.findById(id);
            if (optionalUser.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("User not found with id: " + id);
            }

            User user = optionalUser.get();

            // Update basic fields if provided
            if (userDetails.getEmail() != null)
                user.setEmail(userDetails.getEmail());
            if (userDetails.getPassword() != null)
                user.setPassword(userDetails.getPassword());
            if (userDetails.getFullName() != null)
                user.setFullName(userDetails.getFullName());
            if (userDetails.getPhoneNumber() != null)
                user.setPhoneNumber(userDetails.getPhoneNumber());
            if (userDetails.getRole() != null) {
                try {
                    user.setRole(UserRole.valueOf(userDetails.getRole().toUpperCase()));
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body("Invalid role: " + userDetails.getRole());
                }
            }

            // Handle village update if provided
            if (userDetails.getVillageId() != null) {
                Optional<Location> locationOpt =
                        locationRepository.findById(userDetails.getVillageId());
                if (locationOpt.isEmpty()) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                            "Village location not found with id: " + userDetails.getVillageId());
                }
                Location location = locationOpt.get();
                if (location.getType() != Location.LocationType.VILLAGE) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body("Location is not a village (type: " + location.getType() + ")");
                }
                user.setVillage(location);
            }

            User updatedUser = userRepository.save(user);
            java.util.Optional<au.ca.ac.rw.entity.User> fetched =
                    userRepository.findByIdWithVillageOptional(updatedUser.getId());
            return ResponseEntity.ok(new UserResponseDTO(fetched.orElse(updatedUser)));
        } catch (Exception e) {
            System.out.println("=== ERROR UPDATING USER ===");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error updating user: " + e.getMessage());
        }
    }

    // PUT - Assign Village to User
    @PutMapping("/{userId}/village/{villageId}")
    public ResponseEntity<?> assignVillageToUser(@PathVariable Long userId,
            @PathVariable Long villageId) {
        try {
            // Fetch user and ensure exists
            Optional<User> userOptional = userRepository.findById(userId);
            if (userOptional.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("User not found with id: " + userId);
            }

            // Find and validate Location is a VILLAGE
            Optional<Location> locationOptional = locationRepository.findById(villageId);
            if (locationOptional.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Location not found with id: " + villageId);
            }

            Location location = locationOptional.get();
            if (location.getType() != Location.LocationType.VILLAGE) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Location with id: "
                        + villageId + " is not a village (type: " + location.getType() + ")");
            }

            User user = userOptional.get();
            user.setVillage(location);
            User updatedUser = userRepository.save(user);

            java.util.Optional<au.ca.ac.rw.entity.User> fetched =
                    userRepository.findByIdWithVillageOptional(updatedUser.getId());

            return ResponseEntity.ok(new UserResponseDTO(fetched.orElse(updatedUser)));

        } catch (Exception e) {
            System.out.println("=== ERROR ASSIGNING VILLAGE ===");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error assigning village: " + e.getMessage());
        }
    }

    // DELETE - Delete User
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        try {
            if (!userRepository.existsById(id)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("User not found with id: " + id);
            }

            userRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            System.out.println("=== ERROR DELETING USER ===");
            
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Error deleting user: " + e.getMessage());
        }
    }
}
