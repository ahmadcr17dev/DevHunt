import axios from "axios";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import JobForm from "./JobForm";
import { EMPTY_JOB_FORM } from "../constants/jobForm";

const PostJob = () => {
    const { user } = useAuth();

    return (
        <div className="min-h-screen bg-bg px-4 py-8 sm:px-6">
            <div className="mx-auto max-w-3xl">
                <div className="mb-8">
                    <p className="text-sm font-medium text-accent">Employer</p>
                    <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        Post A Job
                    </h1>
                    <p className="mt-2 text-sm text-muted">Publish a listing that job seekers can find on DevHunt.</p>
                </div>

                <JobForm
                    mode="create"
                    initialValues={{
                        ...EMPTY_JOB_FORM,
                        companyName: user?.companyName || "",
                        companyLocation: user?.location || "",
                    }}
                    onSubmit={async (payload) => {
                        const res = await axios.post(API.createJob, payload, { withCredentials: true });
                        return res.data?.message;
                    }}
                />
            </div>
        </div>
    );
};

export default PostJob;
