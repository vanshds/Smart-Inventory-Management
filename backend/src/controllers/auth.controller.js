const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { success, error } = require('../utils/apiResponse');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return error(res, 'User already exists', 400);
    }

    const user = await User.create({
      name,
      email,
      password,
      role
    });

    const token = generateToken(user._id);

    success(res, { token, user: user.toJSON() }, 201);
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return error(res, 'Please provide an email and password', 400);
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return error(res, 'Invalid credentials', 401);
    }

    user.last_login = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    success(res, { token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    success(res, { user: req.user });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return error(res, 'Please provide old and new password', 400);
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.comparePassword(oldPassword))) {
      return error(res, 'Password incorrect', 401);
    }

    user.password = newPassword;
    await user.save();

    const token = generateToken(user._id);
    success(res, { token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};
