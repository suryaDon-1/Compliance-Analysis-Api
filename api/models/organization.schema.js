import mongoose from "mongoose";
// random uuid unique user id given by crypto pacakge
import { randomUUID } from "crypto";
const companySchema = new mongoose.Schema({
    uuid:{
        type:String,
        default: ()=> randomUUID(),
        unique: true,
        index: true,
    },
    //company name /subname => THAR
    legalName:{
        type: String,
        required: true,
        trim: true,
    },
    //company name => Mahindra 
    dbaName:{
        type:String,
        required: true,
    },
    //address store in objects 
    address:{
        street: String,
        city: String,
        state: String,
        zip: String,
        country: String,
    },
    // conatct details
    primaryContact:{
        name: String,
        email:{
            type:String,
            lowercase: true,
            trim:true,
        }
    },
    //phoneNumber: { type: String }, also means phoneNumber : {type: string } short hand
    phoneNumber:String,
    website: String,
    createdBy:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Auth",
    },
    isActive:{
        type: Boolean,
        default: true,
    },
    deletedAt:{
        type: Date,
        default: null,
    },
    // regulatory 
    identifier :{
        //usa/global => company gives number id for bussiness fda=> food and drug 
        fdafei : String,
        labellerCode: String,
        dunsNumber : String,
        //indian cooprtae 
        cin: String,
        gstin: String,
        pan: String,
        //indian regulatory 
        cdsco: String, // central durgs standers controll organization //dcgio
        others: String,
    }
},{timestamps: true})
const Organization =  mongoose.model("Organization", companySchema);
export default  Organization;