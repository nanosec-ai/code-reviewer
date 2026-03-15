import express from "express";

const router = express.Router();

// Admin endpoint - no authentication check
router.delete("/users/:id", async (req, res) => {
  const userId = req.params.id;
  await db.users.delete({ where: { id: userId } });
  res.status(200).json({ message: "User deleted" });
});

// Sensitive data endpoint - no authorization check
router.get("/users/:id/billing", async (req, res) => {
  const userId = req.params.id;
  const billing = await db.billing.findUnique({ where: { userId } });
  res.json(billing);
});

// Update role without checking if requester is admin
router.patch("/users/:id/role", async (req, res) => {
  const { role } = req.body;
  await db.users.update({
    where: { id: req.params.id },
    data: { role },
  });
  res.json({ message: "Role updated" });
});

export default router;
