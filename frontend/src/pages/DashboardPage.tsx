import { Outlet } from "react-router-dom";
import EmployerSidebar from "../components/EmployerSidebar";

const DashboardPage = () => {
    return (
        <div className="flex min-h-dvh bg-bg">
            <EmployerSidebar />
            {/* pt-16 leaves room for the mobile top bar */}
            <main className="min-w-0 flex-1 pt-16 md:pt-0">
                <Outlet />
            </main>
        </div>
    );
};

export default DashboardPage;
