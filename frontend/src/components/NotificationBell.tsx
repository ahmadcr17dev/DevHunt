import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FiBell, FiCheck } from "react-icons/fi";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";

type Notification = {
    _id: string;
    type: "new_applicant" | "status_changed" | "job_closed";
    message: string;
    link?: string;
    read: boolean;
    createdAt: string;
};

const POLL_MS = 60_000;

const fetchNotifications = async () => {
    const res = await axios.get(API.notifications, { withCredentials: true });
    return res.data as { notifications?: Notification[]; unreadCount?: number };
};

const timeAgo = (iso: string) => {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
};

/**
 * Bell with unread badge and dropdown. Polls while the tab is visible
 * (the API runs serverless on Vercel, so there is no websocket).
 */
const NotificationBell = ({ align = "right" }: { align?: "left" | "right" }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [items, setItems] = useState<Notification[]>([]);
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    const apply = useCallback((data: { notifications?: Notification[]; unreadCount?: number }) => {
        setItems(data.notifications || []);
        setUnread(data.unreadCount || 0);
    }, []);

    const load = useCallback(
        () =>
            fetchNotifications()
                .then(apply)
                .catch(() => {
                    /* silent: the bell is non-critical */
                }),
        [apply]
    );

    useEffect(() => {
        if (!user) return;
        void load();
        const tick = () => {
            if (document.visibilityState === "visible") void load();
        };
        const id = window.setInterval(tick, POLL_MS);
        document.addEventListener("visibilitychange", tick);
        return () => {
            window.clearInterval(id);
            document.removeEventListener("visibilitychange", tick);
        };
    }, [user, load]);

    // Close on outside click / Escape
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    if (!user) return null;

    const openItem = async (n: Notification) => {
        setOpen(false);
        if (!n.read) {
            setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
            setUnread((u) => Math.max(0, u - 1));
            axios.patch(`${API.notifications}/${n._id}/read`, {}, { withCredentials: true }).catch(() => {});
        }
        if (n.link) navigate(n.link);
    };

    const markAll = async () => {
        setItems((prev) => prev.map((x) => ({ ...x, read: true })));
        setUnread(0);
        axios.patch(`${API.notifications}/read-all`, {}, { withCredentials: true }).catch(() => {});
    };

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                onClick={() => {
                    setOpen((v) => !v);
                    if (!open) void load();
                }}
                aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
                aria-expanded={open}
                className="relative inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent cursor-pointer"
            >
                <FiBell size={16} />
                {unread > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-accent px-1 text-center text-[0.625rem] font-bold leading-5 text-white">
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </button>

            {open && (
                <div
                    className={`absolute top-11 z-70 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl ${
                        align === "right" ? "right-0" : "left-0"
                    }`}
                >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <p className="text-sm font-semibold text-ink">Notifications</p>
                        {unread > 0 && (
                            <button
                                type="button"
                                onClick={markAll}
                                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover cursor-pointer"
                            >
                                <FiCheck size={12} />
                                Mark all read
                            </button>
                        )}
                    </div>

                    {items.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</p>
                    ) : (
                        <ul className="max-h-96 overflow-y-auto">
                            {items.map((n) => (
                                <li key={n._id}>
                                    <button
                                        type="button"
                                        onClick={() => void openItem(n)}
                                        className={`flex w-full gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-bg cursor-pointer ${
                                            n.read ? "" : "bg-accent-soft/40"
                                        }`}
                                    >
                                        <span
                                            className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                                n.read ? "bg-transparent" : "bg-accent"
                                            }`}
                                        />
                                        <span className="min-w-0">
                                            <span className="block text-sm text-ink">{n.message}</span>
                                            <span className="mt-0.5 block text-xs text-muted">{timeAgo(n.createdAt)}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
