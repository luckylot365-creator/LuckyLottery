import { v2 as cloudinary } from 'cloudinary';
import { Request } from 'express';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';

// Configure Cloudinary
if (!process.env.CLOUDINARY_URL) {
  throw new Error('CLOUDINARY_URL environment variable is not set');
}

cloudinary.config({
  cloud_name: 'dd7vuxnyw',
  api_key: '367582597661473',
  api_secret: 'EHLjzJfFV5fvUkGrMDNIGNUg9QI',
  secure: true
});

// Create storage configuration for QR codes with minimal params
const qrCodeStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'luckylottery365/qr-codes',
    allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp']
  }
});

// Create storage configuration for payment screenshots with minimal params
const paymentScreenshotStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'luckylottery365/payment-screenshots'
  }
});

// Multer configurations
export const uploadQRCode = multer({
  storage: qrCodeStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: any) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
});

export const uploadPaymentScreenshot = multer({
  storage: paymentScreenshotStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for screenshots
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: any) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
});

// Helper function to delete images from Cloudinary
export const deleteCloudinaryImage = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
    throw error;
  }
};

// Helper function to get optimized image URL
export const getOptimizedImageUrl = (publicId: string, options: any = {}): string => {
  return cloudinary.url(publicId, {
    quality: 'auto',
    fetch_format: 'auto',
    ...options,
  });
};

export { cloudinary };