import jwt from 'jsonwebtoken'

export const protect = async(req , res, next)=>{
    try {
           const token = req.cookies.token;
    if(!token){
        return res.status(401).json({
            message: "Unauthorized"
        })
    }
    // verify the token 
    const decode = await jwt.verify(token, process.env.JWT_SECRET);
    console.log(decode);
    req.user = decode
    next();
    } catch (error) {
        return res.status(500).json({
            message: "internal server Error"
        })
    }

}

export const IsAdmin = async(req,res,next)=>{
    try {
        if(req.user.role !== "admin"){
            return res.status(403).json({
                message: "Accesss denied!"
            })
        }
        next()
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

export const IsUser = async(req,res,next)=>{
    try {
        if(req.user.role !== "user"){
            return res.status(403).json({
                message: "Accesss denied!"
            })
        }
        next()
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}