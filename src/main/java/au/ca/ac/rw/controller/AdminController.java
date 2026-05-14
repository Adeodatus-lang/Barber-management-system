package au.ca.ac.rw.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import au.ca.ac.rw.service.BarberProfileService;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private BarberProfileService barberProfileService;

    @PostMapping("/create-missing-barber-profiles")
    public ResponseEntity<String> createMissingBarberProfiles() {
        try {
            barberProfileService.createMissingBarberProfiles();
            return ResponseEntity.ok("Missing barber profiles created successfully!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error creating barber profiles: " + e.getMessage());
        }
    }
}
