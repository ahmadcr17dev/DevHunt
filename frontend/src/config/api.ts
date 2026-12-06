const env = import.meta.env;

export const API = {
    register: (env.VITE_REGISTER_KEY as string) || "/api/auth/register",
    login: (env.VITE_LOGIN_KEY as string) || "/api/auth/login",
    logout: (env.VITE_LOGOUT_KEY as string) || "/api/auth/logout",
    profile: (env.VITE_PROFILE_KEY as string) || "/api/auth/profile",
    profileCompleted:
        (env.VITE_PROFILECOMPLETED_KEY as string) || "/api/auth/profilecompleted",
    createJob: (env.VITE_CREATE_JOB_KEY as string) || "/api/job/createjob",
    getAllJobs: (env.VITE_GET_ALL_JOBS as string) || "/api/job/getalljobs",
    getJobById: (env.VITE_GET_JOB_BY_ID as string) || "/api/job/getjobsbyid",
    getMyJobs: (env.VITE_GET_MY_JOBS as string) || "/api/job/getmyjobs",
    deleteJob: (env.VITE_DELETE_JOB as string) || "/api/job/deletejob",
    updateJob: (env.VITE_UPDATE_JOB_API as string) || "/api/job/updatejob",
    updateJobPath: (env.VITE_UPDATE_JOB as string) || "/employer/updatejob",
    toggleJobStatus:
        (env.VITE_TOGGLE_JOB_STATUS as string) || "/api/job/togglejobstatus",
    applyToJob: (env.VITE_APPLY_TO_JOB as string) || "/api/application/apply",
    myApplications:
        (env.VITE_MY_APPLICATIONS as string) || "/api/application/my",
    jobApplicants:
        (env.VITE_JOB_APPLICANTS as string) || "/api/application/job",
    updateApplicationStatus:
        (env.VITE_UPDATE_APPLICATION_STATUS as string) || "/api/application",
};
