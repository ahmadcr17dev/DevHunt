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
import {
    changePasswordLimit,
    deleteAccountLimit,
    loginAccountLimit,
    loginAddressLimit,
    registerLimit,
} from "../middlewares/limiters";

const UserRouter = express.Router();

UserRouter.post("/register", registerLimit, register);
UserRouter.post("/login", loginAddressLimit, loginAccountLimit, login);
UserRouter.post("/logout", logout);
UserRouter.put("/profilecompleted", Protect, ProfileCompleted);
UserRouter.get("/profile", Protect, profileData);
UserRouter.patch("/password", changePasswordLimit, Protect, changePassword);
UserRouter.delete("/account", deleteAccountLimit, Protect, deleteAccount);

export default UserRouter;
