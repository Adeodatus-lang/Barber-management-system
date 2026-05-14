package au.ca.ac.rw.controller;

import au.ca.ac.rw.config.JwtUtil;
import au.ca.ac.rw.config.OtpService;
import au.ca.ac.rw.entity.Barber;
import au.ca.ac.rw.entity.Customer;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.repository.BarberRepository;
import au.ca.ac.rw.repository.CustomerRepository;
import au.ca.ac.rw.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Authentication controller handling login (with OTP) and OTP verification.
 * 
 * Flow:
 *   1. POST /api/auth/login  → validates credentials, generates OTP (printed to console in dev)
 *   2. POST /api/auth/verify-otp → verifies OTP, returns JWT token
 */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private OtpService otpService;

    /**
     * Step 1: Login with email + password.
     * Validates credentials and sends OTP (logged to console in dev mode).
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is required"));
        }
        if (password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password is required"));
        }

        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password"));
        }

        User user = userOpt.get();

        // Simple plain-text password check (dev mode - no BCrypt)
        if (!password.equals(user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password"));
        }

        // Generate and store OTP
        otpService.generateAndStoreOtp(email.trim().toLowerCase());

        return ResponseEntity.ok(Map.of(
                "message", "OTP sent to your email. Check the server console for the OTP code."
        ));
    }

    /**
     * Step 2: Verify OTP and return JWT token.
     */
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = request.get("otp");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body("Email is required");
        }
        if (otp == null || otp.isBlank()) {
            return ResponseEntity.badRequest().body("OTP is required");
        }

        boolean valid = otpService.verifyOtp(email.trim().toLowerCase(), otp.trim());
        if (!valid) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid or expired OTP code");
        }

        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }

        User user = userOpt.get();
        String role = user.getRole() != null ? user.getRole().name() : "CUSTOMER";

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), role);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "role", role,
                "email", user.getEmail(),
                "fullName", user.getFullName() != null ? user.getFullName() : ""
        ));
    }

    /**
     * Utility endpoint to register a user.
     * Auto-creates a Barber profile for BARBER role, Customer profile for CUSTOMER role.
     * POST /api/auth/register
     */
    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> register(@RequestBody Map<String, String> request) {
        String email    = request.get("email");
        String password = request.get("password");
        String fullName = request.get("fullName");
        String role     = request.getOrDefault("role", "CUSTOMER");
        String phone    = request.get("phoneNumber");

        if (email == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and password are required"));
        }

        if (userRepository.findByEmail(email.trim().toLowerCase()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "User already exists with email: " + email));
        }

        User user = new User();
        user.setEmail(email.trim().toLowerCase());
        user.setPassword(password);
        user.setFullName(fullName);
        user.setPhoneNumber(phone);

        au.ca.ac.rw.enums.UserRole userRole;
        try {
            userRole = au.ca.ac.rw.enums.UserRole.valueOf(role.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid role: " + role));
        }
        user.setRole(userRole);
        User saved = userRepository.save(user);

        // Auto-create profile based on role
        if (userRole == au.ca.ac.rw.enums.UserRole.BARBER) {
            if (barberRepository.findByUserId(saved.getId()).isEmpty()) {
                Barber barber = new Barber();
                barber.setUser(saved);
                barber.setSpecialization("General");
                barber.setLicenseNumber("LIC-" + saved.getId());
                barber.setYearsOfExperience(0);
                barber.setRating(0.0);
                barber.setIsAvailable(true);
                barberRepository.save(barber);
            }
        } else if (userRole == au.ca.ac.rw.enums.UserRole.CUSTOMER) {
            if (customerRepository.findByUserId(saved.getId()).isEmpty()) {
                Customer customer = new Customer();
                customer.setUser(saved);
                customer.setLoyaltyPoints(0);
                customer.setPreferences("");
                customer.setPreferredPaymentMethod("Cash");
                customerRepository.save(customer);
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id",      saved.getId(),
                "email",   saved.getEmail(),
                "role",    saved.getRole().name(),
                "message", "User registered successfully"
        ));
    }

    /**
     * GET /api/auth/barbers
     * Returns all users with BARBER role — used by the booking page dropdown.
     * Ensures every BARBER user has a barber profile (auto-creates if missing).
     */
    @GetMapping("/barbers")
    @Transactional
    public ResponseEntity<?> getAllBarberUsers() {
        try {
            // Use UserRole enum to find all barbers correctly
            List<User> barberUsers = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == au.ca.ac.rw.enums.UserRole.BARBER)
                    .collect(Collectors.toList());

            List<Map<String, Object>> result = barberUsers.stream().map(u -> {
                // Auto-create barber profile if missing
                Barber barber = barberRepository.findByUserId(u.getId()).orElseGet(() -> {
                    Barber b = new Barber();
                    b.setUser(u);
                    b.setSpecialization("General");
                    b.setLicenseNumber("LIC-" + u.getId());
                    b.setYearsOfExperience(0);
                    b.setRating(0.0);
                    b.setIsAvailable(true);
                    return barberRepository.save(b);
                });

                // Build map manually (Map.of() is limited to 10 entries)
                java.util.HashMap<String, Object> map = new java.util.HashMap<>();
                map.put("id",                barber.getId());
                map.put("userId",            u.getId());
                map.put("userFullName",      u.getFullName() != null ? u.getFullName() : "");
                map.put("userEmail",         u.getEmail());
                map.put("userPhoneNumber",   u.getPhoneNumber() != null ? u.getPhoneNumber() : "");
                map.put("specialization",    barber.getSpecialization() != null ? barber.getSpecialization() : "General");
                map.put("rating",            barber.getRating() != null ? barber.getRating() : 0.0);
                map.put("yearsOfExperience", barber.getYearsOfExperience() != null ? barber.getYearsOfExperience() : 0);
                map.put("isAvailable",       barber.getIsAvailable() != null ? barber.getIsAvailable() : true);
                return map;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(Map.of(
                "content",    result,
                "totalItems", result.size()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error fetching barbers: " + e.getMessage());
        }
    }
}