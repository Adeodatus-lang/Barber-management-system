package au.ca.ac.rw.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import au.ca.ac.rw.entity.Barber;
import au.ca.ac.rw.entity.User;
import au.ca.ac.rw.repository.BarberRepository;
import au.ca.ac.rw.repository.UserRepository;

import java.util.List;
import java.util.Optional;

@Service
public class BarberProfileService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Transactional
    public void createMissingBarberProfiles() {
        // Find all users with BARBER role
        List<User> barberUsers = userRepository.findByRole("BARBER");
        
        for (User user : barberUsers) {
            // Check if barber profile already exists
            Optional<Barber> existingBarber = barberRepository.findByUserId(user.getId());
            
            if (existingBarber.isEmpty()) {
                // Create barber profile for this user
                Barber barber = new Barber();
                barber.setUser(user);
                barber.setSpecialization("General Barbering");
                barber.setRating(4.0);
                barber.setYearsOfExperience(1);
                barber.setIsAvailable(true);
                barber.setLicenseNumber("AUTO-GEN-" + user.getId());
                
                barberRepository.save(barber);
                System.out.println("Created barber profile for user: " + user.getEmail());
            }
        }
    }
}
