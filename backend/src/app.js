import express from "express";
import cors from "cors";

import transferRoutes from "./routes/transferRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/", transferRoutes);

export default app;
