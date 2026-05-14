package au.ca.ac.rw.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory OTP service for development.
 * Stores OTPs with expiry times and logs them to console (no real email needed).
 */
@Service
public class OtpService {

    @Value("${otp.expiry.minutes:10}")
    private int otpExpiryMinutes;

    private final SecureRandom random = new SecureRandom();

    // Map: email -> [otp, expiry]
    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();

    public String generateAndStoreOtp(String email) {
        // Generate 6-digit OTP
        int otpInt = 100000 + random.nextInt(900000);
        String otp = String.valueOf(otpInt);

        LocalDateTime expiry = LocalDateTime.now().plusMinutes(otpExpiryMinutes);
        otpStore.put(email, new OtpEntry(otp, expiry));

        // Log to console (dev mode - no real email)
        System.out.println("=================================================");
        System.out.println("  OTP for " + email + ": " + otp);
        System.out.println("  Expires at: " + expiry);
        System.out.println("=================================================");

        return otp;
    }

    public boolean verifyOtp(String email, String otp) {
        OtpEntry entry = otpStore.get(email);
        if (entry == null) {
            return false;
        }
        if (LocalDateTime.now().isAfter(entry.expiry())) {
            otpStore.remove(email);
            return false;
        }
        boolean valid = entry.otp().equals(otp);
        if (valid) {
            otpStore.remove(email); // OTP is single-use
        }
        return valid;
    }

    public void invalidateOtp(String email) {
        otpStore.remove(email);
    }

    private record OtpEntry(String otp, LocalDateTime expiry) {}
}
