import Home from "./pages/Home";
import Login from "./components/Login";
import { Route, Routes, Navigate } from "react-router-dom";
import Register from "./components/Register";
import ProfileCompleted from "./components/ProfileCompleted";
import Profile from "./components/Profile";
import ProtectedRoute from "./components/ProtectedRoute";
import EmployerProtectedRoute from "./components/EmployerProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import PostJob from "./components/PostJob";
import JobsOverview from "./components/JobsOverview";
import EmployerAccount from "./components/EmployerAccount";
import UpdateJobs from "./components/UpdateJobs";
import EditJob from "./components/EditJob";
import JobPage from "./components/Jobs";
import JobDetails from "./components/JobDetails";
import MyApplications from "./components/MyApplications";
import JobApplicants from "./components/JobApplicants";
import EmployerStatistics from "./components/EmployerStatistics";

const App = () => {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/jobspage" element={<JobPage />} />
      <Route path="/jobdetail/:jobId" element={<JobDetails />} />

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route path="/profilecompleted" element={<ProfileCompleted />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/applications" element={<MyApplications />} />
      </Route>

      <Route element={<EmployerProtectedRoute />}>
        <Route path="/employer" element={<DashboardPage />}>
          <Route index element={<JobsOverview />} />
          <Route path="getmyjobs" element={<JobsOverview />} />
          <Route path="createjob" element={<PostJob />} />
          <Route path="updatejobs" element={<UpdateJobs />} />
          <Route path="updatejob/:id" element={<EditJob />} />
          <Route path="jobs/:id/applicants" element={<JobApplicants />} />
          <Route path="statistics" element={<EmployerStatistics />} />
          <Route path="myaccount" element={<EmployerAccount />} />
        </Route>
      </Route>

      {/* Unknown paths only — public routes above are matched first */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default App;
