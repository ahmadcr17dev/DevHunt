import { lazy, Suspense } from "react";
import Loader from "./components/Loader";
import Home from "./pages/Home";
import Login from "./components/Login";
import { Route, Routes } from "react-router-dom";
import Register from "./components/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import JobPage from "./components/Jobs";
import JobDetails from "./components/JobDetails";
import NotFound from "./pages/NotFound";

// Signed-in areas are split into separate chunks so the public job pages load faster
const ProfileCompleted = lazy(() => import("./components/ProfileCompleted"));
const Profile = lazy(() => import("./components/Profile"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const PostJob = lazy(() => import("./components/PostJob"));
const JobsOverview = lazy(() => import("./components/JobsOverview"));
const EmployerAccount = lazy(() => import("./components/EmployerAccount"));
const UpdateJobs = lazy(() => import("./components/UpdateJobs"));
const EditJob = lazy(() => import("./components/EditJob"));
const MyApplications = lazy(() => import("./components/MyApplications"));
const JobApplicants = lazy(() => import("./components/JobApplicants"));
const EmployerStatistics = lazy(() => import("./components/EmployerStatistics"));
const SavedJobs = lazy(() => import("./components/SavedJobs"));
const AccountSettings = lazy(() => import("./components/AccountSettings"));

const App = () => {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/jobspage" element={<JobPage />} />
        <Route path="/jobdetail/:jobId" element={<JobDetails />} />

        {/* Signed in (profile wizard itself must stay reachable) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profilecompleted" element={<ProfileCompleted />} />
        </Route>

        <Route element={<ProtectedRoute requireCompleteProfile />}>
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Job seekers */}
        <Route element={<ProtectedRoute role="jobseeker" requireCompleteProfile />}>
          <Route path="/applications" element={<MyApplications />} />
          <Route path="/saved" element={<SavedJobs />} />
          <Route path="/settings" element={<AccountSettings withNavbar />} />
        </Route>

        {/* Employers */}
        <Route element={<ProtectedRoute role="employer" requireCompleteProfile />}>
          <Route path="/employer" element={<DashboardPage />}>
            <Route index element={<JobsOverview />} />
            <Route path="getmyjobs" element={<JobsOverview />} />
            <Route path="createjob" element={<PostJob />} />
            <Route path="updatejobs" element={<UpdateJobs />} />
            <Route path="updatejob/:id" element={<EditJob />} />
            <Route path="jobs/:id/applicants" element={<JobApplicants />} />
            <Route path="statistics" element={<EmployerStatistics />} />
            <Route path="myaccount" element={<EmployerAccount />} />
            <Route path="settings" element={<AccountSettings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default App;
