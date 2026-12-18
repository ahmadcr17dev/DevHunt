import axios from "axios";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import JobForm from "./JobForm";
import PageHeader from "./ui/PageHeader";
import { EMPTY_JOB_FORM } from "../constants/jobForm";

const PostJob = () => {
    const { user } = useAuth();

    return (
        <>
            <PageHeader
                width="3xl"
                eyebrow="New listing"
                title="Post a job"
                description="Clear titles, real salary ranges and concrete requirements get the most qualified applicants."
            />
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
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
        </>
    );
};

export default PostJob;
