package au.ca.ac.rw.controller;

import au.ca.ac.rw.entity.Appointment;
import au.ca.ac.rw.entity.Barber;
import au.ca.ac.rw.entity.Customer;
import au.ca.ac.rw.entity.Service;
import au.ca.ac.rw.enums.AppointmentStatus;
import au.ca.ac.rw.enums.EnumValidationUtils;
import au.ca.ac.rw.repository.AppointmentRepository;
import au.ca.ac.rw.repository.BarberRepository;
import au.ca.ac.rw.repository.CustomerRepository;
import au.ca.ac.rw.repository.ServiceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.Date;
import java.time.Duration;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import au.ca.ac.rw.dto.AppointmentResponseDTO;
import au.ca.ac.rw.dto.AppointmentRequest;
import au.ca.ac.rw.dto.UpdateStatusRequest;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ServiceRepository serviceRepository;

    // Business hours configuration
    private static final LocalTime BUSINESS_START = LocalTime.of(9, 0);
    private static final LocalTime BUSINESS_END = LocalTime.of(18, 0);
    private static final int MAX_DURATION_MINUTES = 240;

    // POST - Create Appointment
    @PostMapping
    @Transactional
    public ResponseEntity<?> createAppointment(@RequestBody AppointmentRequest request) {
        try {
            // Validate required fields
            if (request.getBarberId() == null) {
                return ResponseEntity.badRequest().body("Barber ID is required");
            }
            if (request.getCustomerId() == null) {
                return ResponseEntity.badRequest().body("Customer ID is required");
            }
            if (request.getServiceId() == null) {
                return ResponseEntity.badRequest().body("Service ID is required");
            }

            // FIXED: Use the correct method name from BarberRepository
            Optional<Barber> barber = barberRepository.findByIdWithUserForUpdate(request.getBarberId());
            if (barber.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Barber not found with ID: " + request.getBarberId());
            }

            // Find customer
            Optional<Customer> customer = customerRepository.findById(request.getCustomerId());
            if (customer.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Customer not found with ID: " + request.getCustomerId());
            }

            // Find service
            Optional<Service> service = serviceRepository.findById(request.getServiceId());
            if (service.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Service not found with ID: " + request.getServiceId());
            }

            // Validate appointment date
            Date appointmentStartDate = request.getAppointmentDate();
            if (appointmentStartDate == null) {
                return ResponseEntity.badRequest().body("Appointment date is required");
            }
            
            // Allow appointments up to 5 minutes in the past (clock skew tolerance)
            Date fiveMinutesAgo = new Date(System.currentTimeMillis() - 5 * 60 * 1000);
            if (appointmentStartDate.before(fiveMinutesAgo)) {
                return ResponseEntity.badRequest().body("Cannot schedule appointments in the past");
            }

            // Get service duration and validate
            Integer serviceDuration = service.get().getDurationMinutes();
            if (serviceDuration == null || serviceDuration <= 0) {
                return ResponseEntity.badRequest().body("Invalid service duration");
            }

            // Maximum appointment duration check
            if (serviceDuration > MAX_DURATION_MINUTES) {
                return ResponseEntity.badRequest()
                    .body("Service duration cannot exceed " + MAX_DURATION_MINUTES + " minutes");
            }

            // Business hours validation — use UTC to avoid server timezone issues
            LocalTime appointmentTime = appointmentStartDate.toInstant()
                .atZone(ZoneId.of("UTC")).toLocalTime();

            if (appointmentTime.isBefore(BUSINESS_START) || appointmentTime.isAfter(BUSINESS_END)) {
                // Also check with system default zone as fallback
                LocalTime appointmentTimeLocal = appointmentStartDate.toInstant()
                    .atZone(ZoneId.systemDefault()).toLocalTime();
                if (appointmentTimeLocal.isBefore(BUSINESS_START) || appointmentTimeLocal.isAfter(BUSINESS_END)) {
                    return ResponseEntity.badRequest()
                        .body("Appointments must be scheduled between " + BUSINESS_START + " and " + BUSINESS_END);
                }
            }

            // Check if appointment end time exceeds business hours
            LocalTime appointmentEndTime = appointmentTime.plus(serviceDuration, ChronoUnit.MINUTES);
            if (appointmentEndTime.isAfter(BUSINESS_END)) {
                LocalTime appointmentEndTimeLocal = appointmentStartDate.toInstant()
                    .atZone(ZoneId.systemDefault()).toLocalTime().plus(serviceDuration, ChronoUnit.MINUTES);
                if (appointmentEndTimeLocal.isAfter(BUSINESS_END)) {
                    return ResponseEntity.badRequest()
                        .body("Appointment duration exceeds business hours. Latest start time for this service is " 
                            + BUSINESS_END.minusMinutes(serviceDuration));
                }
            }
            
            // Compute end time using service duration
            Date appointmentEndDate = Date.from(appointmentStartDate.toInstant()
                    .plus(Duration.ofMinutes(serviceDuration)));

            // Check for overlapping appointments
            List<Appointment> conflictingAppointments =
                    appointmentRepository.findOverlappingAppointments(request.getBarberId(),
                            appointmentStartDate, appointmentEndDate);

            if (!conflictingAppointments.isEmpty()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("This time slot overlaps with existing appointments");
            }

            // Ensure barber is available
            if (barber.get().getIsAvailable() != null && !barber.get().getIsAvailable()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Barber is not available for appointments");
            }

            // Create appointment
            Appointment appointment = new Appointment();
            appointment.setBarber(barber.get());
            appointment.setCustomer(customer.get());
            appointment.setAppointmentDate(request.getAppointmentDate());
            appointment.setAppointmentTime(request.getAppointmentTime());
            appointment.setService(service.get());

            // Convert String status to AppointmentStatus enum with enhanced validation
            AppointmentStatus status;
            if (request.getStatus() != null && !request.getStatus().trim().isEmpty()) {
                try {
                    status = AppointmentStatus.fromString(request.getStatus());
                } catch (IllegalArgumentException e) {
                    return ResponseEntity.badRequest()
                            .body("Invalid status: " + e.getMessage());
                }
            } else {
                status = AppointmentStatus.PENDING; // Default status
            }
            appointment.setStatus(status);

            appointment.setNotes(request.getNotes());
            appointment.setEndDate(appointmentEndDate);
            appointment.setPrice(service.get().getPrice());

            Appointment savedAppointment = appointmentRepository.save(appointment);
            AppointmentResponseDTO dto = convertToDTO(savedAppointment);
            
            return ResponseEntity.status(HttpStatus.CREATED).body(dto);
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating appointment: " + e.getMessage());
        }
    }

    // GET - All Appointments with pagination
    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllAppointments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "appointmentDate") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        try {
            Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name()) ? 
                    Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
            Pageable pageable = PageRequest.of(page, size, sort);
            
            Page<Appointment> appointmentPage = appointmentRepository.findAll(pageable);
            List<AppointmentResponseDTO> appointmentDTOs = appointmentPage.getContent().stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok()
                    .body(Map.of(
                        "content", appointmentDTOs,
                        "currentPage", appointmentPage.getNumber(),
                        "totalItems", appointmentPage.getTotalElements(),
                        "totalPages", appointmentPage.getTotalPages()
                    ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving appointments: " + e.getMessage());
        }
    }

    // GET - Appointment by ID
    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAppointmentById(@PathVariable Long id) {
        try {
            Optional<Appointment> appointment = appointmentRepository.findById(id);
            if (appointment.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Appointment not found with ID: " + id);
            }
            return ResponseEntity.ok(convertToDTO(appointment.get()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving appointment: " + e.getMessage());
        }
    }

    // GET - Appointments by Customer
    @GetMapping("/customer/{customerId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAppointmentsByCustomer(@PathVariable Long customerId) {
        try {
            if (customerId == null) {
                return ResponseEntity.badRequest()
                    .body("Customer ID is required");
            }

            List<Appointment> appointments = appointmentRepository.findByCustomerId(customerId);
            List<AppointmentResponseDTO> appointmentDTOs = appointments.stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            Map<String, Object> response = Map.of(
                "appointments", appointmentDTOs,
                "count", appointmentDTOs.size()
            );
            
            return ResponseEntity.ok(response);
                    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving customer appointments: " + e.getMessage());
        }
    }

    // GET - Appointments by Barber
    @GetMapping("/barber/{barberId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAppointmentsByBarber(@PathVariable Long barberId) {
        try {
            if (barberId == null) {
                return ResponseEntity.badRequest()
                    .body("Barber ID is required");
            }

            List<Appointment> appointments = appointmentRepository.findByBarberId(barberId);
            List<AppointmentResponseDTO> appointmentDTOs = appointments.stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            Map<String, Object> response = Map.of(
                "appointments", appointmentDTOs,
                "count", appointmentDTOs.size()
            );
            
            return ResponseEntity.ok(response);
                    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving barber appointments: " + e.getMessage());
        }
    }

    // GET - Appointments by Status (FIXED: Using manual pagination)
    @GetMapping("/status/{status}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAppointmentsByStatus(@PathVariable String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            // Validate status
            if (!EnumValidationUtils.isValidAppointmentStatus(status)) {
                return ResponseEntity.badRequest()
                    .body("Invalid status. Valid values: " + 
                          String.join(", ", AppointmentStatus.getValidStatuses()));
            }

            AppointmentStatus appointmentStatus = AppointmentStatus.fromString(status);
            
            // Get all appointments with the status and manually paginate
            List<Appointment> allAppointments = appointmentRepository.findByStatus(appointmentStatus);
            
            // Manual pagination
            int start = page * size;
            int end = Math.min(start + size, allAppointments.size());
            
            if (start > allAppointments.size()) {
                return ResponseEntity.ok(Map.of(
                    "content", List.of(),
                    "currentPage", page,
                    "totalItems", allAppointments.size(),
                    "totalPages", (int) Math.ceil((double) allAppointments.size() / size)
                ));
            }
            
            List<Appointment> paginatedAppointments = allAppointments.subList(start, end);
            List<AppointmentResponseDTO> appointmentDTOs = paginatedAppointments.stream()
                    .map(this::convertToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok()
                    .body(Map.of(
                        "content", appointmentDTOs,
                        "currentPage", page,
                        "totalItems", allAppointments.size(),
                        "totalPages", (int) Math.ceil((double) allAppointments.size() / size)
                    ));
                    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error retrieving appointments by status: " + e.getMessage());
        }
    }

    // PUT - Update Appointment Status
    @PutMapping("/{id}/status")
    @Transactional
    public ResponseEntity<?> updateAppointmentStatus(@PathVariable Long id,
            @RequestBody UpdateStatusRequest request) {
        try {
            // Validate request
            if (request.getStatus() == null || request.getStatus().trim().isEmpty()) {
                return ResponseEntity.badRequest()
                    .body("Status is required");
            }

            Optional<Appointment> existingAppointment = appointmentRepository.findById(id);
            if (existingAppointment.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Appointment not found with ID: " + id);
            }

            Appointment appointment = existingAppointment.get();

            // Convert String status to AppointmentStatus enum with enhanced validation
            AppointmentStatus newStatus;
            try {
                newStatus = AppointmentStatus.fromString(request.getStatus());
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest()
                    .body("Invalid status: " + e.getMessage());
            }

            // Validate status transition using enhanced validation
            if (!EnumValidationUtils.isValidStatusTransition(appointment.getStatus(), newStatus)) {
                AppointmentStatus[] validNextStatuses = 
                    EnumValidationUtils.getValidNextStatuses(appointment.getStatus());
                
                String validStatuses = validNextStatuses.length > 0 ?
                    String.join(", ", 
                        java.util.Arrays.stream(validNextStatuses)
                            .map(Enum::name)
                            .collect(Collectors.toList())) :
                    "No valid status transitions available";
                
                return ResponseEntity.badRequest()
                    .body("Invalid status transition from " + appointment.getStatus() + 
                          " to " + newStatus + ". Valid next statuses: " + validStatuses);
            }

            appointment.setStatus(newStatus);
            Appointment updatedAppointment = appointmentRepository.save(appointment);
            
            return ResponseEntity.ok(convertToDTO(updatedAppointment));
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating appointment status: " + e.getMessage());
        }
    }

    // PUT - Update Appointment Details
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateAppointment(@PathVariable Long id,
            @RequestBody AppointmentRequest request) {
        try {
            Optional<Appointment> existingAppointment = appointmentRepository.findById(id);
            if (existingAppointment.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Appointment not found with ID: " + id);
            }

            Appointment appointment = existingAppointment.get();

            // Only allow updates for appointments that can be modified
            if (!appointment.getStatus().canBeModified()) {
                return ResponseEntity.badRequest()
                    .body("Cannot update appointment with status: " + appointment.getStatus());
            }

            // Update fields if provided
            if (request.getAppointmentDate() != null) {
                appointment.setAppointmentDate(request.getAppointmentDate());
            }
            if (request.getAppointmentTime() != null) {
                appointment.setAppointmentTime(request.getAppointmentTime());
            }
            if (request.getNotes() != null) {
                appointment.setNotes(request.getNotes());
            }

            Appointment updatedAppointment = appointmentRepository.save(appointment);
            return ResponseEntity.ok(convertToDTO(updatedAppointment));
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error updating appointment: " + e.getMessage());
        }
    }

    // DELETE - Delete Appointment
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAppointment(@PathVariable Long id) {
        try {
            Optional<Appointment> appointment = appointmentRepository.findById(id);
            if (appointment.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Appointment not found with ID: " + id);
            }

            // Only allow deletion for appointments that can be modified
            if (!appointment.get().getStatus().canBeModified()) {
                return ResponseEntity.badRequest()
                    .body("Cannot delete appointment with status: " + appointment.get().getStatus());
            }

            appointmentRepository.deleteById(id);
            return ResponseEntity.noContent().build();
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error deleting appointment: " + e.getMessage());
        }
    }

    // Mapper helper (FIXED: removed unused variables)
    private AppointmentResponseDTO convertToDTO(Appointment a) {
        if (a == null)
            return null;
        Long barberId = a.getBarber() != null ? a.getBarber().getId() : null;
        Long customerId = a.getCustomer() != null ? a.getCustomer().getId() : null;
        Long serviceId = a.getService() != null ? a.getService().getId() : null;
        String serviceName = a.getService() != null ? a.getService().getName() : null;

        return new AppointmentResponseDTO(a.getId(), barberId, customerId, serviceId, serviceName,
                a.getAppointmentDate(), a.getEndDate(), a.getAppointmentTime(), a.getStatus(),
                a.getNotes(), a.getPrice());
    }
}