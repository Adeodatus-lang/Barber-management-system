# PROJECT COMPLIANCE REPORT

# Barber Management System (BMS) — Project Compliance Report

**Client:** ShineUp Barbershop, Kigali, Rwanda
**System Name:** Barber Management System (BMS)
**Report Type:** Full Project Compliance Report
**Phases Covered:** Phase 1 – System Analysis & Design | Phase 2 – Software Development Prototype | Phase 3 – Docker & Version Control | Phase 4 – Software Test Plan

---

## Table of Contents

1. [Phase 1: System Analysis and Design](#phase-1-system-analysis-and-design)
   - 1.1 [Case Study Description](#11-case-study-description)
   - 1.2 [Functional Diagram](#12-functional-diagram)
   - 1.3 [Problems Table](#13-problems-table)
   - 1.4 [OO Diagrams](#14-oo-diagrams)
     - 1.4.1 [Use Case Diagram](#141-use-case-diagram)
     - 1.4.2 [Class Diagram](#142-class-diagram)
     - 1.4.3 [Activity Diagram – Book Appointment](#143-activity-diagram--book-appointment)
     - 1.4.4 [Sequence Diagram – Login with OTP](#144-sequence-diagram--login-with-otp)
     - 1.4.5 [Component Diagram](#145-component-diagram)
2. [Phase 2: Software Development Prototype](#phase-2-software-development-prototype)
   - 2.1 [Prototype Summary](#21-prototype-summary)
   - 2.2 [Technology Stack](#22-technology-stack)
   - 2.3 [Design Patterns Applied](#23-design-patterns-applied)
   - 2.4 [Programming Best Practices](#24-programming-best-practices)
   - 2.5 [Key Features Implemented](#25-key-features-implemented)
3. [Phase 3: Docker and Version Control](#phase-3-docker-and-version-control)
   - 3.1 [Containerization with Docker](#31-containerization-with-docker)
   - 3.2 [Version Control with Git](#32-version-control-with-git)
4. [Phase 4: Software Test Plan](#phase-4-software-test-plan)
   - 4.1 [Test Plan Overview](#41-test-plan-overview)
   - 4.2 [Test Scope](#42-test-scope)
   - 4.3 [Test Types](#43-test-types)
   - 4.4 [Test Cases](#44-test-cases)
   - 4.5 [Test Environment](#45-test-environment)
   - 4.6 [Pass / Fail Criteria](#46-pass--fail-criteria)

---


---

# Phase 1: System Analysis and Design

## 1.1 Case Study Description

### Background

ShineUp Barbershop is a mid-sized barbershop located in Kigali, Rwanda. It employs multiple barbers and serves a growing customer base across the city. Prior to the development of the Barber Management System (BMS), all business operations were handled manually — appointments were recorded in paper notebooks, customer histories were not tracked, and there was no digital mechanism for managing staff roles or monitoring service delivery.

As the business grew, these manual processes became a significant bottleneck. Missed appointments, double-bookings, and the inability to reward loyal customers were recurring problems that directly impacted revenue and customer satisfaction.

### Business Goals

The management of ShineUp Barbershop commissioned the development of a web-based Barber Management System to:

- Digitize the appointment booking process and eliminate scheduling conflicts.
- Introduce a loyalty points system to reward returning customers.
- Enforce role-based access control so that Admins, Barbers, and Customers each have appropriate system privileges.
- Provide real-time appointment status tracking from booking through completion.
- Support Rwanda's administrative location hierarchy (Province → District → Sector → Cell → Village) for accurate customer and barber profiling.

### Identified Problems

The following core problems were identified during the requirements-gathering phase:

| # | Problem Area | Description |
|---|---|---|
| 1 | Manual Booking | Appointments were recorded in paper notebooks, leading to double-bookings and lost records. |
| 2 | No Loyalty Tracking | There was no system to track customer visits or reward repeat customers with loyalty points. |
| 3 | No Role-Based Access | All staff had equal access to all information; there was no separation between Admin, Barber, and Customer roles. |
| 4 | No Status Tracking | Once an appointment was booked, there was no way to track its progress (Pending → Confirmed → In Progress → Completed). |
| 5 | No Barber Profiles | Barber specializations, ratings, availability, and license numbers were not recorded digitally. |
| 6 | No Service Catalog | Services, prices, and durations were not standardized or accessible to customers before booking. |

---

## 1.2 Functional Diagram

The diagram below illustrates the high-level functional architecture of the BMS, showing how the three user roles interact with the system's core modules.

```
+------------------------------------------------------------------+
|                  BARBER MANAGEMENT SYSTEM (BMS)                  |
|                     ShineUp Barbershop, Kigali                   |
+------------------------------------------------------------------+
|                                                                  |
|   +----------+     +-------------+     +--------------------+   |
|   |  ADMIN   |     |   BARBER    |     |     CUSTOMER       |   |
|   +----+-----+     +------+------+     +---------+----------+   |
|        |                  |                      |               |
|        v                  v                      v               |
|   +----+------------------+----------------------+----------+   |
|   |              AUTHENTICATION MODULE                      |   |
|   |         (JWT + OTP Two-Factor Authentication)           |   |
|   +----------------------------------------------------------+   |
|        |                  |                      |               |
|        v                  v                      v               |
|   +----------+    +---------------+    +------------------+     |
|   |  USER &  |    |    BARBER     |    |   APPOINTMENT    |     |
|   |  ROLE    |    |   SCHEDULE   |    |    BOOKING       |     |
|   | MGMT     |    |   MGMT       |    |    MODULE        |     |
|   +----------+    +---------------+    +------------------+     |
|        |                  |                      |               |
|        v                  v                      v               |
|   +----------+    +---------------+    +------------------+     |
|   | SERVICE  |    |  APPOINTMENT  |    |    LOYALTY       |     |
|   | CATALOG  |    |  STATUS       |    |    POINTS        |     |
|   | MGMT     |    |  TRACKING     |    |    MODULE        |     |
|   +----------+    +---------------+    +------------------+     |
|        |                  |                      |               |
|        +------------------+----------------------+               |
|                           |                                      |
|                           v                                      |
|   +----------------------------------------------------------+   |
|   |              LOCATION MODULE                             |   |
|   |   Province → District → Sector → Cell → Village         |   |
|   +----------------------------------------------------------+   |
|                           |                                      |
|                           v                                      |
|   +----------------------------------------------------------+   |
|   |              PostgreSQL DATABASE                         |   |
|   |   users | barbers | customers | appointments | services  |   |
|   +----------------------------------------------------------+   |
+------------------------------------------------------------------+
```

---

## 1.3 Problems Table

| # | Problem | Impact | BMS Solution |
|---|---------|--------|--------------|
| 1 | Manual appointment booking via paper notebooks | Double-bookings, lost records, customer frustration | Digital booking with conflict detection via `findOverlappingAppointments()` query |
| 2 | No customer loyalty tracking | No incentive for repeat visits; revenue loss | `loyaltyPoints` field on `Customer` entity; points awarded on appointment completion |
| 3 | No role-based access control | Security risk; staff could access or modify any data | `UserRole` enum (ADMIN, BARBER, CUSTOMER) with JWT-based role claims and Spring Security |
| 4 | No appointment status tracking | No visibility into service progress | `AppointmentStatus` enum: PENDING → SCHEDULED → CONFIRMED → IN_PROGRESS → COMPLETED / CANCELLED / NO_SHOW |
| 5 | No barber profile management | Customers could not choose barbers by specialization or rating | `Barber` entity with `specialization`, `rating`, `yearsOfExperience`, `licenseNumber`, `isAvailable` |
| 6 | No service catalog | Inconsistent pricing; customers unaware of available services | `Service` entity with `name`, `description`, `price`, `durationMinutes`; MANY-TO-MANY with Barber |

---

## 1.4 OO Diagrams

### 1.4.1 Use Case Diagram

```
+=====================================================================+
|                  BARBER MANAGEMENT SYSTEM                           |
|                     Use Case Diagram                                |
+=====================================================================+

         +----------+
         |  ADMIN   |
         +----+-----+
              |
              +---> [Manage Users]
              |
              +---> [Manage Services / Service Catalog]
              |
              +---> [View All Appointments]
              |
              +---> [Update Appointment Status]
              |
              +---> [Manage Barber Profiles]
              |
              +---> [View System Dashboard]
              |
              +---> [Manage Location Data]


         +---------+
         |  BARBER |
         +---------+
              |
              +---> [Login with OTP]
              |
              +---> [View Own Schedule]
              |
              +---> [Update Appointment Status]
              |
              +---> [Manage Own Profile]
              |
              +---> [View Assigned Services]
              |
              +---> [Register as Barber]


         +----------+
         | CUSTOMER |
         +----------+
              |
              +---> [Register / Login with OTP]
              |
              +---> [Browse Available Barbers]
              |
              +---> [Browse Service Catalog]
              |
              +---> [Book Appointment]
              |         |
              |         +---> <<include>> [Select Barber]
              |         |
              |         +---> <<include>> [Select Service]
              |         |
              |         +---> <<include>> [Select Date & Time]
              |
              +---> [View Own Appointments]
              |
              +---> [View Loyalty Points]
              |
              +---> [Manage Own Profile]
              |
              +---> [Cancel Appointment]


         +------------------+
         | ALL ROLES        |
         +------------------+
              |
              +---> [Login with OTP (2FA)]
              |
              +---> [View Profile]
              |
              +---> [Update Profile]
```

---

### 1.4.2 Class Diagram

```
+====================+       +====================+
|       User         |       |    UserProfile     |
+====================+       +====================+
| - id: Long         |1     1| - id: Long         |
| - email: String    +-------+ - bio: String      |
| - password: String |       | - avatarUrl: String|
| - role: UserRole   |       | - user: User       |
| - phoneNumber: Str |       +====================+
| - fullName: String |
| - createdAt: Date  |
| - updatedAt: Date  |
| - village: Location|
+--------+-----------+
         |
    1    |    1
    +----+----+
    |         |
    v         v
+========+  +===========+
| Barber |  | Customer  |
+========+  +===========+
| - id   |  | - id      |
| - spec.|  | - prefs   |
| - rating  | - loyalty |
| - yrsExp  |   Points  |
| - avail|  | - payment |
| - licNo|  |   Method  |
| - user |  | - user    |
+---+----+  +-----+-----+
    |               |
    | 1           1 |
    |    *       *  |
    +----> Appointment <----+
           +============+
           | - id       |
           | - apptDate |
           | - endDate  |
           | - status   |
           | - notes    |
           | - price    |
           | - barber   |
           | - customer |
           | - service  |
           +============+
                 |
                 | *
                 | 1
           +============+
           |  Service   |
           +============+
           | - id       |
           | - name     |
           | - desc     |
           | - price    |
           | - duration |
           | - isActive |
           +============+
                 |
                 | * (ManyToMany)
                 |
           +============+
           |   Barber   | (see above)
           +============+

+====================+
|     Location       |
+====================+
| - id: Long         |
| - name: String     |
| - type: Enum       |  <-- PROVINCE | DISTRICT | SECTOR | CELL | VILLAGE
| - parent: Location |
+====================+
       (self-referencing tree)

Enums:
  UserRole        : ADMIN, BARBER, CUSTOMER
  AppointmentStatus: PENDING, SCHEDULED, CONFIRMED,
                     IN_PROGRESS, COMPLETED, CANCELLED, NO_SHOW
```

---

### 1.4.3 Activity Diagram – Book Appointment

```
[Customer Logs In]
        |
        v
[Browse Available Barbers]
        |
        v
[Select a Barber]
        |
        v
[Browse Service Catalog]
        |
        v
[Select a Service]
        |
        v
[Choose Appointment Date & Time]
        |
        v
+-------+-------+
| Check Barber  |
| Availability  |
+-------+-------+
        |
   +----+----+
   |         |
[Slot     [Slot
Available] Taken]
   |         |
   v         v
[Confirm  [Show Error:
 Booking]  Slot Unavailable]
   |         |
   v         v
[System    [Prompt Customer
 Creates    to Choose
 Appointment Different Time]
 (PENDING)]
   |
   v
[Customer Receives
 Booking Confirmation]
   |
   v
[Barber Reviews
 Appointment]
   |
   v
+-------+-------+
| Barber        |
| Decision      |
+-------+-------+
        |
   +----+----+
   |         |
[Confirm]  [Decline]
   |         |
   v         v
[Status:   [Status:
SCHEDULED] CANCELLED]
   |
   v
[Service Performed]
   |
   v
[Status: IN_PROGRESS]
   |
   v
[Service Complete]
   |
   v
[Status: COMPLETED]
   |
   v
[Loyalty Points
 Awarded to Customer]
   |
   v
[END]
```

---

### 1.4.4 Sequence Diagram – Login with OTP

```
  Customer        React Frontend       Spring Boot Backend      OtpService
     |                  |                      |                     |
     | Enter email +    |                      |                     |
     | password         |                      |                     |
     +----------------->|                      |                     |
     |                  | POST /api/auth/login  |                     |
     |                  | {email, password}    |                     |
     |                  +--------------------->|                     |
     |                  |                      | Validate credentials|
     |                  |                      | (UserRepository)    |
     |                  |                      +-------------------->|
     |                  |                      |                     | Generate
     |                  |                      |                     | 6-digit OTP
     |                  |                      |                     | Store in
     |                  |                      |                     | ConcurrentHashMap
     |                  |                      |<--------------------+
     |                  |                      | OTP logged to       |
     |                  |                      | server console      |
     |                  |<---------------------+                     |
     |                  | 200 OK               |                     |
     |                  | {message: "OTP sent"}|                     |
     |<-----------------+                      |                     |
     |                  |                      |                     |
     | Enter OTP code   |                      |                     |
     +----------------->|                      |                     |
     |                  | POST /api/auth/       |                     |
     |                  | verify-otp           |                     |
     |                  | {email, otp}         |                     |
     |                  +--------------------->|                     |
     |                  |                      +-------------------->|
     |                  |                      |                     | Verify OTP
     |                  |                      |                     | Check expiry
     |                  |                      |                     | (10 min TTL)
     |                  |                      |<--------------------+
     |                  |                      | OTP valid           |
     |                  |                      | Generate JWT token  |
     |                  |                      | (JwtUtil)           |
     |                  |<---------------------+                     |
     |                  | 200 OK               |                     |
     |                  | {token, role,        |                     |
     |                  |  email, fullName}    |                     |
     |<-----------------+                      |                     |
     |                  |                      |                     |
     | Store JWT in     |                      |                     |
     | localStorage     |                      |                     |
     | Redirect by role |                      |                     |
     | (ADMIN/BARBER/   |                      |                     |
     |  CUSTOMER)       |                      |                     |
```

---

### 1.4.5 Component Diagram

```
+=====================================================================+
|                    BMS SYSTEM ARCHITECTURE                          |
+=====================================================================+
|                                                                     |
|  +-------------------------+    +------------------------------+   |
|  |   FRONTEND (React 19)   |    |   BACKEND (Spring Boot 3.5)  |   |
|  |   Vite + Tailwind CSS   |    |   Java 21 + Maven            |   |
|  +-------------------------+    +------------------------------+   |
|  |                         |    |                              |   |
|  | +-------------------+   |    | +------------------------+  |   |
|  | | Pages / Views     |   |    | | Controllers (REST API) |  |   |
|  | |  - Auth (Login,   |   |    | |  - AuthController      |  |   |
|  | |    Signup, OTP,   |   |    | |  - AppointmentCtrl     |  |   |
|  | |    ForgotPwd)     |   |    | |  - BarberController    |  |   |
|  | |  - Admin          |   |    | |  - CustomerController  |  |   |
|  | |    Dashboard      |   |    | |  - ServiceController   |  |   |
|  | |    UserMgmt       |   |    | |  - AdminController     |  |   |
|  | |    ServiceCatalog |   |    | |  - UserController      |  |   |
|  | |  - Barber         |   |    | |  - LocationControllers |  |   |
|  | |    Schedule       |   |    | +------------------------+  |   |
|  | |    Register       |   |    |            |                |   |
|  | |  - Customer       |   |    | +------------------------+  |   |
|  | |    Booking        |   |    | | Service Layer          |  |   |
|  | |    Appointments   |   |    | |  - BarberProfileSvc    |  |   |
|  | |    Profile        |   |    | |  - LocationService     |  |   |
|  | |    Loyalty        |   |    | |  - OtpService          |  |   |
|  | +-------------------+   |    | +------------------------+  |   |
|  |                         |    |            |                |   |
|  | +-------------------+   |    | +------------------------+  |   |
|  | | Hooks             |   |    | | Repository Layer       |  |   |
|  | |  - useAuth.js     |   |    | |  - AppointmentRepo     |  |   |
|  | +-------------------+   |    | |  - BarberRepository    |  |   |
|  |                         |    | |  - CustomerRepository  |  |   |
|  | +-------------------+   |    | |  - ServiceRepository   |  |   |
|  | | Services          |   |    | |  - UserRepository      |  |   |
|  | |  - api.js         |   |    | |  - LocationRepository  |  |   |
|  | |  (Axios + JWT     |   |    | +------------------------+  |   |
|  | |   interceptors)   |   |    |            |                |   |
|  | +-------------------+   |    | +------------------------+  |   |
|  |                         |    | | Security / Config      |  |   |
|  | +-------------------+   |    | |  - SecurityConfig      |  |   |
|  | | Components        |   |    | |  - JwtUtil             |  |   |
|  | |  - LocationPicker |   |    | |  - JwtAuthFilter       |  |   |
|  | +-------------------+   |    | |  - OtpService          |  |   |
|  |                         |    | +------------------------+  |   |
|  +----------+--------------+    +----------+-------------------+   |
|             |                              |                       |
|             |   HTTP/REST (JSON)           |                       |
|             |   Bearer JWT Token           |                       |
|             +------------------------------+                       |
|                                            |                       |
|                              +-------------+------------------+   |
|                              |  DATABASE (PostgreSQL 17)      |   |
|                              +--------------------------------+   |
|                              |  Tables:                       |   |
|                              |  - users                       |   |
|                              |  - barbers                     |   |
|                              |  - customers                   |   |
|                              |  - appointments                |   |
|                              |  - services                    |   |
|                              |  - barber_services (join)      |   |
|                              |  - locations (self-ref tree)   |   |
|                              +--------------------------------+   |
|                                                                     |
+=====================================================================+
```

---


---

# Phase 2: Software Development Prototype

## 2.1 Prototype Summary

The BMS prototype is a fully functional full-stack web application built to address all identified problems at ShineUp Barbershop. The prototype covers the complete lifecycle of barbershop operations — from user registration and secure two-factor login, through appointment booking with real-time conflict detection, to appointment status tracking and loyalty point management.

The backend is a RESTful API built with Spring Boot 3.5.7 on Java 21, persisting data to a PostgreSQL 17 database. The frontend is a single-page application (SPA) built with React 19.2.0, communicating with the backend via Axios with JWT Bearer token authentication.

The prototype is structured around three distinct user roles — **ADMIN**, **BARBER**, and **CUSTOMER** — each with a dedicated dashboard and role-specific features enforced at both the API and UI levels.

---

## 2.2 Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Backend Language | Java | 21 (LTS) | Core application logic |
| Backend Framework | Spring Boot | 3.5.7 | REST API, DI, Security |
| ORM | Spring Data JPA / Hibernate | (via Spring Boot) | Database abstraction |
| Security | Spring Security + JJWT | 0.11.5 | JWT auth, BCrypt hashing |
| 2FA | OtpService (in-memory) | Custom | 6-digit OTP, 10-min TTL |
| Database | PostgreSQL | 17 | Primary production database |
| Dev Database | H2 (in-memory) | (via Spring Boot) | Local development profile |
| Build Tool | Maven | (via mvnw) | Dependency management, build |
| Frontend Framework | React | 19.2.0 | SPA UI |
| Frontend Build | Vite (rolldown-vite) | 7.2.5 | Fast dev server and bundler |
| HTTP Client | Axios | 1.13.2 | REST API calls with interceptors |
| Routing | React Router DOM | 7.10.1 | Client-side role-based routing |
| JWT Decode | jwt-decode | 4.0.0 | Decode JWT on frontend |
| Styling | Tailwind CSS | 4.1.18 | Utility-first CSS framework |
| Code Quality | ESLint | 9.39.1 | JavaScript linting |
| Utilities | Lombok | (via Spring Boot) | Boilerplate reduction |

---

## 2.3 Design Patterns Applied

The BMS prototype applies three complementary design patterns that together enforce clean separation of concerns, maintainability, and testability.

### Repository Pattern

**Concept:** The Repository Pattern abstracts the data access layer, providing a collection-like interface for accessing domain objects. Business logic never interacts with the database directly — it always goes through a repository interface.

**How it is applied in BMS:**

All data access is handled through Spring Data JPA repository interfaces that extend `JpaRepository<Entity, Long>`. Each repository is annotated with `@Repository` and provides both standard CRUD operations and custom JPQL queries using `@Query`.

```java
// AppointmentRepository.java
@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    // Custom JPQL with eager fetch to avoid LazyInitializationException
    @Query("SELECT a FROM Appointment a JOIN FETCH a.barber JOIN FETCH a.customer " +
           "JOIN FETCH a.service WHERE a.customer.id = :customerId " +
           "ORDER BY a.appointmentDate DESC")
    List<Appointment> findByCustomerId(@Param("customerId") Long customerId);

    // Overlap detection for conflict prevention
    @Query("SELECT a FROM Appointment a WHERE a.barber.id = :barberId " +
           "AND a.appointmentDate < :newEnd " +
           "AND (a.endDate IS NULL OR a.endDate > :newStart)")
    List<Appointment> findOverlappingAppointments(
        @Param("barberId") Long barberId,
        @Param("newStart") Date newStart,
        @Param("newEnd") Date newEnd);
}
```

```java
// BarberRepository.java
@Repository
public interface BarberRepository extends JpaRepository<Barber, Long> {

    @Query("SELECT b FROM Barber b JOIN FETCH b.user WHERE b.user.id = :userId")
    Optional<Barber> findByUserId(@Param("userId") Long userId);

    @Query("SELECT b FROM Barber b JOIN FETCH b.user WHERE b.isAvailable = true")
    List<Barber> findByIsAvailableTrue();

    // Pessimistic locking for concurrent booking safety
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Barber b JOIN FETCH b.user WHERE b.id = :id")
    Optional<Barber> findByIdWithUserForUpdate(@Param("id") Long id);
}
```

**Repositories in the project:**

| Repository | Entity | Notable Custom Queries |
|---|---|---|
| `AppointmentRepository` | `Appointment` | `findOverlappingAppointments`, `findByCustomerId`, `findByBarberId`, `findByUserId` |
| `BarberRepository` | `Barber` | `findByUserId`, `findByIsAvailableTrue`, `findAvailableBarbersByProvinceId`, `findByIdWithUserForUpdate` |
| `CustomerRepository` | `Customer` | `findByUserId` |
| `ServiceRepository` | `Service` | Standard CRUD |
| `UserRepository` | `User` | `findByEmail` |
| `UserProfileRepository` | `UserProfile` | `findByUserId` |
| `LocationRepository` | `Location` | `findByTypeAndParentId`, `findByType` |

---

### DTO Pattern (Data Transfer Object)

**Concept:** The DTO Pattern separates the internal domain model (JPA entities) from the data exposed through the API. DTOs are plain Java objects that carry only the data needed for a specific operation, preventing over-exposure of entity internals and avoiding circular serialization issues.

**How it is applied in BMS:**

The project uses two categories of DTOs:

- **Request DTOs** — carry inbound data from the client to the controller (e.g., `AppointmentRequest`, `BarberRequest`, `UserRequest`).
- **Response DTOs** — carry outbound data from the controller to the client (e.g., `AppointmentResponseDTO`, `BarberResponseDTO`, `CustomerResponseDTO`).

```java
// AppointmentRequest.java — inbound DTO
public class AppointmentRequest {
    private Long barberId;
    private Long customerId;
    private Long serviceId;
    private Date appointmentDate;
    private String appointmentTime;
    private String serviceType;
    private String status;   // defaults to "PENDING"
    private String notes;
    // getters and setters...
}

// AppointmentResponseDTO.java — outbound DTO
public class AppointmentResponseDTO {
    private Long id;
    private Long barberId;
    private Long customerId;
    private Long serviceId;
    private String serviceName;
    private Date appointmentDate;
    private Date endDate;
    private String appointmentTime;
    private AppointmentStatus status;
    private String notes;
    private Double price;
    // getters and setters...
}
```

**DTOs in the project:**

| DTO | Direction | Purpose |
|---|---|---|
| `AppointmentRequest` | Inbound | Create/update appointment |
| `AppointmentResponseDTO` | Outbound | Return appointment details |
| `BarberRequest` | Inbound | Register/update barber profile |
| `BarberResponseDTO` | Outbound | Return barber details with user info |
| `CustomerRequest` | Inbound | Register/update customer profile |
| `CustomerResponseDTO` | Outbound | Return customer details |
| `UserRequest` | Inbound | Create/update user |
| `UserResponseDTO` | Outbound | Return user details (no password) |
| `ServiceRequest` | Inbound | Create/update service |
| `ServiceResponseDTO` | Outbound | Return service details |
| `UserProfileRequest` | Inbound | Update user profile |
| `UserProfileResponseDTO` | Outbound | Return profile details |
| `LocationRequest` | Inbound | Location data input |
| `ProvinceDTO`, `DistrictDTO`, `SectorDTO`, `CellDTO`, `VillageDTO` | Outbound | Hierarchical location responses |

---

### MVC Pattern (Model-View-Controller)

**Concept:** MVC separates an application into three interconnected components: the Model (data and business logic), the View (user interface), and the Controller (request handling and coordination).

**How it is applied in BMS:**

| MVC Layer | BMS Implementation | Examples |
|---|---|---|
| **Model (M)** | JPA Entities + Repositories | `User`, `Barber`, `Customer`, `Appointment`, `Service`, `Location`; all `*Repository` interfaces |
| **View (V)** | React 19 SPA Components | `AdminDashboard.jsx`, `CustomerBooking.jsx`, `BarberSchedule.jsx`, `Login.jsx`, `LoyaltyStatus.jsx` |
| **Controller (C)** | Spring Boot `@RestController` classes | `AuthController`, `AppointmentController`, `BarberController`, `CustomerController`, `AdminController`, `ServiceController` |

```
React View (JSX)
      |
      | HTTP Request (Axios + JWT)
      v
Spring Boot Controller (@RestController)
      |
      | Calls Repository / Service
      v
JPA Repository (Spring Data)
      |
      | SQL
      v
PostgreSQL Database
      |
      | Result Set → Entity → DTO
      v
Spring Boot Controller
      |
      | JSON Response
      v
React View (renders data)
```

**Controller responsibilities:**

| Controller | Endpoints | Role |
|---|---|---|
| `AuthController` | `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/register` | Authentication, OTP, registration |
| `AppointmentController` | `/api/appointments/**` | CRUD + status updates |
| `BarberController` | `/api/barbers/**` | Barber profile management |
| `CustomerController` | `/api/customers/**` | Customer profile + loyalty |
| `AdminController` | `/api/admin/**` | Admin-only operations |
| `ServiceController` | `/api/services/**` | Service catalog management |
| `UserController` | `/api/users/**` | User management |
| `UserProfileController` | `/api/profiles/**` | Profile management |
| `ProvinceController` | `/api/provinces/**` | Rwanda province data |
| `DistrictController` | `/api/districts/**` | Rwanda district data |
| `SectorController` | `/api/sectors/**` | Rwanda sector data |
| `CellController` | `/api/cells/**` | Rwanda cell data |
| `VillageController` | `/api/villages/**` | Rwanda village data |

---

## 2.4 Programming Best Practices

### Backend (Java / Spring Boot)

| Practice | Implementation |
|---|---|
| **Google Java Style Guide** | Consistent naming: `camelCase` for methods/variables, `PascalCase` for classes, `UPPER_SNAKE_CASE` for enum constants |
| **Separation of Concerns** | Distinct layers: Controller → Service → Repository → Entity |
| **Immutable Enums** | `UserRole`, `AppointmentStatus` defined as Java enums with display names and helper methods (`canBeModified()`, `isActive()`, `isFinal()`) |
| **Null Safety** | Null checks before entity access; `Optional<T>` used in all repository return types |
| **Transaction Management** | `@Transactional` on write operations in `AuthController.register()` and `AuthController.getAllBarberUsers()` |
| **Secure Password Storage** | `BCryptPasswordEncoder` bean configured in `SecurityConfig` |
| **Stateless Sessions** | `SessionCreationPolicy.STATELESS` — no server-side session state; all auth via JWT |
| **CORS Configuration** | Explicit `CorsConfigurationSource` bean with allowed methods and headers |
| **Pessimistic Locking** | `@Lock(LockModeType.PESSIMISTIC_WRITE)` on `findByIdWithUserForUpdate` to prevent concurrent booking race conditions |
| **Lifecycle Hooks** | `@PreUpdate` on `User` and `Barber` entities to auto-update `updatedAt` timestamp |
| **Circular Reference Prevention** | `@JsonIgnore` on bidirectional relationships (`Barber.appointments`, `Customer.appointments`, `Service.barbers`) |
| **Custom JSON Properties** | `@JsonProperty` on `Customer` to expose `userId`, `userEmail`, `userFullName` without serializing the full `User` object |

### Frontend (React / JavaScript)

| Practice | Implementation |
|---|---|
| **React Hooks** | `useState`, custom `useAuth` hook for authentication state management |
| **Component Separation** | Pages organized by role: `Admin/`, `Barber/`, `Customer/`, `Auth/` |
| **Centralized API Layer** | `api.js` — single Axios instance with base URL, request interceptor (attach JWT), response interceptor (handle 401/403 and token expiry) |
| **JWT Decode on Frontend** | `jwt-decode` library used to extract `id`, `email`, `role` from token without a server round-trip |
| **Persistent Auth State** | JWT stored in `localStorage`; `getInitialAuthState()` reads and validates token on page load |
| **Role-Based Routing** | React Router DOM v7 with role-based redirect after login |
| **ESLint** | Configured with `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` |
| **RESTful API Design** | All endpoints follow REST conventions: `GET` for reads, `POST` for creates, `PUT` for updates, `DELETE` for deletes |

---

## 2.5 Key Features Implemented

| Feature | Description | Key Files |
|---|---|---|
| **OTP Two-Factor Authentication** | Login requires email + password (Step 1), then a 6-digit OTP with 10-minute TTL (Step 2). OTP stored in `ConcurrentHashMap` for thread safety. | `OtpService.java`, `AuthController.java`, `Login.jsx` |
| **JWT Role-Based Authorization** | JWT token carries `id`, `email`, and `roles` claims. Frontend decodes token to determine dashboard routing. Backend validates token on every request via `JwtAuthenticationFilter`. | `JwtUtil.java`, `JwtAuthenticationFilter.java`, `useAuth.js` |
| **Appointment Booking with Conflict Detection** | Before creating an appointment, `findOverlappingAppointments()` checks for any existing barber bookings that overlap the requested time window. | `AppointmentRepository.java`, `AppointmentController.java`, `CustomerBooking.jsx` |
| **Appointment Status Lifecycle** | Appointments progress through: PENDING → SCHEDULED → CONFIRMED → IN_PROGRESS → COMPLETED (or CANCELLED / NO_SHOW). Status transitions are validated via `canBeModified()` and `isFinal()` helpers. | `AppointmentStatus.java`, `AppointmentController.java` |
| **Loyalty Points System** | `Customer.loyaltyPoints` is incremented when an appointment reaches COMPLETED status. Customers can view their points on the `LoyaltyStatus.jsx` page. | `Customer.java`, `CustomerController.java`, `LoyaltyStatus.jsx` |
| **Barber Schedule Management** | Barbers can view their assigned appointments, update statuses, and manage their availability flag (`isAvailable`). | `BarberSchedule.jsx`, `BarberController.java` |
| **Service Catalog** | Admin can create, update, and deactivate services. Services have name, description, price, and duration. Services are linked to barbers via a MANY-TO-MANY join table (`barber_services`). | `Service.java`, `ServiceController.java`, `ServiceCatalog.jsx` |
| **Rwanda Location Hierarchy** | Full administrative location tree (Province → District → Sector → Cell → Village) stored as a self-referencing `Location` entity. Used for barber and customer address profiling. | `Location.java`, `LocationRepository.java`, `LocationPicker.jsx` |
| **Admin User Management** | Admin can view all users, change roles, and manage barber/customer profiles. | `AdminController.java`, `UserManagement.jsx` |
| **Barber Registration** | Users with BARBER role automatically get a `Barber` profile created on registration. Barbers can update specialization, license number, and years of experience. | `AuthController.java`, `BarberRegister.jsx` |

---


---

# Phase 3: Docker and Version Control

## 3.1 Containerization with Docker

### What is Containerization?

Containerization is a lightweight form of virtualization that packages an application together with all of its dependencies — runtime, libraries, configuration files, and environment variables — into a single, portable unit called a **container**. Unlike traditional virtual machines, containers share the host operating system kernel, making them significantly faster to start and more resource-efficient.

**Docker** is the industry-standard containerization platform. It uses a `Dockerfile` to define how an image is built, and `docker-compose.yml` to orchestrate multi-container applications (e.g., running the backend, frontend, and database together as a single stack).

### Why Docker for BMS?

| Benefit | Application to BMS |
|---|---|
| **Environment Consistency** | The Spring Boot backend runs identically on a developer's laptop, a CI/CD pipeline, and a production server |
| **Dependency Isolation** | PostgreSQL 17, Java 21, and Node.js are all isolated — no version conflicts on the host machine |
| **One-Command Startup** | `docker-compose up` starts the entire BMS stack (backend + frontend + database) |
| **Portability** | The BMS image can be pushed to Docker Hub or AWS ECR and deployed anywhere |
| **Reproducibility** | Every team member and deployment environment uses the exact same image |

---

### Dockerfile — Backend (Spring Boot)

This Dockerfile uses a **multi-stage build** to keep the final image small. The first stage compiles the Java application using Maven; the second stage runs only the compiled JAR using a slim JRE image.

```dockerfile
# ============================================================
# Stage 1: Build the Spring Boot application with Maven
# ============================================================
FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /app

# Copy Maven wrapper and POM first (layer caching — only re-downloads
# dependencies when pom.xml changes)
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Download dependencies (cached layer)
RUN ./mvnw dependency:go-offline -B

# Copy source code and build the JAR
COPY src ./src
RUN ./mvnw clean package -DskipTests -B

# ============================================================
# Stage 2: Run the application with a minimal JRE image
# ============================================================
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Create a non-root user for security
RUN addgroup -S bmsgroup && adduser -S bmsuser -G bmsgroup

# Copy the compiled JAR from the builder stage
COPY --from=builder /app/target/BarberManagementSystem-0.0.1-SNAPSHOT.jar app.jar

# Change ownership to non-root user
RUN chown bmsuser:bmsgroup app.jar

USER bmsuser

# Expose the Spring Boot default port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

# Run the application
ENTRYPOINT ["java", "-jar", "app.jar"]
```

---

### Dockerfile — Frontend (React + Vite)

```dockerfile
# ============================================================
# Stage 1: Build the React application
# ============================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first (layer caching)
COPY BARBER-FRONTEND-main/package.json BARBER-FRONTEND-main/package-lock.json ./

# Install dependencies
RUN npm ci --frozen-lockfile

# Copy source code
COPY BARBER-FRONTEND-main/ .

# Build the production bundle
RUN npm run build

# ============================================================
# Stage 2: Serve with Nginx
# ============================================================
FROM nginx:alpine

# Copy the built React app to Nginx's web root
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom Nginx config for React Router (SPA fallback)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**nginx.conf** (required for React Router client-side routing):

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # Serve static assets with caching
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Proxy API requests to the Spring Boot backend
    location /api/ {
        proxy_pass http://backend:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # SPA fallback — all routes serve index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

### docker-compose.yml — Full Stack

This `docker-compose.yml` orchestrates all three services: PostgreSQL database, Spring Boot backend, and React frontend.

```yaml
version: "3.9"

services:

  # ============================================================
  # PostgreSQL 17 Database
  # ============================================================
  postgres:
    image: postgres:17-alpine
    container_name: bms-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: barber_management_db
      POSTGRES_USER: bms_user
      POSTGRES_PASSWORD: bms_secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - bms-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U bms_user -d barber_management_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  # ============================================================
  # Spring Boot Backend
  # ============================================================
  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: bms-backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/barber_management_db
      SPRING_DATASOURCE_USERNAME: bms_user
      SPRING_DATASOURCE_PASSWORD: bms_secure_password
      SPRING_JPA_HIBERNATE_DDL_AUTO: update
      SPRING_JPA_SHOW_SQL: "false"
      JWT_SECRET: bms-shineup-kigali-jwt-secret-key-2024-very-long-and-secure
      OTP_EXPIRY_MINUTES: "10"
      SERVER_PORT: "8080"
    ports:
      - "8080:8080"
    networks:
      - bms-network
    healthcheck:
      test: ["CMD-SHELL", "wget --no-verbose --tries=1 --spider http://localhost:8080/api/services || exit 1"]
      interval: 30s
      timeout: 10s
      start_period: 60s
      retries: 3

  # ============================================================
  # React Frontend (Nginx)
  # ============================================================
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    container_name: bms-frontend
    restart: unless-stopped
    depends_on:
      backend:
        condition: service_healthy
    ports:
      - "80:80"
    networks:
      - bms-network

# ============================================================
# Volumes and Networks
# ============================================================
volumes:
  postgres_data:
    driver: local

networks:
  bms-network:
    driver: bridge
```

### Running the Full Stack with Docker

```bash
# Build and start all services in detached mode
docker-compose up --build -d

# View running containers
docker-compose ps

# View backend logs
docker-compose logs -f backend

# Stop all services
docker-compose down

# Stop and remove volumes (full reset including database)
docker-compose down -v
```

---

## 3.2 Version Control with Git

### What is Version Control?

Version Control is the practice of tracking and managing changes to source code over time. A **Version Control System (VCS)** records every modification to the codebase, who made it, and when — enabling teams to collaborate, review history, revert mistakes, and maintain parallel lines of development through branching.

**Git** is the world's most widely used distributed VCS. Unlike centralized systems, every developer has a full copy of the repository history on their local machine. Git is the foundation of platforms like GitHub, GitLab, and Bitbucket.

### Why Git for BMS?

| Benefit | Application to BMS |
|---|---|
| **History Tracking** | Every feature addition, bug fix, and refactor is recorded with a commit message |
| **Branching** | Feature branches (`feature/otp-login`, `feature/loyalty-points`) allow parallel development without breaking the main codebase |
| **Collaboration** | Multiple developers can work on backend and frontend simultaneously |
| **Rollback** | If a deployment breaks, `git revert` or `git reset` can restore a working state |
| **Code Review** | Pull Requests on GitHub allow peer review before merging to `main` |

---

### Git Setup and Initial Commit

```bash
# 1. Initialize a new Git repository in the project root
git init

# 2. Set your identity (first-time setup)
git config user.name "ShineUp Developer"
git config user.email "dev@shineup.rw"

# 3. Check the current status of the working directory
git status

# 4. Stage all project files
git add .

# 5. Create the initial commit
git commit -m "feat: initial commit — Barber Management System (BMS) for ShineUp Barbershop"

# 6. Rename the default branch to 'main'
git branch -M main

# 7. Add the remote repository (GitHub example)
git remote add origin https://github.com/shineup-kigali/barber-management-system.git

# 8. Push to remote
git push -u origin main
```

---

### Recommended Branching Strategy

```bash
# Create and switch to a feature branch
git checkout -b feature/otp-authentication

# After development, stage and commit changes
git add src/main/java/au/ca/ac/rw/config/OtpService.java
git add src/main/java/au/ca/ac/rw/controller/AuthController.java
git commit -m "feat(auth): implement OTP two-factor authentication with 10-min TTL"

# Push the feature branch to remote
git push -u origin feature/otp-authentication

# Merge into main after review (on GitHub via Pull Request, or locally)
git checkout main
git merge feature/otp-authentication --no-ff -m "merge: OTP authentication feature"
git push origin main
```

---

### Recommended Commit Message Convention

Following the **Conventional Commits** specification:

```
<type>(<scope>): <short description>

Types:
  feat     — new feature
  fix      — bug fix
  docs     — documentation changes
  style    — formatting, no logic change
  refactor — code restructuring
  test     — adding or updating tests
  chore    — build process, dependency updates

Examples:
  feat(appointment): add overlap detection for barber scheduling
  fix(auth): resolve null pointer on OTP verification
  feat(loyalty): award points on appointment completion
  refactor(barber): extract barber profile logic to BarberProfileService
  docs: add API endpoint documentation to README
  chore(deps): update Spring Boot to 3.5.7
```

---

### .gitignore

The following `.gitignore` ensures that compiled artifacts, secrets, and IDE-specific files are not committed to the repository.

```gitignore
# ============================================================
# Java / Maven
# ============================================================
target/
*.class
*.jar
*.war
*.ear
*.log
.mvn/wrapper/maven-wrapper.jar

# ============================================================
# Spring Boot
# ============================================================
application-local.properties
application-prod.properties
*.env

# ============================================================
# Node.js / React
# ============================================================
BARBER-FRONTEND-main/node_modules/
BARBER-FRONTEND-main/dist/
BARBER-FRONTEND-main/.env
BARBER-FRONTEND-main/.env.local
BARBER-FRONTEND-main/.env.production

# ============================================================
# IDE / Editor
# ============================================================
.idea/
*.iml
.vscode/settings.json
.vscode/launch.json
*.swp
*.swo
.DS_Store
Thumbs.db

# ============================================================
# Docker
# ============================================================
.docker/

# ============================================================
# Secrets / Credentials
# ============================================================
*.pem
*.key
*.p12
secrets.yml
```

---


---

# Phase 4: Software Test Plan

## 4.1 Test Plan Overview

| Field | Details |
|---|---|
| **Project Name** | Barber Management System (BMS) |
| **Client** | ShineUp Barbershop, Kigali, Rwanda |
| **Version** | 1.0.0 |
| **Prepared By** | BMS Development Team |
| **Test Plan Type** | Comprehensive — Unit, Integration, System, UAT |
| **Target Release** | Production v1.0 |

### Objectives

1. Verify that all functional requirements identified in Phase 1 are correctly implemented.
2. Ensure the authentication flow (email/password + OTP) is secure and reliable.
3. Validate that appointment booking correctly detects and prevents scheduling conflicts.
4. Confirm that role-based access control restricts features appropriately for ADMIN, BARBER, and CUSTOMER roles.
5. Verify that loyalty points are correctly awarded and tracked.
6. Ensure the system handles edge cases and invalid inputs gracefully with appropriate error messages.
7. Validate the system's performance and stability under normal operating conditions.

---

## 4.2 Test Scope

### In Scope

- User registration and login (including OTP 2FA)
- Role-based access control (ADMIN, BARBER, CUSTOMER)
- Appointment booking, viewing, updating, and cancellation
- Appointment conflict detection
- Appointment status lifecycle management
- Barber profile management (specialization, availability, rating)
- Service catalog management (create, update, deactivate)
- Customer loyalty points tracking
- Rwanda location hierarchy (Province → Village)
- Admin user management
- JWT token generation, validation, and expiry handling
- API error handling and HTTP status codes
- Frontend routing and role-based redirects

### Out of Scope

- Email delivery (OTP is logged to console in the current prototype)
- Payment gateway integration
- Mobile application
- Load/stress testing beyond normal operating conditions
- Third-party integrations

---

## 4.3 Test Types

### Unit Testing

Unit tests verify individual components in isolation. In BMS, unit tests target:

- Service layer methods (e.g., `OtpService.generateAndStoreOtp()`, `OtpService.verifyOtp()`)
- Utility classes (e.g., `JwtUtil.generateToken()`, `JwtUtil.validateToken()`)
- Enum helper methods (e.g., `AppointmentStatus.canBeModified()`, `AppointmentStatus.isFinal()`)
- DTO mapping logic

**Framework:** JUnit 5 + Mockito (via `spring-boot-starter-test`)

```java
// Example: Unit test for OtpService
@ExtendWith(MockitoExtension.class)
class OtpServiceTest {

    @InjectMocks
    private OtpService otpService;

    @Test
    void generateAndStoreOtp_shouldReturnSixDigitCode() {
        String otp = otpService.generateAndStoreOtp("test@shineup.rw");
        assertNotNull(otp);
        assertEquals(6, otp.length());
        assertTrue(otp.matches("\\d{6}"));
    }

    @Test
    void verifyOtp_withValidOtp_shouldReturnTrue() {
        String otp = otpService.generateAndStoreOtp("test@shineup.rw");
        assertTrue(otpService.verifyOtp("test@shineup.rw", otp));
    }

    @Test
    void verifyOtp_withInvalidOtp_shouldReturnFalse() {
        otpService.generateAndStoreOtp("test@shineup.rw");
        assertFalse(otpService.verifyOtp("test@shineup.rw", "000000"));
    }

    @Test
    void verifyOtp_shouldBeSingleUse() {
        String otp = otpService.generateAndStoreOtp("test@shineup.rw");
        assertTrue(otpService.verifyOtp("test@shineup.rw", otp));
        // Second use of same OTP should fail
        assertFalse(otpService.verifyOtp("test@shineup.rw", otp));
    }
}
```

---

### Integration Testing

Integration tests verify that multiple components work correctly together — particularly the interaction between controllers, repositories, and the database.

**Framework:** Spring Boot Test (`@SpringBootTest`) + H2 in-memory database

```java
// Example: Integration test for AppointmentController
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AppointmentControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void bookAppointment_withValidData_shouldReturn201() throws Exception {
        String requestBody = """
            {
                "barberId": 1,
                "customerId": 1,
                "serviceId": 1,
                "appointmentDate": "2025-12-01T10:00:00.000Z",
                "notes": "First visit"
            }
            """;

        mockMvc.perform(post("/api/appointments")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + validJwtToken)
                .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    void bookAppointment_withConflictingSlot_shouldReturn409() throws Exception {
        // First booking
        // ... (setup existing appointment)

        // Attempt overlapping booking
        mockMvc.perform(post("/api/appointments")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + validJwtToken)
                .content(overlappingRequestBody))
                .andExpect(status().isConflict());
    }
}
```

---

### System Testing

System testing validates the complete, integrated system against the functional requirements. Tests are executed against the full running application (Spring Boot + PostgreSQL).

**Approach:** Manual testing via Postman API collection + React frontend browser testing.

---

### User Acceptance Testing (UAT)

UAT is conducted with actual ShineUp Barbershop staff to verify the system meets real-world business needs.

**Participants:**
- ShineUp Barbershop Manager (Admin role)
- 2 Barbers (Barber role)
- 3 Customers (Customer role)

**UAT Scenarios:**
1. Manager registers a new barber and assigns services.
2. Customer registers, logs in with OTP, and books an appointment.
3. Barber views their schedule and marks an appointment as In Progress, then Completed.
4. Customer checks their loyalty points after a completed appointment.
5. Manager views all appointments and updates a status.

---

## 4.4 Test Cases

### Authentication Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-AUTH-01 | Successful Login (Step 1) | User exists with email `admin@shineup.rw` | POST `/api/auth/login` with valid email and password | HTTP 200; response body contains `"OTP sent"` message | High |
| TC-AUTH-02 | Login with Wrong Password | User exists | POST `/api/auth/login` with correct email, wrong password | HTTP 401; `"Invalid email or password"` | High |
| TC-AUTH-03 | Login with Non-Existent Email | — | POST `/api/auth/login` with unregistered email | HTTP 401; `"Invalid email or password"` | High |
| TC-AUTH-04 | Login with Missing Email | — | POST `/api/auth/login` with empty email field | HTTP 400; `"Email is required"` | Medium |
| TC-AUTH-05 | OTP Verification — Valid OTP | OTP generated in TC-AUTH-01 | POST `/api/auth/verify-otp` with correct OTP | HTTP 200; response contains `token`, `role`, `email`, `fullName` | High |
| TC-AUTH-06 | OTP Verification — Invalid OTP | OTP generated | POST `/api/auth/verify-otp` with wrong OTP code | HTTP 401; `"Invalid or expired OTP code"` | High |
| TC-AUTH-07 | OTP is Single-Use | OTP verified once | POST `/api/auth/verify-otp` with same OTP again | HTTP 401; OTP rejected on second use | High |
| TC-AUTH-08 | JWT Token Contains Role | Successful login | Decode JWT from TC-AUTH-05 | Token payload contains `roles` claim with correct role (ADMIN/BARBER/CUSTOMER) | High |

---

### Registration Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-REG-01 | Register New Customer | Email not in use | POST `/api/auth/register` with valid email, password, role=CUSTOMER | HTTP 201; user created; `Customer` profile auto-created | High |
| TC-REG-02 | Register New Barber | Email not in use | POST `/api/auth/register` with valid email, password, role=BARBER | HTTP 201; user created; `Barber` profile auto-created with default values | High |
| TC-REG-03 | Register with Duplicate Email | Email already registered | POST `/api/auth/register` with existing email | HTTP 409; `"User already exists with email: ..."` | High |
| TC-REG-04 | Register with Missing Password | — | POST `/api/auth/register` without password field | HTTP 400; `"Email and password are required"` | Medium |
| TC-REG-05 | Register with Invalid Role | — | POST `/api/auth/register` with role=`SUPERUSER` | HTTP 400; `"Invalid role: SUPERUSER"` | Medium |

---

### Appointment Booking Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-APPT-01 | Book Appointment — Valid | Customer, Barber, and Service exist; time slot is free | POST `/api/appointments` with valid barberId, customerId, serviceId, appointmentDate | HTTP 201; appointment created with status `PENDING` | High |
| TC-APPT-02 | Book Appointment — Conflicting Slot | Barber already has appointment at same time | POST `/api/appointments` with overlapping time window | HTTP 409 or 400; conflict error message | High |
| TC-APPT-03 | Book Appointment — Invalid Barber ID | — | POST `/api/appointments` with non-existent barberId | HTTP 404; `"Barber not found"` | High |
| TC-APPT-04 | Book Appointment — Invalid Service ID | — | POST `/api/appointments` with non-existent serviceId | HTTP 404; `"Service not found"` | High |
| TC-APPT-05 | View Customer Appointments | Customer has existing appointments | GET `/api/appointments/customer/{customerId}` | HTTP 200; list of appointments with barber, service, and status details | High |
| TC-APPT-06 | View Barber Appointments | Barber has existing appointments | GET `/api/appointments/barber/{barberId}` | HTTP 200; list of appointments ordered by date descending | High |
| TC-APPT-07 | Cancel Appointment | Appointment in PENDING or SCHEDULED status | PUT `/api/appointments/{id}/status` with status=CANCELLED | HTTP 200; appointment status updated to CANCELLED | High |
| TC-APPT-08 | Cancel Completed Appointment | Appointment in COMPLETED status | PUT `/api/appointments/{id}/status` with status=CANCELLED | HTTP 400; cannot modify a final status | Medium |

---

### Appointment Status Update Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-STATUS-01 | Update Status: PENDING → SCHEDULED | Appointment in PENDING | PUT `/api/appointments/{id}/status` with status=SCHEDULED | HTTP 200; status updated | High |
| TC-STATUS-02 | Update Status: SCHEDULED → IN_PROGRESS | Appointment in SCHEDULED | PUT `/api/appointments/{id}/status` with status=IN_PROGRESS | HTTP 200; status updated | High |
| TC-STATUS-03 | Update Status: IN_PROGRESS → COMPLETED | Appointment in IN_PROGRESS | PUT `/api/appointments/{id}/status` with status=COMPLETED | HTTP 200; status updated; loyalty points awarded to customer | High |
| TC-STATUS-04 | Update Status: COMPLETED → PENDING | Appointment in COMPLETED | PUT `/api/appointments/{id}/status` with status=PENDING | HTTP 400; `"Cannot modify a completed appointment"` | High |
| TC-STATUS-05 | Update Status with Invalid Value | Any appointment | PUT `/api/appointments/{id}/status` with status=`UNKNOWN` | HTTP 400; `"Invalid appointment status: UNKNOWN"` | Medium |

---

### Admin User Management Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-ADMIN-01 | View All Users | Admin logged in | GET `/api/admin/users` with Admin JWT | HTTP 200; list of all users with roles | High |
| TC-ADMIN-02 | View All Users — Unauthorized | Customer JWT used | GET `/api/admin/users` with Customer JWT | HTTP 403; access denied | High |
| TC-ADMIN-03 | Update User Role | Admin logged in; target user exists | PUT `/api/admin/users/{id}/role` with new role | HTTP 200; user role updated | High |
| TC-ADMIN-04 | Delete User | Admin logged in; target user exists | DELETE `/api/admin/users/{id}` | HTTP 200 or 204; user removed | Medium |
| TC-ADMIN-05 | View All Appointments (Admin) | Admin logged in | GET `/api/appointments` with Admin JWT | HTTP 200; all appointments in system | High |

---

### Loyalty Points Test Cases

| TC ID | Test Case | Preconditions | Test Steps | Expected Result | Priority |
|---|---|---|---|---|---|
| TC-LOYAL-01 | Points Awarded on Completion | Appointment in IN_PROGRESS | Update appointment status to COMPLETED | Customer's `loyaltyPoints` incremented | High |
| TC-LOYAL-02 | View Loyalty Points | Customer logged in | GET `/api/customers/me` or loyalty endpoint | HTTP 200; response includes current `loyaltyPoints` value | High |
| TC-LOYAL-03 | Points Not Awarded on Cancellation | Appointment in PENDING | Update appointment status to CANCELLED | Customer's `loyaltyPoints` unchanged | Medium |

---

## 4.5 Test Environment

### Backend Test Environment

| Component | Details |
|---|---|
| **Operating System** | Ubuntu 22.04 LTS / Windows 11 |
| **Java Version** | OpenJDK 21 |
| **Build Tool** | Maven 3.9+ (via `./mvnw`) |
| **Test Database** | H2 in-memory (activated via `@ActiveProfiles("test")`) |
| **Test Framework** | JUnit 5 + Mockito + Spring Boot Test |
| **API Testing Tool** | Postman v11 / curl |
| **Spring Boot Profile** | `test` (H2) for unit/integration; `dev` (H2) for local; `prod` (PostgreSQL) for system/UAT |

### Frontend Test Environment

| Component | Details |
|---|---|
| **Node.js Version** | 20 LTS |
| **Package Manager** | npm |
| **Browser** | Google Chrome 125+ / Mozilla Firefox 127+ |
| **Dev Server** | Vite (rolldown-vite 7.2.5) on `http://localhost:5173` |
| **Backend URL** | `http://localhost:8080/api` |

### System / UAT Test Environment

| Component | Details |
|---|---|
| **Backend** | Spring Boot running on `http://localhost:8080` |
| **Frontend** | React SPA running on `http://localhost:5173` (dev) or `http://localhost:80` (Docker) |
| **Database** | PostgreSQL 17 on `localhost:5432`, database `barber_management_db` |
| **Test Data** | Pre-seeded: 1 Admin user, 2 Barber users, 3 Customer users, 5 Services |

### Test Data Setup

```sql
-- Seed Admin user
INSERT INTO users (email, password, role, full_name, phone_number)
VALUES ('admin@shineup.rw', 'Admin@123', 'ADMIN', 'ShineUp Admin', '+250788000001');

-- Seed Barber user
INSERT INTO users (email, password, role, full_name, phone_number)
VALUES ('barber1@shineup.rw', 'Barber@123', 'BARBER', 'Jean Pierre', '+250788000002');

-- Seed Customer user
INSERT INTO users (email, password, role, full_name, phone_number)
VALUES ('customer1@shineup.rw', 'Customer@123', 'CUSTOMER', 'Alice Uwase', '+250788000003');

-- Seed Services
INSERT INTO services (name, description, price, duration_minutes, is_active)
VALUES
  ('Classic Haircut', 'Standard haircut with scissors and clippers', 3000.00, 30, true),
  ('Beard Trim', 'Precision beard shaping and trimming', 2000.00, 20, true),
  ('Hair Wash & Cut', 'Shampoo, condition, and haircut', 4500.00, 45, true),
  ('Kids Haircut', 'Haircut for children under 12', 2500.00, 25, true),
  ('Full Grooming Package', 'Haircut + beard trim + hot towel', 7000.00, 60, true);
```

---

## 4.6 Pass / Fail Criteria

### Pass Criteria

A test case is considered **PASSED** when all of the following conditions are met:

| # | Criterion |
|---|---|
| 1 | The API returns the expected HTTP status code (200, 201, 400, 401, 403, 404, 409, etc.) |
| 2 | The response body contains the expected fields and values as defined in the test case |
| 3 | The database state reflects the expected change (record created, updated, or deleted) |
| 4 | No unhandled exceptions or stack traces appear in the server logs |
| 5 | The frontend renders the correct UI state (success message, error message, redirect) |
| 6 | Role-based access control correctly allows or denies the operation |
| 7 | Appointment conflict detection prevents double-booking |
| 8 | Loyalty points are correctly incremented on appointment completion |

### Fail Criteria

A test case is considered **FAILED** when any of the following occur:

| # | Criterion |
|---|---|
| 1 | The API returns an unexpected HTTP status code |
| 2 | The response body is missing required fields or contains incorrect values |
| 3 | The database state does not reflect the expected change |
| 4 | An unhandled exception (500 Internal Server Error) is returned |
| 5 | A security bypass occurs (e.g., a CUSTOMER accesses an ADMIN endpoint) |
| 6 | A double-booking is created despite an overlapping appointment existing |
| 7 | The frontend crashes, shows a blank page, or displays incorrect data |
| 8 | JWT token validation fails for a valid, non-expired token |

### Defect Severity Classification

| Severity | Definition | Example |
|---|---|---|
| **Critical** | System is unusable; core feature completely broken | Login returns 500; appointments cannot be created |
| **High** | Major feature broken; workaround not available | Conflict detection not working; double-bookings possible |
| **Medium** | Feature partially broken; workaround exists | Loyalty points not updating; barber availability flag not saving |
| **Low** | Minor UI issue; no functional impact | Typo in error message; incorrect date format displayed |

### Overall Test Completion Criteria

The BMS v1.0 release is approved for production deployment when:

- 100% of **Critical** and **High** priority test cases pass.
- At least 95% of **Medium** priority test cases pass.
- All identified **Critical** and **High** severity defects are resolved and re-tested.
- UAT sign-off is obtained from the ShineUp Barbershop manager.

---

*End of Project Compliance Report*

---

> **Document Information**
> Project: Barber Management System (BMS) | Client: ShineUp Barbershop, Kigali, Rwanda
> Tech Stack: Java 21 · Spring Boot 3.5.7 · React 19.2.0 · PostgreSQL 17 · JWT + OTP · Axios · Maven · Vite
> Phases: System Analysis & Design | Software Development Prototype | Docker & Version Control | Software Test Plan
