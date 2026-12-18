import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Site footer for public pages. */
const Footer = () => {
    const { user } = useAuth();

    const seekerColumn = {
        title: "Job seekers",
        links: user
            ? [
                  { to: "/jobspage", label: "Browse jobs" },
                  { to: "/saved", label: "Saved jobs" },
                  { to: "/applications", label: "My applications" },
              ]
            : [
                  { to: "/jobspage", label: "Browse jobs" },
                  { to: "/register", label: "Create a profile" },
              ],
    };
    const employerColumn = {
        title: "Employers",
        links: user
            ? [
                  { to: "/employer/createjob", label: "Post a job" },
                  { to: "/employer/updatejobs", label: "Manage jobs" },
                  { to: "/employer/statistics", label: "Statistics" },
              ]
            : [
                  { to: "/register", label: "Post a job" },
                  { to: "/login", label: "Employer log in" },
              ],
    };
    const browseColumn = { title: "Explore", links: [{ to: "/jobspage", label: "Browse all jobs" }] };

    // Only show links that make sense for whoever is looking
    const roleColumns =
        user?.role === "employer"
            ? [employerColumn, browseColumn]
            : user?.role === "jobseeker"
              ? [seekerColumn]
              : [seekerColumn, employerColumn];

    const columns = [
        ...roleColumns,
        {
            title: "Account",
            links: user
                ? [
                      { to: user.role === "employer" ? "/employer/myaccount" : "/profile", label: "Profile" },
                      { to: user.role === "employer" ? "/employer/settings" : "/settings", label: "Settings" },
                  ]
                : [
                      { to: "/login", label: "Log in" },
                      { to: "/register", label: "Create account" },
                  ],
        },
    ];

    return (
        <footer className="border-t border-border bg-surface">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 md:grid-cols-4 lg:px-8">
                <div>
                    <NavLink to="/" className="flex w-fit items-center gap-2 rounded-md font-display text-xl font-bold text-ink">
                        <img src="/favicon.svg" alt="" className="size-7" />
                        DevHunt
                    </NavLink>
                    <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
                        A focused job board for IT professionals and the teams hiring them.
                    </p>
                </div>
                {columns.map((col) => (
                    <nav key={col.title} aria-label={col.title}>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">{col.title}</p>
                        <ul className="mt-4 space-y-2.5">
                            {col.links.map((l) => (
                                <li key={l.label}>
                                    <NavLink to={l.to} className="rounded text-sm text-muted transition-colors hover:text-accent">
                                        {l.label}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    </nav>
                ))}
            </div>
            <div className="border-t border-border">
                <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted sm:px-6 lg:px-8">
                    &copy; {new Date().getFullYear()} DevHunt. Built for developers, by developers.
                </p>
            </div>
        </footer>
    );
};

export default Footer;
