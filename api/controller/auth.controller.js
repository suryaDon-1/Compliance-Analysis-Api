import Auth from "../models/auth.schema.js";
import { genToken } from "../utils/genToken.js";

export const siginup = async (req, res, next) => {
  try {
    const { username, email, password, role } = req.body;
    //check for empty
    if (!username || !email || !password) {
      return res.status(400).json({
        message: "no data found",
      });
    }
    // cheeck for duplicate
    const isDuplicate = await Auth.findOne({ email: email });
    if (isDuplicate) {
      return res.status(400).json({
        message: "user already exists",
      });
    }
    // if all ok then crete
    const user = await Auth.create({
      username,
      email,
      password,
      role,
    });
    //send sucess response
    res.status(201).json({
      message: "user is registerd",
      data: user._id,
    });
  } catch (error) {
    res.status(500).json({
      message: "internel server error" + error,
    });
  }
};
// signin
export const signin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    // check for enpty fields
    if (!email || !password) {
      return res.status(400).json({
        message: "all fileds are required",
      });
    }
    // check for email
    const emailExist = await Auth.findOne({ email });
    if (!emailExist) {
      return res.status(400).json({
        message: "No email found...register first",
      });
    }
    // password
    const verify = await emailExist.compare(password);
    //console.log(verify)
    if (!verify) {
      return res.status(400).json({
        message: "password did not match",
      });
    }
    //token
    const token = await genToken(
      emailExist._id,
      emailExist.username,
      emailExist.role,
    );
    console.log(token);

    res
      .cookie("token", token, {
        httpOnly: true,
       sameSite: "none",
  secure: true,
        maxAge: 24 * 60 * 60 * 1000,
      })
      .status(200)
      .json({
        message: "userlogin",
      });
  } catch (error) {
    res.status(500).json({
      message: "interneal server error" + error,
    });
  }
};

// get user
export const getuser = async (req, res, next) => {
  try {
    //get user '
    const user = await Auth.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(400).json({
        message: "user not found",
      });
    }
    // send user
    return res.status(200).json({
      message: "user fetched",
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      message: "interneal server error" + error,
    });
  }
};
// logout
export const logout = async (req, res) => {
  try {
   res.clearCookie("token", {
  httpOnly: true,
  sameSite: "none",
  secure: true,
}).status(200).json({
  message: "logout successfully",
});
  } catch (error) {
    res.status(500).json({
      message: "interneal server error" + error,
    });
  }
};
