import mongoose, { Document, Schema } from "mongoose";

export type NotificationType = "new_applicant" | "status_changed" | "job_closed";

export interface INotification extends Document {
    user: mongoose.Types.ObjectId;
    type: NotificationType;
    message: string;
    /** Front-end path to open when the notification is clicked */
    link?: string;
    /** Related job, so notifications can be cleaned up when the job is deleted */
    job?: mongoose.Types.ObjectId;
    /** Related application, so a "new applicant" notice disappears if the application is withdrawn */
    application?: mongoose.Types.ObjectId;
    read: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        type: {
            type: String,
            enum: ["new_applicant", "status_changed", "job_closed"],
            required: true,
        },
        message: { type: String, required: true, maxlength: 300 },
        link: { type: String, maxlength: 200 },
        job: { type: Schema.Types.ObjectId, ref: "Job" },
        application: { type: Schema.Types.ObjectId, ref: "Application" },
        read: { type: Boolean, default: false },
    },
    { timestamps: true }
);

NotificationSchema.index({ user: 1, read: 1, createdAt: -1 });
NotificationSchema.index({ job: 1 });
NotificationSchema.index({ application: 1 }, { sparse: true });
// Old notifications clean themselves up after 90 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export default mongoose.model<INotification>("Notification", NotificationSchema);
