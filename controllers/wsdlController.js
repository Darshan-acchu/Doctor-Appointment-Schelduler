const db = require('../config/db');

// Generate WSDL for a clinic (SOA - Service Description)
const getWSDL = async (req, res) => {
  try {
    const [clinics] = await db.execute('SELECT * FROM clinics WHERE id = ? AND is_active = TRUE', [req.params.clinicId]);
    if (clinics.length === 0) return res.status(404).json({ success: false, message: 'Clinic not found.' });

    const clinic = clinics[0];
    const baseUrl = `http://localhost:5000`;

    const wsdl = `<?xml version="1.0" encoding="UTF-8"?>
<definitions name="AppointmentService"
  targetNamespace="http://appointment.soa.service/${clinic.id}"
  xmlns="http://schemas.xmlsoap.org/wsdl/"
  xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
  xmlns:tns="http://appointment.soa.service/${clinic.id}"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema">

  <!-- ===================== TYPES ===================== -->
  <types>
    <xsd:schema targetNamespace="http://appointment.soa.service/${clinic.id}">

      <xsd:element name="GetDoctorsRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="clinicId" type="xsd:int"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:element name="GetDoctorsResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="doctors" type="tns:DoctorList"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:complexType name="DoctorList">
        <xsd:sequence>
          <xsd:element name="doctor" type="tns:Doctor" minOccurs="0" maxOccurs="unbounded"/>
        </xsd:sequence>
      </xsd:complexType>

      <xsd:complexType name="Doctor">
        <xsd:sequence>
          <xsd:element name="id" type="xsd:int"/>
          <xsd:element name="name" type="xsd:string"/>
          <xsd:element name="specialty" type="xsd:string"/>
          <xsd:element name="consultationFee" type="xsd:decimal"/>
          <xsd:element name="availableDays" type="xsd:string"/>
        </xsd:sequence>
      </xsd:complexType>

      <xsd:element name="GetAvailableSlotsRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="doctorId" type="xsd:int"/>
          <xsd:element name="date" type="xsd:date"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:element name="GetAvailableSlotsResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="slots" type="tns:SlotList"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:complexType name="SlotList">
        <xsd:sequence>
          <xsd:element name="slot" type="tns:TimeSlot" minOccurs="0" maxOccurs="unbounded"/>
        </xsd:sequence>
      </xsd:complexType>

      <xsd:complexType name="TimeSlot">
        <xsd:sequence>
          <xsd:element name="id" type="xsd:int"/>
          <xsd:element name="startTime" type="xsd:string"/>
          <xsd:element name="endTime" type="xsd:string"/>
          <xsd:element name="isAvailable" type="xsd:boolean"/>
        </xsd:sequence>
      </xsd:complexType>

      <xsd:element name="BookAppointmentRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="patientId" type="xsd:int"/>
          <xsd:element name="doctorId" type="xsd:int"/>
          <xsd:element name="slotId" type="xsd:int"/>
          <xsd:element name="reason" type="xsd:string" minOccurs="0"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:element name="BookAppointmentResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="success" type="xsd:boolean"/>
          <xsd:element name="appointmentId" type="xsd:int" minOccurs="0"/>
          <xsd:element name="appointmentUUID" type="xsd:string" minOccurs="0"/>
          <xsd:element name="message" type="xsd:string"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:element name="CancelAppointmentRequest">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="appointmentId" type="xsd:int"/>
          <xsd:element name="patientId" type="xsd:int"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

      <xsd:element name="CancelAppointmentResponse">
        <xsd:complexType><xsd:sequence>
          <xsd:element name="success" type="xsd:boolean"/>
          <xsd:element name="message" type="xsd:string"/>
        </xsd:sequence></xsd:complexType>
      </xsd:element>

    </xsd:schema>
  </types>

  <!-- ===================== MESSAGES ===================== -->
  <message name="GetDoctorsInput">
    <part name="parameters" element="tns:GetDoctorsRequest"/>
  </message>
  <message name="GetDoctorsOutput">
    <part name="parameters" element="tns:GetDoctorsResponse"/>
  </message>

  <message name="GetAvailableSlotsInput">
    <part name="parameters" element="tns:GetAvailableSlotsRequest"/>
  </message>
  <message name="GetAvailableSlotsOutput">
    <part name="parameters" element="tns:GetAvailableSlotsResponse"/>
  </message>

  <message name="BookAppointmentInput">
    <part name="parameters" element="tns:BookAppointmentRequest"/>
  </message>
  <message name="BookAppointmentOutput">
    <part name="parameters" element="tns:BookAppointmentResponse"/>
  </message>

  <message name="CancelAppointmentInput">
    <part name="parameters" element="tns:CancelAppointmentRequest"/>
  </message>
  <message name="CancelAppointmentOutput">
    <part name="parameters" element="tns:CancelAppointmentResponse"/>
  </message>

  <!-- ===================== PORT TYPE ===================== -->
  <portType name="AppointmentServicePortType">

    <operation name="getDoctors">
      <documentation>Returns list of all active doctors at ${clinic.name}</documentation>
      <input message="tns:GetDoctorsInput"/>
      <output message="tns:GetDoctorsOutput"/>
    </operation>

    <operation name="getAvailableSlots">
      <documentation>Returns available time slots for a doctor on a given date</documentation>
      <input message="tns:GetAvailableSlotsInput"/>
      <output message="tns:GetAvailableSlotsOutput"/>
    </operation>

    <operation name="bookAppointment">
      <documentation>Books an appointment for a patient with a doctor</documentation>
      <input message="tns:BookAppointmentInput"/>
      <output message="tns:BookAppointmentOutput"/>
    </operation>

    <operation name="cancelAppointment">
      <documentation>Cancels an existing appointment</documentation>
      <input message="tns:CancelAppointmentInput"/>
      <output message="tns:CancelAppointmentOutput"/>
    </operation>

  </portType>

  <!-- ===================== BINDING ===================== -->
  <binding name="AppointmentServiceBinding" type="tns:AppointmentServicePortType">
    <soap:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/>

    <operation name="getDoctors">
      <soap:operation soapAction="${baseUrl}/api/soap/getDoctors"/>
      <input><soap:body use="literal"/></input>
      <output><soap:body use="literal"/></output>
    </operation>

    <operation name="getAvailableSlots">
      <soap:operation soapAction="${baseUrl}/api/soap/getAvailableSlots"/>
      <input><soap:body use="literal"/></input>
      <output><soap:body use="literal"/></output>
    </operation>

    <operation name="bookAppointment">
      <soap:operation soapAction="${baseUrl}/api/soap/bookAppointment"/>
      <input><soap:body use="literal"/></input>
      <output><soap:body use="literal"/></output>
    </operation>

    <operation name="cancelAppointment">
      <soap:operation soapAction="${baseUrl}/api/soap/cancelAppointment"/>
      <input><soap:body use="literal"/></input>
      <output><soap:body use="literal"/></output>
    </operation>

  </binding>

  <!-- ===================== SERVICE ===================== -->
  <service name="${clinic.name.replace(/\s+/g, '')}AppointmentService">
    <documentation>
      Clinic: ${clinic.name}
      Address: ${clinic.address || 'N/A'}
      Specialty: ${clinic.specialty || 'General'}
      Contact: ${clinic.phone || 'N/A'}
      This WSDL describes the appointment booking web service published by ${clinic.name}.
      It follows SOA principles - clients can discover, bind, and invoke these operations.
    </documentation>
    <port name="AppointmentServicePort" binding="tns:AppointmentServiceBinding">
      <soap:address location="${baseUrl}/api/soap/${clinic.id}"/>
    </port>
  </service>

</definitions>`;

    res.set('Content-Type', 'text/xml');
    res.send(wsdl);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Service Registry (UDDI-like) - list all published services
const getServiceRegistry = async (req, res) => {
  try {
    const [services] = await db.execute(
      `SELECT sr.*, c.name as clinic_name, c.specialty, c.address, c.phone 
       FROM service_registry sr 
       JOIN clinics c ON sr.clinic_id = c.id 
       WHERE sr.is_published = TRUE AND c.is_active = TRUE`
    );
    res.json({ success: true, data: services });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getWSDL, getServiceRegistry };
