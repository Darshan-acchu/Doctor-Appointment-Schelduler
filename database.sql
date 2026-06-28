-- ============================================
-- Doctor Appointment Scheduler - Database Schema
-- SOA-Based Web Services Project
-- ============================================

CREATE DATABASE IF NOT EXISTS doctor_appointment_db;
USE doctor_appointment_db;

-- ============================================
-- CLINICS TABLE (Service Providers in SOA)
-- ============================================
CREATE TABLE IF NOT EXISTS clinics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(300),
    phone VARCHAR(20),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    specialty VARCHAR(100),
    description TEXT,
    wsdl_endpoint VARCHAR(300),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- DOCTORS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS doctors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clinic_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    specialty VARCHAR(100),
    qualification VARCHAR(200),
    experience_years INT DEFAULT 0,
    consultation_fee DECIMAL(10,2) DEFAULT 0.00,
    bio TEXT,
    available_days VARCHAR(100) DEFAULT 'Mon,Tue,Wed,Thu,Fri',
    slot_duration_minutes INT DEFAULT 30,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
);

-- ============================================
-- PATIENTS TABLE (Service Consumers in SOA)
-- ============================================
CREATE TABLE IF NOT EXISTS patients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    gender ENUM('Male','Female','Other'),
    address TEXT,
    blood_group VARCHAR(5),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TIME SLOTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS time_slots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_booked BOOLEAN DEFAULT FALSE,
    is_blocked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_slot (doctor_id, slot_date, start_time)
);

-- ============================================
-- APPOINTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_uuid VARCHAR(50) UNIQUE NOT NULL,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    clinic_id INT NOT NULL,
    slot_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status ENUM('pending','confirmed','cancelled','completed') DEFAULT 'pending',
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
    FOREIGN KEY (slot_id) REFERENCES time_slots(id) ON DELETE CASCADE
);

-- ============================================
-- SERVICE REGISTRY TABLE (UDDI-like for SOA)
-- ============================================
CREATE TABLE IF NOT EXISTS service_registry (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clinic_id INT NOT NULL,
    service_name VARCHAR(200) NOT NULL,
    service_type VARCHAR(100) DEFAULT 'AppointmentBooking',
    wsdl_url VARCHAR(500),
    endpoint_url VARCHAR(500),
    description TEXT,
    is_published BOOLEAN DEFAULT TRUE,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
);

-- ============================================
-- SEED DATA - Sample Clinics
-- ============================================
INSERT INTO clinics (name, address, phone, email, password, specialty, description, wsdl_endpoint) VALUES
('Apollo Health Clinic', '123 MG Road, Belagavi, Karnataka', '0831-2456789', 'apollo@clinic.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Multi-Specialty', 'Premier multi-specialty clinic in Belagavi', 'http://localhost:5000/api/wsdl/1'),
('City Care Hospital', '45 Station Road, Belagavi', '0831-2567890', 'citycare@clinic.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'General Practice', 'Trusted general healthcare provider', 'http://localhost:5000/api/wsdl/2'),
('LifeLine Diagnostics', '78 College Road, Belagavi', '0831-2678901', 'lifeline@clinic.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Diagnostics & Pathology', 'Advanced diagnostic and pathology center', 'http://localhost:5000/api/wsdl/3');

-- ============================================
-- SEED DATA - Sample Doctors
-- ============================================
INSERT INTO doctors (clinic_id, name, specialty, qualification, experience_years, consultation_fee, bio, available_days) VALUES
(1, 'Dr. Rajesh Kumar', 'Cardiology', 'MBBS, MD (Cardiology)', 15, 500.00, 'Senior cardiologist with 15 years experience', 'Mon,Tue,Wed,Thu,Fri'),
(1, 'Dr. Priya Sharma', 'Pediatrics', 'MBBS, DCH', 10, 400.00, 'Expert pediatrician specializing in child healthcare', 'Mon,Wed,Fri,Sat'),
(2, 'Dr. Anil Patel', 'General Medicine', 'MBBS, MD', 12, 300.00, 'Experienced general physician', 'Mon,Tue,Wed,Thu,Fri,Sat'),
(2, 'Dr. Sunita Rao', 'Gynecology', 'MBBS, MS (OBG)', 8, 450.00, 'Specialist in women\'s health and gynecology', 'Tue,Thu,Sat'),
(3, 'Dr. Vikram Nair', 'Orthopedics', 'MBBS, MS (Ortho)', 14, 550.00, 'Bone and joint specialist', 'Mon,Wed,Fri'),
(3, 'Dr. Meena Joshi', 'Dermatology', 'MBBS, MD (Derma)', 9, 400.00, 'Skin and hair specialist', 'Mon,Tue,Thu,Fri');

-- ============================================
-- SEED DATA - Service Registry (SOA)
-- ============================================
INSERT INTO service_registry (clinic_id, service_name, service_type, wsdl_url, endpoint_url, description) VALUES
(1, 'Apollo Appointment Booking Service', 'AppointmentBooking', 'http://localhost:5000/api/wsdl/1', 'http://localhost:5000/api/appointments', 'Book appointments at Apollo Health Clinic'),
(2, 'CityCare Scheduling Service', 'AppointmentBooking', 'http://localhost:5000/api/wsdl/2', 'http://localhost:5000/api/appointments', 'Book appointments at City Care Hospital'),
(3, 'LifeLine Booking Service', 'AppointmentBooking', 'http://localhost:5000/api/wsdl/3', 'http://localhost:5000/api/appointments', 'Book appointments at LifeLine Diagnostics');

-- Sample patient (password: password)
INSERT INTO patients (name, email, password, phone, gender) VALUES
('Test Patient', 'patient@test.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543210', 'Male');
