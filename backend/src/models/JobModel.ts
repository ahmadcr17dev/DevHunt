import mongoose, { Document, Schema } from "mongoose"

export interface IJob extends Document {
    jobTitle: string
    companyName: string
    companyLocation: string
    jobType: | "Full Time" | "Part Time" | "Contract" | "Internship" | "Temporary" | "Fresher"
    jobLocation: string
    jobLocationType: "Remote" | "Onsite" | "Hybrid"
    jobDescription: string
    jobResponsibilities: string
    jobRequirements: string
    jobSkills: string[]
    jobCategory: string
    minSalary: number
    maxSalary: number
    salaryCurrency: string
    salaryType: "Hourly" | "Monthly" | "Yearly"
    expireAt: Date
    status: "active" | "closed"

    employer: mongoose.Types.ObjectId
}

/** Readable length error (Mongoose's default repeats the whole value back). Keep in step with JobForm's maxLength. */
const maxLength = (max: number): [number, string] => [max, `Must be at most ${max} characters`];

const JobSchema = new Schema<IJob>(
    {
        jobTitle: {
            type: String,
            required: true,
            trim: true,
            maxlength: maxLength(120),
        },

        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: maxLength(100),
        },

        companyLocation: {
            type: String,
            required: true,
            trim: true,
            maxlength: maxLength(100),
        },

        jobType: {
            type: String,
            required: true,
            enum: [
                "Full Time",
                "Part Time",
                "Contract",
                "Internship",
                "Temporary",
                "Fresher",
            ],
        },

        jobLocation: {
            type: String,
            required: true,
            trim: true,
            maxlength: maxLength(100),
        },

        jobLocationType: {
            type: String,
            enum: ["Remote", "Onsite", "Hybrid"],
            required: true,
        },

        jobDescription: {
            type: String,
            required: true,
            maxlength: maxLength(5000),
        },

        jobResponsibilities: {
            type: String,
            required: true,
            maxlength: maxLength(5000),
        },

        jobRequirements: {
            type: String,
            required: true,
            maxlength: maxLength(5000),
        },

        jobSkills: {
            type: [{ type: String, trim: true, maxlength: maxLength(50) }],
            required: true,
            validate: {
                validator: (skills: string[]) => skills.length >= 1 && skills.length <= 50,
                message: "Add between 1 and 50 skills",
            },
        },

        jobCategory: {
            type: String,
            required: true,
            maxlength: maxLength(60),
        },

        minSalary: {
            type: Number,
            required: true,
        },

        maxSalary: {
            type: Number,
            required: true,
        },

        salaryCurrency: {
            type: String,
            default: "USD",
        },

        salaryType: {
            type: String,
            enum: ["Hourly", "Monthly", "Yearly"],
            default: "Monthly",
            required: true
        },

        expireAt: {
            type: Date,
            required: true,
            // index: { expires: "0s" }, // auto-delete after expiry
        },

        status: {
            type: String,
            enum: ["active", "closed"],
            default: "active",
        },

        employer: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        }
    },
    {
        timestamps: true,
    }
)

JobSchema.index({ status: 1, expireAt: 1, createdAt: -1 });
JobSchema.index({ employer: 1, createdAt: -1 });

export default mongoose.model<IJob>("Job", JobSchema);