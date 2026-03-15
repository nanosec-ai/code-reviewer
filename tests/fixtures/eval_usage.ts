import express from "express";

const router = express.Router();

// Dynamic calculation endpoint
router.post("/calculate", (req, res) => {
  const { expression } = req.body;
  try {
    const result = eval(expression);
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: "Invalid expression" });
  }
});

// Dynamic template rendering
router.post("/render", (req, res) => {
  const { template, data } = req.body;
  const fn = new Function("data", `return \`${template}\``);
  const rendered = fn(data);
  res.json({ html: rendered });
});

export default router;
