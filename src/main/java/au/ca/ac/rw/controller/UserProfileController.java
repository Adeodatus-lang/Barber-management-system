package au.ca.ac.rw.controller;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import au.ca.ac.rw.dto.UserProfileResponseDTO;
import au.ca.ac.rw.dto.UserProfileRequest;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.entity.UserProfile;
import au.ca.ac.rw.repository.UserProfileRepository;
import au.ca.ac.rw.repository.UserRepository;

@RestController
@RequestMapping("/api/user-profiles")
public class UserProfileController {

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private UserRepository userRepository;

    @PostMapping
    public ResponseEntity<UserProfileResponseDTO> createUserProfile(
            @RequestBody UserProfileRequest request) {
        try {
            // Find the user
            Optional<User> user = userRepository.findById(request.getUserId());
            if (user.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }

            // Create user profile
            UserProfile userProfile = new UserProfile();
            userProfile.setFirstName(request.getFirstName());
            userProfile.setLastName(request.getLastName());
            userProfile.setDateOfBirth(request.getDateOfBirth());
            userProfile.setGender(request.getGender());
            userProfile.setProfilePicture(request.getProfilePicture());
            userProfile.setBio(request.getBio());
            userProfile.setUser(user.get());

            UserProfile savedProfile = userProfileRepository.save(userProfile);
            UserProfileResponseDTO resp = new UserProfileResponseDTO(savedProfile.getId(),
                    savedProfile.getUser() != null ? savedProfile.getUser().getId() : null,
                    savedProfile.getFirstName(), savedProfile.getLastName(),
                    savedProfile.getDateOfBirth(), savedProfile.getGender(),
                    savedProfile.getProfilePicture(), savedProfile.getBio());
            return ResponseEntity.status(HttpStatus.CREATED).body(resp);
        } catch (Exception e) {
            // ...existing code...
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // GET - Get user profile by id
    @GetMapping("/{id}")
    public ResponseEntity<UserProfileResponseDTO> getUserProfileById(@PathVariable Long id) {
        return userProfileRepository.findById(id).map(up -> {
            UserProfileResponseDTO resp = new UserProfileResponseDTO(up.getId(),
                    up.getUser() != null ? up.getUser().getId() : null, up.getFirstName(),
                    up.getLastName(), up.getDateOfBirth(), up.getGender(), up.getProfilePicture(),
                    up.getBio());
            return ResponseEntity.ok(resp);
        }).orElse(ResponseEntity.notFound().build());
    }

    // PUT - Update user profile
    @PutMapping("/{id}")
    public ResponseEntity<UserProfileResponseDTO> updateUserProfile(@PathVariable Long id,
            @RequestBody UserProfileRequest request) {
        try {
            return userProfileRepository.findById(id).map(up -> {
                if (request.getFirstName() != null)
                    up.setFirstName(request.getFirstName());
                if (request.getLastName() != null)
                    up.setLastName(request.getLastName());
                if (request.getDateOfBirth() != null)
                    up.setDateOfBirth(request.getDateOfBirth());
                if (request.getGender() != null)
                    up.setGender(request.getGender());
                if (request.getProfilePicture() != null)
                    up.setProfilePicture(request.getProfilePicture());
                if (request.getBio() != null)
                    up.setBio(request.getBio());
                UserProfile saved = userProfileRepository.save(up);
                UserProfileResponseDTO resp = new UserProfileResponseDTO(saved.getId(),
                        saved.getUser() != null ? saved.getUser().getId() : null,
                        saved.getFirstName(), saved.getLastName(), saved.getDateOfBirth(),
                        saved.getGender(), saved.getProfilePicture(), saved.getBio());
                return ResponseEntity.ok(resp);
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // DELETE - Delete user profile
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUserProfile(@PathVariable Long id) {
        if (!userProfileRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userProfileRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Using top-level DTO au.ca.ac.rw.dto.UserProfileRequest
}
