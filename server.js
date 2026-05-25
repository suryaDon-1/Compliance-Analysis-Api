import app from "./app.js";
import dotenv from 'dotenv';
import connect from "./config/db.js";
import qdrantClient from "./config/qdrant.js";
dotenv.config()

const PORT = process.env.PORT || 5000
connect();
qdrantClient;
app.listen(PORT, ()=>{
    console.log("app is running")
})