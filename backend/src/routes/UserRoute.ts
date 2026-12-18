import express from "express";
import {
    register,
    login,
    logout,
    ProfileCompleted,
    profileData,
    changePassword,
    deleteAccount,
} from "../controllers/UserController";
import { Protect } from "../middlewares/AuthMiddleware";

const UserRouter = express.Router();

UserRouter.post("/register", register);
UserRouter.post("/login", login);
UserRouter.post("/logout", logout);
UserRouter.put("/profilecompleted", Protect, ProfileCompleted);
UserRouter.get("/profile", Protect, profileData);
UserRouter.patch("/password", Protect, changePassword);
UserRouter.delete("/account", Protect, deleteAccount);

export default UserRouter;
