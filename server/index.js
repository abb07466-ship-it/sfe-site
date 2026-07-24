require("dotenv").config();
const path = require("path");
const express = require("express");
const cookieSession = require("cookie-session");

const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");
const authRouter = require("./routes/auth");
const customerRouter = require("./routes/customer");
const statsRouter = require("./routes/stats");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  cookieSession({
    name: "sfe_session",
    keys: [process.env.SESSION_SECRET || "sfe-super-secret-change-me"],
    maxAge: 24 * 60 * 60 * 1000, // 24h
  })
);

app.use("/api/auth", authRouter);
app.use("/api/customer", customerRouter);
app.use("/api", productsRouter);
app.use("/api", ordersRouter);
app.use("/api", statsRouter);

app.use(express.static(path.join(__dirname, "..", "public")));

app.listen(PORT, () => {
  console.log(`SFE server lancé sur http://localhost:${PORT}`);
});
