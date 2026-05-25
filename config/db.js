import mongoose from "mongoose";
const connect = async()=>{
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Databse Connected")
    } catch (error) {
        console.log("Connection failed!" + error.message)
        process.exit(1);
    }
}
export default connect;