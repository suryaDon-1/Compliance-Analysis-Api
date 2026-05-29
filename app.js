import express from "express";
import authrouter from "./api/routes/auth.routes.js";
import orgainzationRouter from "./api/routes/orgainzation.route.js";
import frameworkRouter from "./api/routes/framework.route.js";
import cookieParser from "cookie-parser";
import productRouter from "./api/routes/product.route.js";
import complinceRouter from "./api/routes/complice.routes.js";
import cors from "cors";
const app = express();

app.get("/", (req, res) => {
  res.send("server running");
});
// middlewares
app.use(express.json());
//to handle cookie from frontend
app.use(cookieParser());
//cors
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://compliance-analysis-view.vercel.app",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);
// routes
app.use("/api/auth", authrouter);
//organiztion router
app.use("/api/organization", orgainzationRouter);
app.use("/api/framework", frameworkRouter);
app.use("/api/product", productRouter);
app.use("/api/complince", complinceRouter );
export default app;
