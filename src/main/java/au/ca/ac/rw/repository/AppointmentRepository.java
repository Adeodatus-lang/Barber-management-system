package au.ca.ac.rw.repository;

import au.ca.ac.rw.entity.Appointment;
import au.ca.ac.rw.enums.AppointmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Date;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    // Eager-fetch queries to avoid LazyInitializationException
    @Query("SELECT a FROM Appointment a JOIN FETCH a.barber JOIN FETCH a.customer JOIN FETCH a.service WHERE a.customer.id = :customerId ORDER BY a.appointmentDate DESC")
    List<Appointment> findByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.barber JOIN FETCH a.customer JOIN FETCH a.service WHERE a.barber.id = :barberId ORDER BY a.appointmentDate DESC")
    List<Appointment> findByBarberId(@Param("barberId") Long barberId);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.barber JOIN FETCH a.customer JOIN FETCH a.service WHERE a.status = :status")
    List<Appointment> findByStatus(@Param("status") AppointmentStatus status);

    // EXISTS BY queries
    boolean existsByBarberIdAndAppointmentDateBetween(Long barberId, Date startDate, Date endDate);

    // Sorting and Pagination
    Page<Appointment> findByCustomerId(Long customerId, Pageable pageable);

    List<Appointment> findByBarberIdOrderByAppointmentDateDesc(Long barberId);

    // Custom queries
    @Query("SELECT a FROM Appointment a WHERE a.barber.id = :barberId AND a.appointmentDate BETWEEN :startDate AND :endDate")
    List<Appointment> findBarberAppointmentsInDateRange(@Param("barberId") Long barberId,
            @Param("startDate") Date startDate, @Param("endDate") Date endDate);

    // More robust overlap detection: any appointment where start < newEnd AND (end IS NULL OR end >
    // newStart)
    @Query("SELECT a FROM Appointment a WHERE a.barber.id = :barberId AND a.appointmentDate < :newEnd AND (a.endDate IS NULL OR a.endDate > :newStart)")
    List<Appointment> findOverlappingAppointments(@Param("barberId") Long barberId,
            @Param("newStart") Date newStart, @Param("newEnd") Date newEnd);

    @Query("SELECT a FROM Appointment a WHERE a.customer.user.id = :userId")
    List<Appointment> findByUserId(@Param("userId") Long userId);
}
