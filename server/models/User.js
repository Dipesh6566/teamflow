import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

/**
 * Represents an individual user in the TeamFlow system.
 * This entity stores authentication credentials and basic profile information.
 * 
 * Fields:
 * - name: The user's full name or display name.
 * - email: Used for login and communication; must be unique.
 * - password: The hashed password for secure authentication.
 * - avatar: Optional URL pointing to a profile picture.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters long'],
      // Avoid returning password by default in queries if possible, 
      // but typically handled at the controller level or with select: false
      select: false, 
    },
    avatar: {
      type: String,
      match: [
        /^https?:\/\/.+/,
        'Please provide a valid image URL',
      ],
      default: null,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

// Hash password before saving to the database
userSchema.pre('save', async function () {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method to compare incoming password with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Indexes
// Email is already unique, which automatically creates an index.

const User = mongoose.model('User', userSchema);

export default User;
