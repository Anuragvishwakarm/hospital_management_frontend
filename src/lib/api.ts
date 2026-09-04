import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1",
  headers: { "Content-Type": "application/json" },
});

// Attach token on every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("hms_access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem("hms_refresh_token");
        if (!refresh) throw new Error("No refresh token");
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/token/refresh`,
          { refresh_token: refresh }
        );
        localStorage.setItem("hms_access_token", data.access_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        localStorage.removeItem("hms_access_token");
        localStorage.removeItem("hms_refresh_token");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:          (data: { email: string; password: string }) => api.post("/auth/login", data),
  staffRegister:  (data: object) => api.post("/auth/staff-register", data),
  profile:        () => api.get("/auth/profile"),
  changePassword: (data: object) => api.put("/auth/change-password", data),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminAPI = {
  stats:          () => api.get("/admin/dashboard-stats"),
  listStaff:      (params?: object) => api.get("/admin/staff", { params }),
  pendingStaff:   () => api.get("/admin/staff/pending"),
  getStaff:       (id: number) => api.get(`/admin/staff/${id}`),   // ← ADD THIS
  createStaff:    (data: object) => api.post("/admin/staff", data),
  updateStaff:    (id: number, data: object) => api.put(`/admin/staff/${id}`, data),
  approveStaff:   (id: number) => api.put(`/admin/staff/${id}/approve`),
  rejectStaff:    (id: number) => api.put(`/admin/staff/${id}/reject`),
  deactivate:     (id: number) => api.put(`/admin/staff/${id}/deactivate`),
  resetPassword:  (id: number) => api.put(`/admin/staff/${id}/reset-password`),
  listUsers:      (params?: object) => api.get("/admin/users", { params }),
};

// ── Doctors ───────────────────────────────────────────────────────────────────
export const doctorAPI = {
  list:               (params?: object) => api.get("/doctors", { params }),
  get:                (id: number) => api.get(`/doctors/${id}`),
  me:                 () => api.get("/doctors/me"),
  specializations:    () => api.get("/doctors/meta/specializations"),
  createProfile:      (id: number, data: object) => api.post(`/doctors/${id}/profile`, data),
  updateProfile:      (id: number, data: object) => api.put(`/doctors/${id}/profile`, data),
  toggleAvailability: (id: number) => api.put(`/doctors/${id}/toggle-availability`),
};

// ── Patients ──────────────────────────────────────────────────────────────────
export const patientAPI = {
  list:          (params?: object) => api.get("/patients", { params }),
  get:           (id: number) => api.get(`/patients/${id}`),
  me:            () => api.get("/patients/me"),
  create:        (data: object) => api.post("/patients", data),
  updateProfile: (id: number, data: object) => api.put(`/patients/${id}/profile`, data),
};

// ── Appointments ──────────────────────────────────────────────────────────────
export const appointmentAPI = {
  list:           (params?: object) => api.get("/appointments", { params }),
  today:          (params?: object) => api.get("/appointments/today", { params }),
  slots:          (doctorId: number, date: string) =>
    api.get("/appointments/available-slots", { params: { doctor_id: doctorId, apt_date: date } }),
  create:         (data: object) => api.post("/appointments", data),
  get:            (id: number) => api.get(`/appointments/${id}`),
  update:         (id: number, data: object) => api.put(`/appointments/${id}`, data),
  cancel:         (id: number) => api.put(`/appointments/${id}/cancel`),
  complete:       (id: number) => api.put(`/appointments/${id}/complete`),
  addPrescription:(id: number, data: object) => api.post(`/appointments/${id}/prescription`, data),
  getPrescription:(id: number) => api.get(`/appointments/${id}/prescription`),
};

// ── Billing ───────────────────────────────────────────────────────────────────
export const billingAPI = {
  stats:    () => api.get("/billing/stats"),
  list:     (params?: object) => api.get("/billing", { params }),
  get:      (id: number) => api.get(`/billing/${id}`),
  create:   (data: object) => api.post("/billing", data),
  pay:      (id: number, data: object) => api.post(`/billing/${id}/pay`, data),
  cancel:   (id: number) => api.put(`/billing/${id}/cancel`),
};

// ── Pharmacy ──────────────────────────────────────────────────────────────────
export const pharmacyAPI = {
  medicines:    (params?: object) => api.get("/pharmacy/medicines", { params }),
  lowStock:     () => api.get("/pharmacy/medicines/low-stock"),
  getMedicine:  (id: number) => api.get(`/pharmacy/medicines/${id}`),
  createMed:    (data: object) => api.post("/pharmacy/medicines", data),
  updateMed:    (id: number, data: object) => api.put(`/pharmacy/medicines/${id}`, data),
  addStock:     (id: number, data: object) => api.post(`/pharmacy/medicines/${id}/add-stock`, data),
  dispenseList: (params?: object) => api.get("/pharmacy/dispense", { params }),
  dispense:     (data: object) => api.post("/pharmacy/dispense", data),
};

// ── Laboratory ────────────────────────────────────────────────────────────────
export const labAPI = {
  tests:          (params?: object) => api.get("/laboratory/tests", { params }),
  categories:     () => api.get("/laboratory/tests/categories"),
  createTest:     (data: object) => api.post("/laboratory/tests", data),
  updateTest:     (id: number, data: object) => api.put(`/laboratory/tests/${id}`, data),
  orders:         (params?: object) => api.get("/laboratory/orders", { params }),
  createOrder:    (data: object) => api.post("/laboratory/orders", data),
  getOrder:       (id: number) => api.get(`/laboratory/orders/${id}`),
  collectSample:  (id: number) => api.put(`/laboratory/orders/${id}/collect-sample`),
  startProcess:   (id: number) => api.put(`/laboratory/orders/${id}/start-processing`),
  enterResults:   (id: number, data: object) => api.put(`/laboratory/orders/${id}/results`, data),
};

// ── Beds ──────────────────────────────────────────────────────────────────────
export const bedAPI = {
  wards:       () => api.get("/beds/wards"),
  createWard:  (data: object) => api.post("/beds/wards", data),
  beds:        (params?: object) => api.get("/beds/", { params }),
  createBed:   (data: object) => api.post("/beds/", data),
  occupancy:   () => api.get("/beds/occupancy"),
  admissions:  (params?: object) => api.get("/beds/admissions", { params }),
  admit:       (data: object) => api.post("/beds/admissions", data),
  discharge:   (id: number, data: object) => api.put(`/beds/admissions/${id}/discharge`, data),
};

// ── Receptionist ──────────────────────────────────────────────────────────────
export const receptionistAPI = {
  dashboard:        () => api.get("/receptionist/dashboard"),
  availableDoctors: () => api.get("/receptionist/available-doctors"),
};

// ____________________________ UPLOAD IMAGE ___________________________________


export const uploadAPI = {
  // ── Doctor photo (single per doctor) ──────────────────────────
  doctorPhotoByAdmin: (doctor_id: number, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post(`/uploads/doctor-photo/${doctor_id}`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  myDoctorPhoto: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post("/uploads/doctor-photo", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  deleteDoctorPhoto: (doctor_id: number) =>
    api.delete(`/uploads/doctor-photo/${doctor_id}`),
 
  // ── Ward gallery (up to 5 per ward) ───────────────────────────
  listWardPhotos: (ward_id: number) =>
    api.get(`/uploads/ward-photos/${ward_id}`),
 
  uploadWardPhoto: (ward_id: number, file: File, caption?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const params = caption ? { caption } : {};
    return api.post(`/uploads/ward-photo/${ward_id}`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
      params,
    });
  },
 
  deleteWardPhoto: (ward_id: number, photo_id: number) =>
    api.delete(`/uploads/ward-photo/${ward_id}/${photo_id}`),
 
  // ── Hospital gallery (shared pool, up to 20) ──────────────────
  listHospitalPhotos: (category?: string) =>
    api.get("/uploads/hospital-photos", {
      params: category ? { category } : {},
    }),
 
  uploadHospitalPhoto: (file: File, caption?: string, category?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const params: any = {};
    if (caption) params.caption = caption;
    if (category) params.category = category;
    return api.post("/uploads/hospital-photo", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      params,
    });
  },
 
  deleteHospitalPhoto: (photo_id: number) =>
    api.delete(`/uploads/hospital-photo/${photo_id}`),
};
 