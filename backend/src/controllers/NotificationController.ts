import { Response } from "express";
import mongoose from "mongoose";
import NotificationModel, { NotificationType } from "../models/NotificationModel";
import { AuthRequest } from "../middlewares/AuthMiddleware";
import { firstString, isObjectId } from "../utils/sanitize";

type NewNotification = {
    user: mongoose.Types.ObjectId | string;
    type: NotificationType;
    message: string;
    link?: string;
    job?: mongoose.Types.ObjectId | string;
    application?: mongoose.Types.ObjectId | string;
};

/**
 * Create one or more notifications. Never throws: a failed notification
 * must not fail the action that triggered it.
 */
export const notify = async (items: NewNotification | NewNotification[]) => {
    const list = Array.isArray(items) ? items : [items];
    if (list.length === 0) return;
    try {
        await NotificationModel.insertMany(list, { ordered: false });
    } catch (err) {
        console.error("notify error:", err);
    }
};

const GetNotifications = async (req: AuthRequest, res: Response) => {
    try {
        const [notifications, unreadCount] = await Promise.all([
            NotificationModel.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(30),
            NotificationModel.countDocuments({ user: req.user!._id, read: false }),
        ]);
        return res.status(200).json({ success: true, notifications, unreadCount });
    } catch (err) {
        console.error("GetNotifications error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const MarkNotificationRead = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }
        const notification = await NotificationModel.findOneAndUpdate(
            { _id: id, user: req.user!._id },
            { read: true },
            { new: true }
        );
        if (!notification) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }
        return res.status(200).json({ success: true, notification });
    } catch (err) {
        console.error("MarkNotificationRead error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const MarkAllNotificationsRead = async (req: AuthRequest, res: Response) => {
    try {
        await NotificationModel.updateMany({ user: req.user!._id, read: false }, { read: true });
        return res.status(200).json({ success: true });
    } catch (err) {
        console.error("MarkAllNotificationsRead error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

export { GetNotifications, MarkNotificationRead, MarkAllNotificationsRead };
