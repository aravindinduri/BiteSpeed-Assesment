import express from "express";
import { identifyRoute } from "./routes/identify";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (_req, res) => {
    res.json({ status: "ok", service: "Bitespeed Identity Reconciliation" });
});

app.post("/identify", identifyRoute);

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

export default app;
