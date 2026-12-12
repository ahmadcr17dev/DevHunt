import express from "express";
import {
    GetNotifications,
    MarkAllNotificationsRead,
    MarkNotificationRead,
} from "../controllers/NotificationController";
import { Protect } from "../middlewares/AuthMiddleware";

const NotificationRouter = express.Router();

NotificationRouter.get("/", Protect, GetNotifications);
NotificationRouter.patch("/read-all", Protect, MarkAllNotificationsRead);
NotificationRouter.patch("/:id/read", Protect, MarkNotificationRead);

export default NotificationRouter;
