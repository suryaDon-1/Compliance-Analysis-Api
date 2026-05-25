import {CloudinaryStorage} from 'multer-storage-cloudinary';
import cloudinary from '../../config/cloudinary.js';
import multer from 'multer'
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "commplince_analysis",
        allowed_formats: ["jpg","png", "jpeg", "pdf", "webpg"]
    }
})
const upload = multer({storage})
export default upload
