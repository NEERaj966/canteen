import { Router } from "express";
import { registerAdmin, loginAdmin, logoutAdmin, getAdminProfile, getPublicAdmins } from '../Controllers/Admin.controller.js'
import { verifyJWTForAdmin } from '../Middleware/auth.middleware.js'

const router = Router();

router.route("/register").post(registerAdmin);
router.route("/login").post(loginAdmin);
router.route("/logout").get(verifyJWTForAdmin, logoutAdmin);
router.route("/profile").get(verifyJWTForAdmin, getAdminProfile);
router.route("/public").get(getPublicAdmins);



export default router
