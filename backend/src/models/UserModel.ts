import mongoose, { Document, Schema } from "mongoose";

interface IUser extends Document {
    username: string;
    email: string;
    password: string;
    role: "jobseeker" | "employer";
    fullname: string;
    phone: string;
    gender: "male" | "female" | "custom";
    location: string;
    bio: string;
    domain: string;
    jobTitle: string;
    experienceYears: string;
    skills: string;
    education: string;
    workPreference: "Remote" | "Onsite" | "Hybrid" | "Any";
    availability: string;
    linkedinUrl: string;
    portfolioUrl: string;
    companyName: string;
    isProfileCompleted: boolean;
    savedJobs: mongoose.Types.ObjectId[];
    passwordChangedAt?: Date;
}

const UserSchema = new Schema<IUser>(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            maxlength: 15,
            minlength: 7,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            minlength: 8,
            trim: true,
        },
        role: {
            type: String,
            enum: ["jobseeker", "employer"],
            default: "jobseeker",
        },
        fullname: {
            type: String,
            trim: true,
        },
        gender: {
            type: String,
            enum: ["male", "female", "custom"],
            default: "male",
        },
        phone: {
            type: String,
        },
        location: {
            type: String,
        },
        bio: {
            type: String,
            minlength: 100,
            maxlength: 1500,
        },
        domain: {
            type: String,
        },
        jobTitle: {
            type: String,
            trim: true,
        },
        experienceYears: {
            type: String,
            trim: true,
        },
        skills: {
            type: String,
            trim: true,
        },
        education: {
            type: String,
            trim: true,
        },
        workPreference: {
            type: String,
            enum: ["Remote", "Onsite", "Hybrid", "Any"],
            default: "Any",
        },
        availability: {
            type: String,
            trim: true,
        },
        linkedinUrl: {
            type: String,
            trim: true,
        },
        portfolioUrl: {
            type: String,
            trim: true,
        },
        companyName: {
            type: String,
            trim: true,
        },
        isProfileCompleted: {
            type: Boolean,
            default: false,
        },
        savedJobs: {
            type: [{ type: Schema.Types.ObjectId, ref: "Job" }],
            default: [],
        },
        /** Sessions (JWTs) issued before this moment are rejected. Never sent to clients. */
        passwordChangedAt: {
            type: Date,
            select: false,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model<IUser>("User", UserSchema);
