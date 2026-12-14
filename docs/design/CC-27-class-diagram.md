# ChronoCare -- Class Diagram (CC-27)

## 1. Overview

This document describes the main classes and relationships of the
ChronoCare appointment management system. It represents the system's
object-oriented structure, including user roles, appointment management,
doctor availability, scheduling, slot allocation and notifications.

The diagram is intended to support the requirements and database design
documentation.

## 2. Classes

### 2.1 User (Abstract Class)

**Attributes** - `userId : Int` - `fullName : String` -
`email : String` - `passwordHash : String` - `phone : String` -
`role : Role` - `isActive : Boolean` - `createdAt : DateTime`

**Methods** - `register() : void` - `login() : Boolean` -
`logout() : void` - `updateProfile() : void` - `changePassword() : void`

`User` is the abstract parent class for Patient, Doctor, Receptionist
and Administrator.

### 2.2 Patient

**Attributes** - `dateOfBirth : Date` - `gender : String` -
`address : String` - `emergencyContact : String`

**Methods** - `bookAppointment(doctor, slot) : Appointment` -
`cancelAppointment(id) : void` -
`viewAppointments() : List<Appointment>`

### 2.3 Doctor

**Attributes** - `licenseNo : String` - `consultationFee : Decimal` -
`bio : String`

**Methods** - `setAvailability(schedule) : void` -
`viewSchedule(date) : List<Appointment>` -
`completeAppointment(id) : void`

### 2.4 Receptionist

**Attributes** - `employeeId : String`

**Methods** - `registerPatient() : Patient` -
`confirmAppointment(id) : void` -
`rescheduleAppointment(id, slot) : void` - `recordNoShow(id) : void`

### 2.5 Administrator

**Attributes** - `employeeId : String`

**Methods** - `manageUsers() : void` -
`manageSpecializations() : void` - `generateReports() : Report`

### 2.6 Appointment

**Attributes** - `id : Int` - `reference : String` - `patientId : Int` -
`timeSlotId : Int` - `serviceId : Int` - `consultationTypeId : Int` -
`status : AppointmentStatus` - `reason : String` -
`createdAt : DateTime` - `confirmedAt : DateTime?` -
`cancelledAt : DateTime?`

**Methods** - `confirm() : void` - `reschedule(date, slot) : void` -
`cancel(reason) : void` - `complete() : void`

### 2.7 DoctorAvailability

**Attributes** - `availabilityId : Int` - `dayOfWeek : Int` -
`startTime : Time` - `endTime : Time` - `slotMinutes : Int`

**Methods** - `generateSlots(date) : List<TimeSlot>` -
`isSlotFree(date, time) : Boolean`

### 2.8 Specialization

**Attributes** - `specializationId : Int` - `name : String` -
`description : String`

**Methods** - `update(name, description) : void`

### 2.9 Session

**Attributes** - `sessionId : Int` - `doctorId : Int` -
`startsAt : DateTime` - `endsAt : DateTime`

**Methods** - `generateTimeSlots() : List<TimeSlot>`

### 2.10 TimeSlot

**Attributes** - `id : Int` - `sessionId : Int` -
`startsAt : DateTime` - `endsAt : DateTime` - `isActive : Boolean` -
`createdAt : DateTime`

**Methods** - `isAvailable() : Boolean`

### 2.11 SlotAllocation

**Attributes** - `id : Int` - `appointmentId : Int` -
`timeSlotId : Int` - `allocatedAt : DateTime`

**Methods** - `allocate() : void` - `release() : void`

### 2.12 Notification

**Attributes** - `notificationId : Int` - `type : String` -
`message : String` - `sentAt : DateTime` - `isRead : Boolean`

**Methods** - `send() : void` - `markAsRead() : void`

## 3. Enumerations

### 3.1 Role

-   `PATIENT`
-   `DOCTOR`
-   `RECEPTIONIST`
-   `ADMIN`

### 3.2 AppointmentStatus

-   `PENDING`
-   `CONFIRMED`
-   `RESCHEDULED`
-   `CANCELLED`
-   `COMPLETED`

## 4. Relationships and Multiplicities

  -----------------------------------------------------------------------
  Relationship            Multiplicity            Description
  ----------------------- ----------------------- -----------------------
  User -- Patient         Inheritance             Patient extends User.

  User -- Doctor          Inheritance             Doctor extends User.

  User -- Receptionist    Inheritance             Receptionist extends
                                                  User.

  User -- Administrator   Inheritance             Administrator extends
                                                  User.

  Patient -- Appointment  1 to 0..\*              A patient can have
                                                  multiple appointments.
                                                  Each appointment
                                                  belongs to one patient.

  Doctor -- Appointment   1 to 0..\*              A doctor can manage
                                                  multiple appointments.
                                                  Each appointment is
                                                  associated with one
                                                  doctor.

  Receptionist --         0..1 to 0..\*           A receptionist may
  Appointment                                     handle multiple
                                                  appointments. An
                                                  appointment may be
                                                  handled by zero or one
                                                  receptionist.

  Doctor --               1 to 0..\*              A doctor can have
  DoctorAvailability                              multiple availability
                                                  records.

  Doctor --               1 to 0..\*              A specialization can be
  Specialization                                  associated with
                                                  multiple doctors; each
                                                  doctor is associated
                                                  with one specialization
                                                  in this model.

  Doctor -- Session       1 to 0..\*              A doctor can have
                                                  multiple sessions.

  Session -- TimeSlot     1 to 0..\*              A session can contain
                                                  multiple time slots.
                                                  Each time slot belongs
                                                  to one session.

  TimeSlot -- Appointment 1 to 0..\*              A time slot can be
                                                  referenced by multiple
                                                  appointments over time,
                                                  subject to allocation
                                                  and booking
                                                  constraints.

  Appointment --          1 to 0..1               An appointment may have
  SlotAllocation                                  zero or one slot
                                                  allocation.

  TimeSlot --             1 to 0..1               A time slot may have
  SlotAllocation                                  zero or one active
                                                  allocation under the
                                                  intended allocation
                                                  model.

  Appointment --          1 to 0..\*              An appointment can
  Notification                                    generate multiple
                                                  notifications.

  User -- Role            Uses enumeration        User uses the Role
                                                  enumeration.

  Appointment --          Uses enumeration        Appointment uses the
  AppointmentStatus                               AppointmentStatus
                                                  enumeration.
  -----------------------------------------------------------------------

## 5. Design Notes

1.  `User` is modelled as an abstract class to represent the common
    attributes and behaviours shared by the four user roles.
2.  The role enumeration defines the supported user roles.
3.  Appointment status is represented using an enumeration to maintain a
    consistent set of appointment states.
4.  Doctor sessions are used to organise working periods, while time
    slots represent individual bookable periods within those sessions.
5.  `SlotAllocation` represents the relationship between an appointment
    and its allocated time slot. Allocation constraints must prevent two
    active appointments from occupying the same slot.
6.  Notifications are associated with appointments so that
    booking-related events can generate relevant messages.
7.  The design supports appointment creation, confirmation,
    rescheduling, cancellation and completion.

## 6. Scope and Consistency Notes

This document describes the class diagram supplied for CC-27. It should
not be treated as confirmation that every class, attribute or method
exactly matches the implemented database schema.

In particular, the following items require reconciliation against the
approved requirements, CC-26 database design and current Prisma schema
before final approval:

-   The diagram uses `DoctorAvailability`, whereas the current database
    design includes `AvailabilityBlock`.
-   The diagram includes `Specialization`, `serviceId` and
    `consultationTypeId`; their exact implementation and relationships
    should be verified against the current schema.
-   The diagram includes `recordNoShow()` even though the agreed
    appointment status list contains five statuses and does not include
    `NO_SHOW`. A no-show may need to be represented as a separate
    attendance outcome rather than an appointment status.
-   The `TimeSlot` and `SlotAllocation` multiplicities should be checked
    against the actual database constraints and the handling of
    historical allocations.
-   The notification relationship and attributes should be checked
    against the current `Notification` model.
-   The diagram's `User` inheritance structure is a conceptual
    object-oriented representation and should not automatically be
    interpreted as the physical database inheritance strategy.

Any changes required to resolve these differences should be recorded in
the relevant design documentation and reviewed before the CC-27 diagram
is approved.

## 7. Reference Diagram

The corresponding draw.io class diagram is maintained separately as the
visual representation of this document.
![UML class diagram](class-diagram.jpeg)
