/**
 * All API paths. Requests go to `/api/...`, which the Vite dev proxy (vite.config.ts)
 * and the Vercel rewrite (vercel.json) forward to the Express backend.
 * Set VITE_API_BASE only if the API lives on another origin.
 */
const BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || "/api").replace(/\/$/, "");

export const API = {
    // auth
    register: `${BASE}/auth/register`,
    login: `${BASE}/auth/login`,
    logout: `${BASE}/auth/logout`,
    profile: `${BASE}/auth/profile`,
    profileCompleted: `${BASE}/auth/profilecompleted`,
    changePassword: `${BASE}/auth/password`,
    deleteAccount: `${BASE}/auth/account`,

    // jobs
    createJob: `${BASE}/job/createjob`,
    getAllJobs: `${BASE}/job/getalljobs`,
    getJobById: `${BASE}/job/getjobsbyid`,
    getMyJobs: `${BASE}/job/getmyjobs`,
    deleteJob: `${BASE}/job/deletejob`,
    updateJob: `${BASE}/job/updatejob`,
    toggleJobStatus: `${BASE}/job/togglejobstatus`,
    savedJobs: `${BASE}/job/saved`,
    /** POST to save, DELETE to unsave: `${API.saveJob}/${jobId}/save` */
    saveJob: `${BASE}/job`,

    // applications
    applyToJob: `${BASE}/application/apply`,
    myApplications: `${BASE}/application/my`,
    jobApplicants: `${BASE}/application/job`,
    /** PATCH `${base}/:id/status` (employer), DELETE `${base}/:id` (seeker withdraw) */
    updateApplicationStatus: `${BASE}/application`,
    employerStats: `${BASE}/application/employer/stats`,

    // notifications
    notifications: `${BASE}/notifications`,
};
