package au.ca.ac.rw.controller;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import au.ca.ac.rw.config.JwtUtil;
import au.ca.ac.rw.dto.CustomerRequest;
import au.ca.ac.rw.dto.CustomerResponseDTO;
import au.ca.ac.rw.entity.Customer;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.repository.CustomerRepository;
import au.ca.ac.rw.repository.UserRepository;

import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/customers")
@CrossOrigin(origins = "*") // Add this to avoid CORS issues
public class CustomerController {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtUtil jwtUtil;

    // GET - Current customer profile from JWT token (auto-creates if missing)
    @GetMapping("/me")
    @Transactional
    public ResponseEntity<?> getCurrentCustomer(jakarta.servlet.http.HttpServletRequest request) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("No token provided");
            }
            String token = authHeader.substring(7);
            String email = jwtUtil.getEmailFromToken(token);
            if (email == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid token");
            }
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found: " + email));

            // Auto-create customer profile if it doesn't exist yet
            Customer customer = customerRepository.findByUserId(user.getId()).orElseGet(() -> {
                Customer newCustomer = new Customer();
                newCustomer.setUser(user);
                newCustomer.setLoyaltyPoints(0);
                newCustomer.setPreferences("");
                newCustomer.setPreferredPaymentMethod("Cash");
                return customerRepository.save(newCustomer);
            });

            return ResponseEntity.ok(convertToDTO(customer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error: " + e.getMessage());
        }
    }

    // POST - Create Customer Profile
    @PostMapping
    public ResponseEntity<?> createCustomer(@RequestBody CustomerRequest request) {
        try {
            // Validate request
            if (request.getUserId() == null) {
                return ResponseEntity.badRequest().body("User ID is required");
            }

            // Find the user
            User user = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + request.getUserId()));

            // Check if customer already exists for this user
            if (customerRepository.findByUserId(request.getUserId()).isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Customer profile already exists for user with id: " + request.getUserId());
            }

            // Create customer profile
            Customer customer = new Customer();
            customer.setPreferences(request.getPreferences());
            
            // Safely handle loyalty points
            Integer loyaltyPoints = request.getLoyaltyPoints();
            if (loyaltyPoints != null && loyaltyPoints < 0) {
                return ResponseEntity.badRequest()
                        .body("Loyalty points cannot be negative");
            }
            customer.setLoyaltyPoints(loyaltyPoints != null ? loyaltyPoints : 0);
            
            customer.setPreferredPaymentMethod(request.getPreferredPaymentMethod());
            customer.setUser(user);

            Customer savedCustomer = customerRepository.save(customer);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(convertToDTO(savedCustomer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating customer profile: " + e.getMessage());
        }
    }

    /**
     * GET - All Customers with optional pagination
     */
    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllCustomers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ?
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);

            Page<Customer> customerPage = customerRepository.findAllWithUser(pageable);
            List<CustomerResponseDTO> responseDTOs = customerPage.getContent().stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", responseDTOs,
                    "currentPage", customerPage.getNumber(),
                    "totalItems", customerPage.getTotalElements(),
                    "totalPages", customerPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving customers: " + e.getMessage());
        }
    }

    // GET - Customer by ID
    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getCustomerById(@PathVariable Long id) {
        try {
            Customer customer = customerRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found with id: " + id));
            return ResponseEntity.ok(convertToDTO(customer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving customer: " + e.getMessage());
        }
    }

    /**
     * GET - Customers by minimum loyalty points with optional pagination
     */
    @GetMapping("/loyalty/{points}")
    public ResponseEntity<?> getCustomersByMinLoyaltyPoints(@PathVariable Integer points,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            if (points == null) {
                return ResponseEntity.badRequest()
                        .body("Loyalty points value is required");
            }
            
            if (points.compareTo(0) < 0) {
                return ResponseEntity.badRequest()
                        .body("Loyalty points cannot be negative");
            }

            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ?
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);

            Page<Customer> customerPage = customerRepository.findByLoyaltyPointsGreaterThanEqual(points, pageable);
            List<CustomerResponseDTO> responseDTOs = customerPage.getContent().stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                    "content", responseDTOs,
                    "currentPage", customerPage.getNumber(),
                    "totalItems", customerPage.getTotalElements(),
                    "totalPages", customerPage.getTotalPages()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving customers by loyalty points: " + e.getMessage());
        }
    }

    // GET - Customer by User ID
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getCustomerByUserId(@PathVariable Long userId) {
        try {
            if (userId == null) {
                return ResponseEntity.badRequest()
                        .body("User ID is required");
            }

            // Verify both user and customer exist
            if (!userRepository.existsById(userId)) {
                throw new IllegalArgumentException("User not found with id: " + userId);
            }

            Customer customer = customerRepository.findByUserId(userId)
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found for user with id: " + userId));

            return ResponseEntity.ok(convertToDTO(customer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving customer by user ID: " + e.getMessage());
        }
    }

    // PUT - Update Customer
    @PutMapping("/{id}")
    public ResponseEntity<?> updateCustomer(@PathVariable Long id,
            @RequestBody CustomerRequest request) {
        try {
            Customer customer = customerRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found with id: " + id));

            // Validate and update fields
            Integer loyaltyPoints = request.getLoyaltyPoints();
            if (loyaltyPoints != null) {
                if (loyaltyPoints < 0) {
                    return ResponseEntity.badRequest()
                            .body("Loyalty points cannot be negative");
                }
                customer.setLoyaltyPoints(loyaltyPoints);
            }

            if (request.getPreferences() != null) {
                customer.setPreferences(request.getPreferences());
            }

            if (request.getPreferredPaymentMethod() != null) {
                customer.setPreferredPaymentMethod(request.getPreferredPaymentMethod());
            }

            Customer updatedCustomer = customerRepository.save(customer);
            return ResponseEntity.ok(convertToDTO(updatedCustomer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating customer: " + e.getMessage());
        }
    }

    // DELETE - Delete Customer
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCustomer(@PathVariable Long id) {
        try {
            Customer customer = customerRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found with id: " + id));
            
            customerRepository.delete(customer);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error deleting customer: " + e.getMessage());
        }
    }

    // Helper method to convert Customer entity to CustomerResponseDTO
    private CustomerResponseDTO convertToDTO(Customer customer) {
        if (customer == null) {
            return null;
        }

        // Initialize with default values
        Long userId = null;
        String userEmail = null;
        String userFullName = null;
        Integer loyaltyPoints = customer.getLoyaltyPoints();
        String preferences = customer.getPreferences();
        String preferredPaymentMethod = customer.getPreferredPaymentMethod();

        // Safely get user details if available
        User user = customer.getUser();
        if (user != null) {
            userId = user.getId();
            userEmail = user.getEmail();
            userFullName = user.getFullName();
        }

        // Ensure loyalty points is never null
        if (loyaltyPoints == null) {
            loyaltyPoints = 0;
        }

        return new CustomerResponseDTO(
            customer.getId(),
            preferences,
            loyaltyPoints,
            preferredPaymentMethod,
            userId,
            userEmail,
            userFullName
        );
    }

    // Request DTO moved to top-level: au.ca.ac.rw.dto.CustomerRequest
}
