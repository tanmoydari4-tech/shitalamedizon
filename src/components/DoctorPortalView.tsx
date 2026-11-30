import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Stethoscope,
  CheckCircle2,
  UserCheck,
  FileText,
  X,
} from 'lucide-react';
import { Doctor, Appointment, UserRole } from '../types';
import { SafeImage } from './BrandLogo';

export const DoctorPortalView: React.FC<{
  doctors: Doctor[];
  appointments: Appointment[];
  currentUserUid: string;
  currentUserName: string;
  currentUserRole: UserRole;
  onRefresh: () => Promise<void>;
}> = ({
  doctors,
  appointments,
  currentUserUid,
  currentUserName,
  currentUserRole,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'BOOK' | 'DOCTOR_DASHBOARD'>('BOOK');
  const [selectedSpec, setSelectedSpec] = useState<string>('ALL');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  // Booking Form State
  const [appointmentDate, setAppointmentDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('10:30 AM');
  const [appointmentType, setAppointmentType] = useState('In-Clinic Consultation');
  const [patientName, setPatientName] = useState(currentUserName || '');
  const [patientAge, setPatientAge] = useState('34');
  const [patientGender, setPatientGender] = useState('Male');
  const [patientMobile, setPatientMobile] = useState('+91 ');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    appointmentNumber?: string;
  } | null>(null);

  // Doctor Dashboard Filter State
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<number | 'ALL'>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});

  const specializations = useMemo(() => {
    const specs = Array.from(new Set(doctors.map((d) => d.specialization)));
    return ['ALL', ...specs];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (selectedSpec === 'ALL') return doctors;
    return doctors.filter((d) => d.specialization === selectedSpec);
  }, [doctors, selectedSpec]);

  const canAccessDoctorDashboard = ['SUPER_ADMIN', 'DOCTOR', 'STORE_MANAGER'].includes(
    currentUserRole
  );

  // Determine already booked slots for the selected doctor & date to visually mark unavailable slots
  const bookedSlotsForSelectedDate = useMemo(() => {
    if (!selectedDoctor) return new Set<string>();
    return new Set(
      appointments
        .filter(
          (a) =>
            a.doctorId === selectedDoctor.id &&
            a.appointmentDate === appointmentDate &&
            a.status !== 'Cancelled'
        )
        .map((a) => a.timeSlot)
    );
  }, [appointments, selectedDoctor, appointmentDate]);

  const handleOpenBooking = (doc: Doctor) => {
    setSelectedDoctor(doc);
    const firstSlot = doc.availableTimeSlots.split(',')[0]?.trim() || '10:30 AM';
    setTimeSlot(firstSlot);
    setBookingFeedback(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    if (!patientName.trim() || !patientMobile.trim()) {
      setBookingFeedback({
        type: 'error',
        text: 'Please enter patient full name and mobile number.',
      });
      return;
    }

    setSubmitting(true);
    setBookingFeedback(null);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: currentUserUid || 'guest-patient',
          doctorId: selectedDoctor.id,
          appointmentDate,
          timeSlot,
          appointmentType,
          patientName: patientName.trim(),
          patientAge: Number(patientAge || 30),
          patientGender,
          patientMobile: patientMobile.trim(),
          reason: reason.trim() || 'General Consultation',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not book appointment');
      }

      await onRefresh();
      setBookingFeedback({
        type: 'success',
        text: `Appointment Confirmed with ${selectedDoctor.name} on ${appointmentDate} at ${timeSlot}!`,
        appointmentNumber: data.appointmentNumber,
      });
    } catch (err: any) {
      setBookingFeedback({
        type: 'error',
        text: err.message || 'Failed to book appointment',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAppointmentStatus = async (
    aptId: number,
    status: string,
    doctorNotes?: string
  ) => {
    try {
      await fetch(`/api/appointments/${aptId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, doctorNotes }),
      });
      await onRefresh();
    } catch (err) {
      console.error('Failed to update appointment:', err);
    }
  };

  const doctorAppointments = useMemo(() => {
    if (selectedDoctorFilter === 'ALL') return appointments;
    return appointments.filter((a) => a.doctorId === selectedDoctorFilter);
  }, [appointments, selectedDoctorFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Section Header & Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Ma Shitala Medizone Polyclinic · Domjur Main Road, Howrah - 711405
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Find Specialist Doctors & Book Consultation
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verified WBMC registered specialists with real-time slot conflict protection and instant
            appointment ID generation.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('BOOK')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'BOOK'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Patient Booking Directory
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DOCTOR_DASHBOARD')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'DOCTOR_DASHBOARD'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Doctor Consultation Portal ({appointments.length})
          </button>
        </div>
      </div>

      {activeTab === 'BOOK' ? (
        <>
          {/* Specialization Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto py-4">
            {specializations.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpec(spec)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedSpec === spec
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {spec === 'ALL' ? 'All Specializations' : spec}
              </button>
            ))}
          </div>

          {/* Doctors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
            {filteredDoctors.map((doc) => {
              const slots = doc.availableTimeSlots.split(',').map((s) => s.trim());
              return (
                <div
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row gap-5 hover:border-slate-300 transition-colors"
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    <SafeImage
                      src={doc.photoUrl}
                      alt={doc.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-slate-500">
                        <span>{doc.specialization}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>Reg: {doc.registrationNo}</span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">{doc.name}</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {doc.qualifications} · {doc.experienceYears} Years Experience
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span>Available Days: {doc.availableDays}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span className="truncate">{doc.clinicAddress}</span>
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {slots.slice(0, 4).map((slot) => (
                          <span
                            key={slot}
                            className="text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded tabular-nums"
                          >
                            {slot}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <div className="tabular-nums">
                        <span className="text-xs text-slate-500 block">Consultation Fee</span>
                        <span className="text-base font-bold text-slate-900">
                          ₹{doc.consultationFee}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenBooking(doc)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Book Appointment
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* DOCTOR DASHBOARD VIEW */
        <div className="mt-6 space-y-6">
          {!canAccessDoctorDashboard && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
              Showing your personal patient appointments. To view the full Doctor Clinical Console
              and manage all patient schedules, switch your active workspace role to{' '}
              <span className="font-semibold">DOCTOR</span> or{' '}
              <span className="font-semibold">SUPER_ADMIN</span> in the top utility bar.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <Stethoscope className="w-5 h-5 text-sky-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Doctor Schedule & Patient Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Double-booking prevention active across all chamber time slots
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">Filter by Doctor:</label>
              <select
                value={selectedDoctorFilter}
                onChange={(e) =>
                  setSelectedDoctorFilter(
                    e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                  )
                }
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="ALL">All Polyclinic Doctors</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Appointment ID</th>
                    <th className="py-3 px-4 font-semibold">Doctor & Specialization</th>
                    <th className="py-3 px-4 font-semibold">Date & Slot</th>
                    <th className="py-3 px-4 font-semibold">Patient Details</th>
                    <th className="py-3 px-4 font-semibold">Reason / Clinical Notes</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    {canAccessDoctorDashboard && (
                      <th className="py-3 px-4 font-semibold text-right">Doctor Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {doctorAppointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                        {apt.appointmentNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{apt.doctorName}</div>
                        <div className="text-slate-500">{apt.doctorSpecialization}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{apt.appointmentDate}</div>
                        <div className="text-sky-700 font-medium">
                          {apt.timeSlot} · {apt.appointmentType}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {apt.patientName} ({apt.patientAge}y, {apt.patientGender})
                        </div>
                        <div className="text-slate-500">{apt.patientMobile}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-slate-800">{apt.reason}</div>
                        {canAccessDoctorDashboard ? (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Add clinical remark..."
                              value={
                                notesDraft[apt.id] !== undefined
                                  ? notesDraft[apt.id]
                                  : apt.doctorNotes || ''
                              }
                              onChange={(e) =>
                                setNotesDraft((prev) => ({ ...prev, [apt.id]: e.target.value }))
                              }
                              className="px-2 py-1 text-xs border border-slate-200 rounded bg-slate-50 flex-1"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateAppointmentStatus(
                                  apt.id,
                                  apt.status,
                                  notesDraft[apt.id] ?? apt.doctorNotes
                                )
                              }
                              className="px-2 py-1 text-[11px] font-medium bg-slate-800 text-white rounded cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          apt.doctorNotes && (
                            <div className="text-emerald-700 mt-0.5">
                              Dr. Note: {apt.doctorNotes}
                            </div>
                          )
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        <span
                          className={
                            apt.status === 'Completed'
                              ? 'text-emerald-700'
                              : apt.status === 'Cancelled'
                              ? 'text-red-600'
                              : 'text-sky-700'
                          }
                        >
                          {apt.status}
                        </span>
                      </td>
                      {canAccessDoctorDashboard && (
                        <td className="py-3.5 px-4 text-right">
                          <select
                            value={apt.status}
                            onChange={(e) =>
                              handleUpdateAppointmentStatus(apt.id, e.target.value)
                            }
                            className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg font-medium"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Rescheduled">Rescheduled</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl my-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  {selectedDoctor.specialization} · Reg: {selectedDoctor.registrationNo}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Book Consultation with {selectedDoctor.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoctor(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookingFeedback && (
              <div
                className={`mt-4 p-4 rounded-lg border text-xs ${
                  bookingFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                <p className="font-semibold">{bookingFeedback.text}</p>
                {bookingFeedback.appointmentNumber && (
                  <p className="mt-1 font-mono text-sm font-bold text-emerald-800">
                    Unique Appointment ID: {bookingFeedback.appointmentNumber}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Appointment Date ({selectedDoctor.availableDays})
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Consultation Mode
                  </label>
                  <select
                    value={appointmentType}
                    onChange={(e) => setAppointmentType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="In-Clinic Consultation">In-Clinic Consultation</option>
                    <option value="Online Video Consultation">Online Video Consultation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1.5">
                  Select Available Time Slot (Double-booking protected)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {selectedDoctor.availableTimeSlots
                    .split(',')
                    .map((s) => s.trim())
                    .map((slot) => {
                      const isBooked = bookedSlotsForSelectedDate.has(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setTimeSlot(slot)}
                          className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors tabular-nums cursor-pointer ${
                            isBooked
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                              : timeSlot === slot
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-sky-600'
                          }`}
                        >
                          <Clock className="w-3 h-3 inline mr-1" />
                          {slot}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Enter patient name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Age (Years)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="120"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    required
                    value={patientMobile}
                    onChange={(e) => setPatientMobile(e.target.value)}
                    placeholder="+91 98300..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gender</label>
                  <select
                    value={patientGender}
                    onChange={(e) => setPatientGender(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Symptoms / Reason for Consultation
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Fever checkup, Blood sugar review, BP consultation"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
                <div className="tabular-nums">
                  <span className="text-slate-500 block">Consultation Fee</span>
                  <span className="text-base font-bold text-slate-900">
                    ₹{selectedDoctor.consultationFee}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDoctor(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Appointment'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
