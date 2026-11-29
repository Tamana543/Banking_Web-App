import express from "express";
import protect from "../middleware/authMiddleware.js";
import verifyPin from "../middleware/pinMiddleware.js";
import pinRateLimiter from "../middleware/pinRateLimiter.js";
import {
  depositMoney,
  getTransactions,
  transferMoney,
  withdrawMoney,
  applyLoan,
  addMoneyToSavingsGoal,
  repayLoan,
  updateTransactionTags,
} from "../controllers/transactionController.js";
const router = express.Router();
router.post("/deposit", protect, depositMoney);
router.post("/transfer", protect, pinRateLimiter, verifyPin(), transferMoney);
router.post("/withdraw", protect, pinRateLimiter, verifyPin(), withdrawMoney);
router.post("/loan", protect, pinRateLimiter, verifyPin(), applyLoan);
router.post("/loan/repay", protect, pinRateLimiter, verifyPin(), repayLoan);
router.post(
  "/savings-contribution",
  protect,
  pinRateLimiter,
  verifyPin(),
  addMoneyToSavingsGoal,
);
router.patch("/:id/tags", protect, updateTransactionTags);
router.get("/", protect, getTransactions);
export default router;
