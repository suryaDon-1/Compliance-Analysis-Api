import Organization from "../models/organization.schema.js";

export const createorganiztion = async (req, res, next) => {
  try {
    //destructuring all the filds from req.body
    const {
      legalName,
      dbaName,
      address,
      primaryContact,
      phoneNumber,
      website,
      identifier,
    } = req.body;
    if (!legalName || !dbaName) {
      return res.status(400).json({
        message: "legalName and Dba is required",
      });
    };
    const isCompanyExist = {
     $or:[{dbaName},{phoneNumber},{website}] // if one is true then all are true 
    };
    const isCompany = await Organization.findOne(isCompanyExist);
    if(isCompany){
      return res.status(400).json({
        message: "commpany alredy exist"
      })
    }
    const Organizationset = await Organization.create({
      legalName,
      dbaName,
      address,  
      primaryContact,
      phoneNumber,
      website,
      createdBy: req.user.id,
      identifier,
    });
    res.status(201).json({
      message: "organization creted success",
       data : Organizationset
    });
  } catch (error) {
    return res.status(500).json({
      message: "internal server Error" + error,
    });
  }
};

// read all the data 
export const getAllCompanines = async(req,res,next)=>{
  try {
    const comapnies = await Organization.find();

    if(comapnies.length === 0){
      return res.status(400).json({
        message: "no comapnies regsiterd"
      })
    }
    // show success
    return res.status(200).json({
      data: comapnies
    })
  } catch (error) {
    return res.status(500).json({
      message: "innternal error "+ error
    })
  }
}