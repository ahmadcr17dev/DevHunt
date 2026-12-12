import mongoose, { Document, Schema } from "mongoose";

export interface IApplication extends Document {
    job: mongoose.Types.ObjectId;
    applicant: mongoose.Types.ObjectId;
    coverLetter?: string;
    status: "pending" | "reviewed" | "rejected" | "accepted";
    createdAt: Date;
    updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
    {
        job: {
            type: Schema.Types.ObjectId,
            ref: "Job",
            required: true,
        },
        applicant: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        coverLetter: {
            type: String,
            trim: true,
            maxlength: 2000,
        },
        status: {
            type: String,
            enum: ["pending", "reviewed", "rejected", "accepted"],
            default: "pending",
        },
    },
    {
        timestamps: true,
    }
);

ApplicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
ApplicationSchema.index({ applicant: 1, createdAt: -1 });

export default mongoose.model<IApplication>("Application", ApplicationSchema);
