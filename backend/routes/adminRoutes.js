import express from "express";
import protect from "../middleware/authMiddleware.js";
import requireAdmin from "../middleware/adminMiddleware.js";
import {
  getAllUsers,
  getAllLoans,
  approveLoan,
  rejectLoan,
  getAllTransactions,
  suspendUser,
  reactivateUser,
  unlockUser,
  getUserDetails,
  getPlatformStats,
  getPlatformAnalytics,
  getAuditLogs,
  getContactMessages,
  markMessageRead,
  getSubscribers,
} from "../controllers/adminController.js";
const router = express.Router();
router.use(protect, requireAdmin);
router.get("/loans", getAllLoans);
router.patch("/loans/:id/approve", approveLoan);
router.patch("/loans/:id/reject", rejectLoan);
router.patch("/users/:id/suspend", suspendUser);
router.patch("/users/:id/reactivate", reactivateUser);
router.patch("/users/:id/unlock", unlockUser);
router.get("/users/:id", getUserDetails);
router.get("/transactions", getAllTransactions);
router.get("/analytics", getPlatformAnalytics);
router.get("/audit-logs", getAuditLogs);
router.get("/stats", getPlatformStats);
router.get("/users", getAllUsers);
router.get("/messages", getContactMessages);
router.patch("/messages/:id/read", markMessageRead);
router.get("/subscribers", getSubscribers);
export default router;
